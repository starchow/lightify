// Lightify runs in the extension's isolated content-script context.
(function () {
    const LIGHTIFY_CLASS = 'lightify-enabled';

    function luminance([r, g, b]) {
        const linear = [r, g, b].map((v) => {
            const channel = v / 255;
            return channel <= 0.04045
                ? channel / 12.92
                : Math.pow((channel + 0.055) / 1.055, 2.4);
        });
        return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
    }

    // Computed colors can use either rgb()/rgba() or color(srgb ...).
    function parseColor(value) {
        const rgb = value.match(/^rgba?\((.*)\)$/i);
        const srgb = value.match(/^color\(srgb\s+(.*)\)$/i);
        if (!rgb && !srgb) return null;

        const parts = (rgb || srgb)[1].match(/[-+]?(?:\d*\.?\d+)%?/g);
        if (!parts || parts.length < 3) return null;
        const channels = parts.slice(0, 3).map((part) => {
            const n = parseFloat(part);
            const v = part.endsWith('%') ? n * 2.55 : (srgb ? n * 255 : n);
            return Math.max(0, Math.min(255, v));
        });
        const alphaPart = parts[3];
        const alpha = alphaPart === undefined ? 1
            : Math.max(0, Math.min(1, parseFloat(alphaPart) / (alphaPart.endsWith('%') ? 100 : 1)));
        return [...channels, alpha];
    }

    function composite(foreground, background) {
        const alpha = foreground[3];
        return foreground.slice(0, 3).map((v, i) => v * alpha + background[i] * (1 - alpha));
    }

    function isDarkTheme() {
        const root = document.documentElement;
        if (!root) return false;
        const rootStyle = getComputedStyle(root);
        const bodyStyle = document.body ? getComputedStyle(document.body) : null;
        const rootBg = parseColor(rootStyle.backgroundColor);
        const bodyBg = bodyStyle && parseColor(bodyStyle.backgroundColor);
        const hasBackground = (rootBg && rootBg[3] > 0) || (bodyBg && bodyBg[3] > 0);

        if (hasBackground) {
            let background = [255, 255, 255];
            if (rootBg) background = composite(rootBg, background);
            if (bodyBg) background = composite(bodyBg, background);
            return luminance(background) < 0.5;
        }

        // With transparent backgrounds, light text is a useful fallback.
        // The OS preference alone does not tell us how this page is styled.
        const text = parseColor((bodyStyle || rootStyle).color);
        return !!text && luminance(text) > 0.6;
    }

    function siteKey() {
        return location.hostname || (location.protocol === 'file:' ? 'file://' : '');
    }

    function refreshTheme(callback) {
        if (document.readyState === 'loading' || !document.documentElement) {
            document.addEventListener('DOMContentLoaded', () => refreshTheme(callback), { once: true });
            return;
        }
        chrome.storage.local.get(['globalEnabled', 'siteSettings'], (settings) => {
            if (chrome.runtime.lastError) {
                if (callback) callback(null);
                return;
            }
            const root = document.documentElement;
            const sites = settings.siteSettings || {};
            const key = siteKey();
            const override = key && Object.prototype.hasOwnProperty.call(sites, key)
                ? sites[key] : undefined;

            // Measure the original page, without our own inversion affecting it.
            root.classList.remove(LIGHTIFY_CLASS);
            const dark = isDarkTheme();
            const enabled = override === true || (override !== false && settings.globalEnabled === true && dark);
            root.classList.toggle(LIGHTIFY_CLASS, enabled);

            if (callback) callback({ enabled, mode: typeof override === 'boolean' ? 'site' : 'auto' });
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => refreshTheme(), { once: true });
    } else {
        refreshTheme();
    }

    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        if (request.action === 'getThemeState') {
            refreshTheme(sendResponse);
            return true;
        }
    });

    chrome.storage.onChanged.addListener((changes, area) => {
        if (area === 'local' && (changes.globalEnabled || changes.siteSettings)) refreshTheme();
    });

    // The page may use the OS preference in its own CSS.
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => refreshTheme());
})();
