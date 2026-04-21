chrome.runtime.onInstalled.addListener(() => {
  const defaultSettings = {
    bibleVersion: "esv",
    facebook: { enabled: true }
  };

  chrome.storage.sync.get(["settings"], (result) => {
    if (!result.settings) {
      chrome.storage.sync.set({ settings: defaultSettings });
    }
  });
});
