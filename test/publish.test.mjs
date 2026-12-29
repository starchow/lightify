import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { generateKeyPairSync } from 'node:crypto';

const script = fileURLToPath(new URL('../scripts/publish.mjs', import.meta.url));
const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const credentials = JSON.stringify({
  type: 'service_account', client_email: 'test@example.iam.gserviceaccount.com',
  private_key: privateKey.export({ type: 'pkcs8', format: 'pem' })
});
function run(scenario) {
  const dir = mkdtempSync(join(tmpdir(), 'lightify-publish-test-'));
  try {
    mkdirSync(join(dir, 'dist'));
    writeFileSync(join(dir, 'manifest.json'), JSON.stringify({ version: '1.1.0' }));
    const zip = spawnSync('zip', ['-q', 'dist/lightify.zip', 'manifest.json'], { cwd: dir });
    assert.equal(zip.status, 0);
    const mock = join(dir, 'mock.mjs');
    writeFileSync(mock, String.raw`
import { appendFileSync } from 'node:fs';
globalThis.fetch = async (url, options) => {
  if (url === 'https://oauth2.googleapis.com/token') {
    if (options.body.get('grant_type') !== 'urn:ietf:params:oauth:grant-type:jwt-bearer' ||
        !options.body.get('assertion')) throw new Error('Invalid OAuth request');
    return new Response(JSON.stringify({ access_token: 'test-token' }), { status: 200 });
  }
  appendFileSync('calls.txt', options.method + ' ' + url + '\n');
  const scenario = process.env.SCENARIO;
  let data;
  if (url.endsWith(':fetchStatus')) {
    data = { publishedItemRevisionStatus: { distributionChannels: [
      { crxVersion: scenario === 'same' ? '1.1.0' : '1.0' }
    ] } };
  } else if (url.endsWith(':upload')) {
    data = { uploadState: scenario === 'failed' ? 'FAILED' : 'SUCCEEDED' };
  } else if (url.endsWith(':publish')) {
    data = {};
  } else throw new Error('Unexpected URL');
  return new Response(JSON.stringify(data), { status: 200 });
};
`);
    const result = spawnSync(process.execPath, ['--import', mock, script], {
      cwd: dir, encoding: 'utf8',
      env: { ...process.env, SCENARIO: scenario, CHROME_SERVICE_ACCOUNT_JSON: credentials,
        CHROME_PUBLISHER_ID: 'publisher', CHROME_EXTENSION_ID: 'p'.repeat(32) }
    });
    const calls = existsSync(join(dir, 'calls.txt')) ? readFileSync(join(dir, 'calls.txt'), 'utf8') : '';
    return { status: result.status, calls, stderr: result.stderr };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
test('publishing uploads and submits only after preflight succeeds', () => {
  const result = run('success');
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.calls, /:upload/);
  assert.match(result.calls, /:publish/);
});
test('publishing stops if the store version is not older', () => {
  const result = run('same');
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /newer than published version/);
  assert.doesNotMatch(result.calls, /:upload|:publish/);
});
test('publishing stops when the upload fails', () => {
  const result = run('failed');
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Upload did not succeed: FAILED/);
  assert.match(result.calls, /:upload/);
  assert.doesNotMatch(result.calls, /:publish/);
});
