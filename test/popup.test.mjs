import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../popup.js', import.meta.url), 'utf8');

function popup({ url = 'https://example.com/', enabled = false, mode = 'auto' } = {}) {
  const elements = Object.fromEntries(
    ['site-toggle', 'global-toggle', 'current-domain', 'site-mode', 'reset-site', 'options-link']
      .map(id => [id, { checked: false, disabled: false, hidden: false, textContent: '',
        listeners: {}, addEventListener(event, fn) { this.listeners[event] = fn; } }])
  );
  const settings = { globalEnabled: true, siteSettings: {} };
  let ready, changed;
  const document = { getElementById: id => elements[id],
    addEventListener: (_, fn) => { ready = fn; } };
  const chrome = { runtime: {}, tabs: {
    query: (_, cb) => cb([{ id: 1, url }]),
    sendMessage: (_, message, cb) => cb({ enabled, mode })
  }, storage: {
    local: {
      get: (key, cb) => cb({ [key]: settings[key] }),
      set: (values, cb) => { Object.assign(settings, values); cb(); changed(values, 'local'); }
    }, onChanged: { addListener: fn => { changed = fn; } }
  }};
  runInNewContext(source, { document, chrome, URL, alert() {} });
  ready();
  return { elements, settings };
}

test('popup uses the page state instead of the global setting', () => {
  const { elements: e } = popup({ enabled: false });
  assert.equal(e['global-toggle'].checked, true);
  assert.equal(e['site-toggle'].checked, false);
  assert.equal(e['site-toggle'].disabled, false);
  assert.equal(e['site-mode'].textContent, 'Automatic');
});

test('site toggle saves an override and reset removes it', () => {
  const { elements: e, settings } = popup({ enabled: true, mode: 'site' });
  assert.equal(e['reset-site'].hidden, false);
  e['site-toggle'].checked = false;
  e['site-toggle'].listeners.change();
  assert.equal(settings.siteSettings['example.com'], false);
  e['reset-site'].listeners.click();
  assert.equal(Object.hasOwn(settings.siteSettings, 'example.com'), false);
});

test('browser pages disable site controls while global toggle remains usable', () => {
  const { elements: e, settings } = popup({ url: 'chrome://settings/' });
  assert.equal(e['site-toggle'].disabled, true);
  assert.equal(e['global-toggle'].disabled, false);
  e['global-toggle'].checked = false;
  e['global-toggle'].listeners.change();
  assert.equal(settings.globalEnabled, false);
});
