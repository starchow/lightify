// content_script.js
(function () {
    const LIGHTIFY_CLASS = 'lightify-enabled';

    function getLuminance(r, g, b) {
        const a = [r, g, b].map(function (v) {
            v /= 255;
            return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        });
        return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
    }

    function isDarkTheme() {
        // 1. Check if the site explicitly prefers dark mode via media query
        if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
            return true;
        }

        const body = document.body || document.documentElement;
        if (!body) return false;

        const style = window.getComputedStyle(body);
        let bgColor = style.backgroundColor;
        let color = style.color;

        // 2. Fallback: check text color luminance if background is transparent
        // Dark themes typically have light text.
        if (bgColor === 'rgba(0, 0, 0, 0)' || bgColor === 'transparent') {
            const rgbColor = color.match(/\d+/g);
            if (rgbColor && rgbColor.length >= 3) {
                const textLuminance = getLuminance(parseInt(rgbColor[0]), parseInt(rgbColor[1]), parseInt(rgbColor[2]));
                // If text is very light, background is likely dark
                if (textLuminance > 0.6) return true;
            }
            return false;
        }

        // 3. Check Background luminance
        const rgb = bgColor.match(/\d+/g);
        if (rgb && rgb.length >= 3) {
            const luminance = getLuminance(parseInt(rgb[0]), parseInt(rgb[1]), parseInt(rgb[2]));
            return luminance < 0.5;
        }

        return false;
    }

    function applyTheme(isGlobalEnabled, isSiteEnabled) {
        // Only apply if the site explicitly wants it, or globally enabled AND the site is naturally dark
        if (isSiteEnabled === true || (isGlobalEnabled && isSiteEnabled !== false && isDarkTheme())) {
            document.documentElement.classList.add(LIGHTIFY_CLASS);
        } else {
            document.documentElement.classList.remove(LIGHTIFY_CLASS);
        }
    }

    function checkAndApply() {
        const hostname = window.location.hostname;
        chrome.storage.local.get(['globalEnabled', 'siteSettings'], (result) => {
            const globalEnabled = result.globalEnabled === true; // Default false
            const siteSettings = result.siteSettings || {};
            const isSiteEnabled = siteSettings[hostname];

            applyTheme(globalEnabled, isSiteEnabled);
        });
    }

    // Ensure DOM is ready enough to check body color
    function init() {
        if (document.body) {
            checkAndApply();
        } else {
            document.addEventListener('DOMContentLoaded', checkAndApply);
        }
    }

    init();

    // Listen for messages to toggle theme dynamically without reload
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        if (request.action === 'updateTheme') {
            applyTheme(request.globalEnabled, request.isSiteEnabled);
            sendResponse({ status: "success" });
        }
    });

    // Watch for storage changes
    chrome.storage.onChanged.addListener((changes, area) => {
        if (area === 'local' && (changes.globalEnabled || changes.siteSettings)) {
            checkAndApply();
        }
    });
})();
