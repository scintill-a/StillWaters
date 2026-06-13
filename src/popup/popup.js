(function () {
  "use strict";

  const C = window.SelahConfig;
  const S = window.SelahStorage;
  const E = window.SelahEngine;

  const verseTextEl = document.getElementById("verse-text");
  const verseRefEl = document.getElementById("verse-ref");
  const facebookToggle = document.getElementById("toggle-facebook");
  const versionLabel = document.getElementById("version-label");

  document.addEventListener("DOMContentLoaded", async () => {
    if (versionLabel) versionLabel.textContent = `v${C.VERSION}`;
    await loadSettings();
    await loadTodayVerse();
    bindEvents();
  });

  async function loadSettings() {
    try {
      const settings = await S.getSettings();
      if (facebookToggle) {
        facebookToggle.checked = settings.facebook
          ? settings.facebook.enabled !== false
          : true;
      }
    } catch (err) {
      console.warn(err.message);
    }
  }

  async function loadTodayVerse() {
    try {
      const devotional = await E.getTodayDevotional();
      if (verseTextEl) {
        const text = devotional.verse;
        const maxLen = 140;
        verseTextEl.textContent = text.length > maxLen
          ? `\u201C${text.slice(0, maxLen).trim()}\u2026\u201D`
          : `\u201C${text}\u201D`;
      }
      if (verseRefEl) {
        verseRefEl.textContent = `${devotional.reference} \u2014 KJV`;
      }
    } catch (err) {
      console.warn(err.message);
      if (verseTextEl) verseTextEl.textContent = "\u201CBe still, and know that I am God.\u201D";
      if (verseRefEl) verseRefEl.textContent = "Psalm 46:10 \u2014 KJV";
    }
  }

  function bindEvents() {
    document.querySelectorAll("input[data-site]").forEach((toggle) => {
      toggle.addEventListener("change", async (e) => {
        const site = e.currentTarget.getAttribute("data-site");
        const enabled = e.currentTarget.checked;
        try {
          await S.saveSettings({ [site]: { enabled } });
          flashConfirmation(e.currentTarget.closest(".setting-row"));
        } catch (err) {
          console.warn(err.message);
        }
      });
    });

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "sync" && changes.settings) {
        loadSettings();
        loadTodayVerse();
      }
    });
  }

  function flashConfirmation(row) {
    if (!row) return;
    row.classList.add("setting-row-saved");
    setTimeout(() => row.classList.remove("setting-row-saved"), 600);
  }
})();
