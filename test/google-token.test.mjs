import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, verify } from 'node:crypto';
import { createAssertion, getAccessToken } from '../scripts/google-token.mjs';

test('signs a Google OAuth assertion with the expected scope and audience', () => {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const assertion = createAssertion({
    type: 'service_account', client_email: 'test@example.iam.gserviceaccount.com',
    private_key_id: 'key-id', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' })
  }, 1000);
  const [header, claims, signature] = assertion.split('.');
  assert.equal(verify('RSA-SHA256', Buffer.from(header + '.' + claims), publicKey,
    Buffer.from(signature, 'base64url')), true);
  assert.equal(JSON.parse(Buffer.from(header, 'base64url')).kid, 'key-id');
  const body = JSON.parse(Buffer.from(claims, 'base64url'));
  assert.equal(body.aud, 'https://oauth2.googleapis.com/token');
  assert.equal(body.scope, 'https://www.googleapis.com/auth/chromewebstore');
  assert.equal(body.exp - body.iat, 3600);
});

test('rejects malformed service account JSON before making a request', async () => {
  await assert.rejects(getAccessToken('not json'), /must contain a service account JSON key/);
  assert.throws(() => createAssertion({ type: 'authorized_user' }), /Expected a Google service account/);
});
