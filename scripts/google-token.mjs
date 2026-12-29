import { createSign } from 'node:crypto';

const tokenUrl = 'https://oauth2.googleapis.com/token';
const scope = 'https://www.googleapis.com/auth/chromewebstore';
const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');

// Google service-account OAuth JWT grant. The private key stays on the runner.
export function createAssertion(credentials, now = Math.floor(Date.now() / 1000)) {
  if (credentials?.type !== 'service_account' || typeof credentials.client_email !== 'string' ||
      !credentials.client_email.endsWith('.iam.gserviceaccount.com') || !credentials.private_key) {
    throw new Error('Expected a Google service account JSON key');
  }
  const header = encode({ alg: 'RS256', typ: 'JWT', ...(credentials.private_key_id ? { kid: credentials.private_key_id } : {}) });
  const claims = encode({ iss: credentials.client_email, scope, aud: tokenUrl, iat: now, exp: now + 3600 });
  const payload = header + '.' + claims;
  const signature = createSign('RSA-SHA256').update(payload).sign(credentials.private_key, 'base64url');
  return payload + '.' + signature;
}

export async function getAccessToken(json) {
  let credentials;
  try { credentials = JSON.parse(json); }
  catch { throw new Error('CHROME_SERVICE_ACCOUNT_JSON must contain a service account JSON key'); }
  const assertion = createAssertion(credentials);
  const response = await fetch(tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
    signal: AbortSignal.timeout(30000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || typeof data.access_token !== 'string' || !data.access_token) {
    throw new Error('Google OAuth token exchange failed (HTTP ' + response.status + ')');
  }
  return data.access_token;
}
