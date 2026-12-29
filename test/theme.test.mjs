import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../content_script.js', import.meta.url), 'utf8');

function page({ root = 'rgba(0, 0, 0, 0)', body = 'rgba(0, 0, 0, 0)',
  color = 'rgb(0, 0, 0)', settings = {}, host = 'example.com' } = {}) {
  const classes = new Set();
  const rootElement = { classList: {
    remove: value => classes.delete(value),
    toggle: (value, enabled) => enabled ? classes.add(value) : classes.delete(value)
  }};
  let message, changed, mediaChanged, ready;
  const document = { documentElement: rootElement, body: {}, readyState: 'loading',
    addEventListener: (_, callback) => { ready = callback; } };
  const chrome = { runtime: { onMessage: { addListener: fn => { message = fn; } } },
    storage: { local: { get: (_, callback) => callback(settings) },
      onChanged: { addListener: fn => { changed = fn; } } } };
  runInNewContext(source, { document, chrome, location: { hostname: host, protocol: 'https:' },
    window: { matchMedia: () => ({ addEventListener: (_, fn) => { mediaChanged = fn; } }) },
    getComputedStyle: element => ({
      backgroundColor: element === rootElement ? root : body, color
    }) });
  document.readyState = 'complete';
  ready();
  return {
    enabled: () => classes.has('lightify-enabled'),
    state: () => { let result; message({ action: 'getThemeState' }, {}, value => { result = value; }); return result; },
    change: () => changed({ globalEnabled: {} }, 'local'),
    media: () => mediaChanged(),
    settings
  };
}

test('automatic mode detects dark backgrounds and leaves light pages alone', () => {
  assert.equal(page({ body: 'rgb(20, 20, 20)', settings: { globalEnabled: true } }).enabled(), true);
  assert.equal(page({ body: 'rgb(255, 255, 255)', settings: { globalEnabled: true } }).enabled(), false);
  assert.equal(page({ body: 'rgb(20, 20, 20)', settings: { globalEnabled: false } }).enabled(), false);
});

test('supports root backgrounds, transparency, sRGB and text fallback', () => {
  for (const options of [
    { root: 'rgb(16, 16, 16)' },
    { root: 'rgb(0, 0, 0)', body: 'rgba(0, 0, 0, 0.5)' },
    { body: 'color(srgb 0.05 0.05 0.05)' },
    { color: 'rgb(240, 240, 240)' }
  ]) {
    assert.equal(page({ ...options, settings: { globalEnabled: true } }).enabled(), true);
  }
  assert.equal(page({ root: 'rgb(0, 0, 0)', body: 'rgb(255, 255, 255)',
    settings: { globalEnabled: true } }).enabled(), false);
});

test('site overrides take precedence and state reports the effective setting', () => {
  const settings = { globalEnabled: true, siteSettings: { 'example.com': false } };
  const p = page({ body: 'rgb(10, 10, 10)', settings });
  assert.equal(p.enabled(), false);
  assert.equal(p.state().mode, 'site');
  delete settings.siteSettings['example.com'];
  p.change();
  assert.equal(p.enabled(), true);
  assert.equal(p.state().mode, 'auto');
  settings.globalEnabled = false;
  settings.siteSettings['example.com'] = true;
  p.media();
  assert.equal(p.state().enabled, true);
  assert.equal(p.state().mode, 'site');
});
