const sites = ["facebook"];

document.addEventListener("DOMContentLoaded", () => {
  loadState();
  bindEvents();
});

function loadState() {
  chrome.storage.sync.get(["settings"], (result) => {
    const settings = result.settings || defaultSettings();
    sites.forEach((site) => {
      const box = document.querySelector(`input[data-site="${site}"]`);
      if (box) {
        box.checked = settings[site] ? settings[site].enabled !== false : true;
      }
    });

    const versionSelect = document.querySelector("#bible-version");
    if (versionSelect) {
      const version = String(settings.bibleVersion || "esv").toLowerCase();
      versionSelect.value = version === "niv" ? "niv" : "esv";
    }
  });
}

function bindEvents() {
  document.querySelectorAll("input[data-site]").forEach((box) => {
    box.addEventListener("change", (event) => {
      const site = event.currentTarget.getAttribute("data-site");
      chrome.storage.sync.get(["settings"], (result) => {
        const settings = result.settings || defaultSettings();
        settings[site] = { enabled: event.currentTarget.checked };
        chrome.storage.sync.set({ settings });
      });
    });
  });

  const versionSelect = document.querySelector("#bible-version");
  if (versionSelect) {
    versionSelect.addEventListener("change", (event) => {
      const selected = String(event.currentTarget.value || "esv").toLowerCase();
      chrome.storage.sync.get(["settings"], (result) => {
        const settings = result.settings || defaultSettings();
        settings.bibleVersion = selected === "niv" ? "niv" : "esv";
        chrome.storage.sync.set({ settings });
      });
    });
  }
}

function defaultSettings() {
  return {
    bibleVersion: "esv",
    facebook: { enabled: true }
  };
}
