import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { getAccessToken } from './google-token.mjs';

const { CHROME_SERVICE_ACCOUNT_JSON: credentials, CHROME_PUBLISHER_ID: publisher, CHROME_EXTENSION_ID: item } = process.env;
if (!credentials || !/^[A-Za-z0-9_-]+$/.test(publisher || '') || !/^[a-p]{32}$/.test(item || '')) {
  throw new Error('Set the service account JSON, publisher ID and valid extension ID before publishing');
}
const manifest = JSON.parse(readFileSync('manifest.json', 'utf8'));
const zip = readFileSync('dist/lightify.zip');
const extracted = spawnSync('unzip', ['-p', 'dist/lightify.zip', 'manifest.json'], { encoding: 'utf8' });
if (extracted.status !== 0 || JSON.parse(extracted.stdout).version !== manifest.version) {
  throw new Error('Release ZIP version does not match the checked-out manifest');
}
const resource = 'publishers/' + publisher + '/items/' + item;
const base = 'https://chromewebstore.googleapis.com';
const token = await getAccessToken(credentials);
async function request(url, method, body) {
  const response = await fetch(url, {
    method,
    headers: { Authorization: 'Bearer ' + token, ...(body ? { 'Content-Type': 'application/zip' } : {}) },
    body,
    signal: AbortSignal.timeout(120000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error('Chrome Web Store HTTP ' + response.status + ': ' + (data.error?.message || response.statusText));
  return data;
}
const status = () => request(base + '/v2/' + resource + ':fetchStatus', 'GET');
function newer(a, b) {
  const left = a.split('.').map(Number);
  const right = b.split('.').map(Number);
  for (let i = 0; i < 4; i++) {
    if ((left[i] || 0) !== (right[i] || 0)) return (left[i] || 0) > (right[i] || 0);
  }
  return false;
}
const current = await status();
if (current.takenDown || current.warned) throw new Error('Store item is flagged. Review the Developer Dashboard first.');
const publishedVersion = current.publishedItemRevisionStatus?.distributionChannels?.[0]?.crxVersion;
if (publishedVersion && !newer(manifest.version, publishedVersion)) {
  throw new Error('Manifest version must be newer than published version ' + publishedVersion);
}
if (current.submittedItemRevisionStatus) {
  throw new Error('A revision has already been submitted. Check the Developer Dashboard before releasing.');
}
const upload = await request(base + '/upload/v2/' + resource + ':upload', 'POST', zip);
let state = upload.uploadState;
for (let i = 0; state === 'IN_PROGRESS' && i < 60; i++) {
  await delay(5000);
  state = (await status()).lastAsyncUploadState;
}
if (state !== 'SUCCEEDED') throw new Error('Upload did not succeed: ' + state);
await request(base + '/v2/' + resource + ':publish', 'POST');
console.log('Submitted Lightify ' + manifest.version + ' for Chrome Web Store review.');
const submitted = await status();
console.log('Store revision state:', submitted.submittedItemRevisionStatus?.state || 'Check the Developer Dashboard');
