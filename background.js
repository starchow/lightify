// background.js
chrome.runtime.onInstalled.addListener(() => {
  // Initialize default state (Disabled globally by default)
  chrome.storage.local.get({ globalEnabled: false, siteSettings: {} }, (result) => {
    chrome.storage.local.set({
      globalEnabled: result.globalEnabled,
      siteSettings: result.siteSettings
    });
  });
});
