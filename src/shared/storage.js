(function () {
  "use strict";

  const C = window.SelahConfig;

  function storageGet(area, keys) {
    return new Promise((resolve, reject) => {
      chrome.storage[area].get(keys, (result) => {
        if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
        else resolve(result);
      });
    });
  }

  function storageSet(area, data) {
    return new Promise((resolve, reject) => {
      chrome.storage[area].set(data, () => {
        if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
        else resolve();
      });
    });
  }

  async function getSettings() {
    const defaults = C.defaultSettings();
    const result = await storageGet("sync", ["settings"]);
    const saved = result.settings || {};
    const merged = { ...defaults, ...saved };
    for (const site of C.SUPPORTED_SITES) {
      merged[site] = { ...defaults[site], ...(saved[site] || {}) };
    }
    return merged;
  }

  async function saveSettings(patch) {
    const current = await getSettings();
    const next = { ...current, ...patch };
    for (const site of C.SUPPORTED_SITES) {
      if (patch[site]) next[site] = { ...current[site], ...patch[site] };
    }
    return storageSet("sync", { settings: next });
  }

  async function getDevotionalIndex(day) {
    const d = day || C.dateKey();
    const key = C.devotionalIndexKey(d);
    const result = await storageGet("local", [key]);
    const val = result[key];
    return typeof val === "number" ? val : null;
  }

  async function setDevotionalIndex(index, day) {
    const d = day || C.dateKey();
    return storageSet("local", { [C.devotionalIndexKey(d)]: index });
  }

  async function getShownIndices() {
    const key = C.shownIndicesKey();
    const result = await storageGet("local", [key]);
    return Array.isArray(result[key]) ? result[key] : [];
  }

  async function setShownIndices(indices) {
    return storageSet("local", { [C.shownIndicesKey()]: indices });
  }

  function debounce(fn, ms) {
    let timer = null;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), ms);
    };
  }

  window.SelahStorage = Object.freeze({
    getSettings,
    saveSettings,
    getDevotionalIndex,
    setDevotionalIndex,
    getShownIndices,
    setShownIndices,
    debounce
  });
})();
