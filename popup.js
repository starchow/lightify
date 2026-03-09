document.addEventListener('DOMContentLoaded', () => {
    const siteToggle = document.getElementById('site-toggle');
    const globalToggle = document.getElementById('global-toggle');
    const currentDomainEl = document.getElementById('current-domain');

    // Get current tab details
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const currentTab = tabs[0];
        if (!currentTab || !currentTab.url) return;

        let domain;
        try {
            const url = new URL(currentTab.url);
            domain = url.hostname;
        } catch (e) {
            domain = 'Unknown Site';
        }

        currentDomainEl.textContent = domain;

        // Fetch settings from storage
        chrome.storage.local.get(['globalEnabled', 'siteSettings'], (result) => {
            const globalEnabled = result.globalEnabled === true; // false by default
            let siteSettings = result.siteSettings || {};

            globalToggle.checked = globalEnabled;

            let isSiteEnabled = siteSettings[domain];
            if (isSiteEnabled === undefined) {
                isSiteEnabled = globalEnabled; // Default behavior
            }
            siteToggle.checked = isSiteEnabled;

            // Handle Global Toggle Change
            globalToggle.addEventListener('change', () => {
                const newState = globalToggle.checked;
                chrome.storage.local.set({ globalEnabled: newState }, () => {
                    // Force update site explicitly to not break logic in content scripts if it was implicitly following global
                    // Actually, if we just update global, content script will pick it up
                    // But if site has explicit false, it overrules it.
                    updateContentScript(domain);
                });
            });

            // Handle Site Toggle Change
            siteToggle.addEventListener('change', () => {
                const newState = siteToggle.checked;

                // Keep local updated reference
                chrome.storage.local.get('siteSettings', (res) => {
                    const currentSettings = res.siteSettings || {};
                    currentSettings[domain] = newState;

                    chrome.storage.local.set({ siteSettings: currentSettings }, () => {
                        updateContentScript(domain);
                    });
                });
            });
        });

        // Function to notify the content script to update live
        function updateContentScript(currentDomain) {
            chrome.storage.local.get(['globalEnabled', 'siteSettings'], (res) => {
                const gEnabled = res.globalEnabled === true;
                const sSettings = res.siteSettings || {};
                const sEnabled = sSettings[currentDomain];

                // Send message to the active tab to toggle classes instantly
                chrome.tabs.sendMessage(currentTab.id, {
                    action: 'updateTheme',
                    globalEnabled: gEnabled,
                    isSiteEnabled: sEnabled
                }, (response) => {
                    if (chrome.runtime.lastError) {
                        // Content script might not be injected
                        console.log("Could not update tab", chrome.runtime.lastError.message);
                    }
                });
            });
        }
    });

    // Options link handler
    document.getElementById('options-link').addEventListener('click', (e) => {
        e.preventDefault();
        alert("Settings coming soon! Enjoy Lightify.");
    });
});
