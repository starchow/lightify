import { readFileSync, mkdirSync, rmSync, lstatSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(readFileSync(resolve(root, 'manifest.json'), 'utf8'));
const version = manifest.version;
if (manifest.manifest_version !== 3 || typeof version !== 'string' ||
    !/^(0|[1-9]\d*)(\.(0|[1-9]\d*)){0,3}$/.test(version) ||
    version.split('.').some(n => Number(n) > 65535) || !version.split('.').some(n => Number(n) > 0)) {
  throw new Error('Invalid Manifest V3 version');
}

// Explicit allowlist keeps development files and credentials out of the store ZIP.
const files = [
  'manifest.json', 'background.js', 'content_script.js', 'popup.html',
  'popup.js', 'popup.css', 'styles.css', 'icons/icon16.png',
  'icons/icon48.png', 'icons/icon128.png'
];
const references = [
  manifest.background?.service_worker, manifest.action?.default_popup,
  ...Object.values(manifest.icons || {}), ...Object.values(manifest.action?.default_icon || {}),
  ...(manifest.content_scripts || []).flatMap(entry => [...(entry.js || []), ...(entry.css || [])])
];
for (const reference of references) {
  if (!files.includes(reference)) throw new Error('Unpackaged manifest reference: ' + reference);
}
for (const file of files) {
  if (!lstatSync(resolve(root, file)).isFile()) throw new Error('Not a regular file: ' + file);
}
const dist = resolve(root, 'dist');
mkdirSync(dist, { recursive: true });
const archive = resolve(dist, 'lightify.zip');
rmSync(archive, { force: true });
const result = spawnSync('zip', ['-X', '-q', archive, ...files], { cwd: root, stdio: 'inherit' });
if (result.error || result.status !== 0) throw result.error || new Error('zip failed');
console.log('Packaged Lightify ' + version + ' to dist/lightify.zip');
