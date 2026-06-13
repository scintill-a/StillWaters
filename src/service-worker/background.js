const CURRENT_VERSION = "2.1.0";

function defaultSettings() {
  return {
    version: CURRENT_VERSION,
    facebook: { enabled: true }
  };
}

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === "install") {
    chrome.storage.sync.get(["settings"], (result) => {
      if (!result.settings) {
        chrome.storage.sync.set({ settings: defaultSettings() });
      }
    });
  }

  if (details.reason === "update") {
    chrome.storage.local.get(null, (allLocal) => {
      const migrations = {};
      const keysToRemove = [];

      for (const [key, value] of Object.entries(allLocal)) {
        if (key.startsWith("still-waters-")) {
          migrations[key.replace("still-waters-", "selah-")] = value;
          keysToRemove.push(key);
        }
      }

      if (Object.keys(migrations).length > 0) {
        chrome.storage.local.set(migrations, () => {
          chrome.storage.local.remove(keysToRemove);
        });
      }
    });

    chrome.storage.sync.get(["settings"], (result) => {
      const current = result.settings || {};
      const merged = {
        ...defaultSettings(),
        ...current,
        version: CURRENT_VERSION
      };
      delete merged.bibleVersion;
      merged.facebook = { ...defaultSettings().facebook, ...(current.facebook || {}) };
      chrome.storage.sync.set({ settings: merged });
    });
  }
});
