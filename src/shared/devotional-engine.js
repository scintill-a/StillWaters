(function () {
  "use strict";

  const C = window.SelahConfig;
  const S = window.SelahStorage;

  let cachedDevotional = null;
  let devotionalsList = null;

  const FALLBACK = Object.freeze({
    id: "fallback_ps46_10",
    reference: "Psalm 46:10",
    theme: "peace",
    verse: "Be still, and know that I am God: I will be exalted among the heathen, I will be exalted in the earth.",
    reflection: "When the world is loud, stillness helps you hear God again. Pause. Breathe. He is still God.",
    prayer: "Lord, quiet my heart and teach me to rest in Your presence. Amen."
  });

  async function loadDevotionals() {
    if (devotionalsList) return devotionalsList;
    try {
      const url = chrome.runtime.getURL("src/data/devotionals.json");
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      const list = Array.isArray(data) ? data : data.devotionals;
      if (!Array.isArray(list) || list.length === 0) throw new Error("Empty");
      devotionalsList = list;
      return devotionalsList;
    } catch (error) {
      console.warn("Fallback devotional:", error.message);
      devotionalsList = [FALLBACK];
      return devotionalsList;
    }
  }

  function hashDate(dateStr) {
    let hash = 0;
    for (let i = 0; i < dateStr.length; i++) {
      hash = ((hash << 5) - hash + dateStr.charCodeAt(i)) | 0;
    }
    return Math.abs(hash);
  }

  function pickFreshIndex(total, shown, dateStr) {
    let shownSet = new Set(shown);
    if (shownSet.size >= total) shownSet = new Set();
    const available = [];
    for (let i = 0; i < total; i++) {
      if (!shownSet.has(i)) available.push(i);
    }
    const index = available[hashDate(dateStr) % available.length];
    return { index, updatedShown: [...shownSet, index] };
  }

  async function getTodayDevotional() {
    if (cachedDevotional) return cachedDevotional;
    try {
      const list = await loadDevotionals();
      const today = C.dateKey();
      let index = await S.getDevotionalIndex(today);
      if (index === null || index < 0 || index >= list.length) {
        const shown = await S.getShownIndices();
        const result = pickFreshIndex(list.length, shown, today);
        index = result.index;
        await S.setDevotionalIndex(index, today);
        await S.setShownIndices(result.updatedShown);
      }
      cachedDevotional = list[index];
      return cachedDevotional;
    } catch (error) {
      console.warn("Fallback:", error.message);
      cachedDevotional = FALLBACK;
      return cachedDevotional;
    }
  }

  async function getNewDevotional() {
    try {
      const list = await loadDevotionals();
      const today = C.dateKey();
      const currentIndex = await S.getDevotionalIndex(today);
      let newIndex;
      if (list.length <= 1) { newIndex = 0; }
      else { do { newIndex = Math.floor(Math.random() * list.length); } while (newIndex === currentIndex); }
      await S.setDevotionalIndex(newIndex, today);
      const shown = await S.getShownIndices();
      const shownSet = new Set(shown);
      shownSet.add(newIndex);
      await S.setShownIndices(shownSet.size >= list.length ? [newIndex] : [...shownSet]);
      cachedDevotional = list[newIndex];
      return cachedDevotional;
    } catch (error) {
      console.warn("New verse error:", error.message);
      cachedDevotional = FALLBACK;
      return cachedDevotional;
    }
  }

  window.SelahEngine = Object.freeze({
    getTodayDevotional,
    getNewDevotional,
    FALLBACK
  });
})();
