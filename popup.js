document.addEventListener('DOMContentLoaded', () => {
    const siteToggle = document.getElementById('site-toggle');
    const globalToggle = document.getElementById('global-toggle');
    const domainLabel = document.getElementById('current-domain');
    const modeLabel = document.getElementById('site-mode');
    const resetSite = document.getElementById('reset-site');
    let currentSite = null;
    let refreshId = 0;

    function siteKey(rawUrl) {
        try {
            const url = new URL(rawUrl);
            if (url.protocol === 'file:') return 'file://';
            if (url.protocol === 'http:' || url.protocol === 'https:') return url.hostname;
        } catch (error) {
            // Some browser tabs do not expose a URL to extensions.
        }
        return null;
    }

    function unavailable() {
        currentSite = null;
        siteToggle.checked = false;
        siteToggle.disabled = true;
        resetSite.hidden = true;
        modeLabel.textContent = 'Unavailable on this page';
    }

    function refresh() {
        const id = ++refreshId;
        currentSite = null;
        siteToggle.disabled = true;
        resetSite.hidden = true;
        chrome.storage.local.get('globalEnabled', (settings) => {
            if (id !== refreshId) return;
            if (chrome.runtime.lastError) {
                modeLabel.textContent = 'Could not load settings';
                return;
            }
            globalToggle.checked = settings.globalEnabled === true;
            globalToggle.disabled = false;
            chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
                if (id !== refreshId) return;
                if (chrome.runtime.lastError || !tabs[0]) {
                    domainLabel.textContent = 'Current tab';
                    unavailable();
                    return;
                }
                const tab = tabs[0];
                const key = siteKey(tab.url);
                domainLabel.textContent = key || 'Browser page';
                if (!key || tab.id === undefined) {
                    unavailable();
                    return;
                }
                chrome.tabs.sendMessage(tab.id, { action: 'getThemeState' }, (state) => {
                    if (id !== refreshId) return;
                    if (chrome.runtime.lastError || !state) {
                        unavailable();
                        return;
                    }
                    currentSite = key;
                    siteToggle.checked = state.enabled === true;
                    siteToggle.disabled = false;
                    resetSite.hidden = state.mode !== 'site';
                    modeLabel.textContent = state.mode === 'site' ? 'Site override' : 'Automatic';
                });
            });
        });
    }

    function save(values) {
        chrome.storage.local.set(values, () => {
            if (chrome.runtime.lastError) {
                modeLabel.textContent = 'Could not save settings';
                return;
            }
            refresh();
        });
    }

    globalToggle.addEventListener('change', () => {
        save({ globalEnabled: globalToggle.checked });
    });

    siteToggle.addEventListener('change', () => {
        const key = currentSite;
        const enabled = siteToggle.checked;
        if (!key) return;
        chrome.storage.local.get('siteSettings', (settings) => {
            if (chrome.runtime.lastError) return;
            save({ siteSettings: { ...settings.siteSettings, [key]: enabled } });
        });
    });

    resetSite.addEventListener('click', () => {
        const key = currentSite;
        if (!key) return;
        chrome.storage.local.get('siteSettings', (settings) => {
            if (chrome.runtime.lastError) return;
            const sites = { ...settings.siteSettings };
            delete sites[key];
            save({ siteSettings: sites });
        });
    });

    chrome.storage.onChanged.addListener((changes, area) => {
        if (area === 'local' && (changes.globalEnabled || changes.siteSettings)) refresh();
    });

    document.getElementById('options-link').addEventListener('click', (event) => {
        event.preventDefault();
        alert('Settings coming soon! Enjoy Lightify.');
    });

    refresh();
});
