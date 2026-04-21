(function () {
  const SITE_KEY_MAP = {
    "www.facebook.com": "facebook",
    "facebook.com": "facebook"
  };

  const SW_NS = "still-waters";
  let selectedDevotional = null;

  function getCurrentSiteKey() {
    return SITE_KEY_MAP[location.hostname] || "unknown";
  }

  function getDateKey() {
    return new Date().toISOString().slice(0, 10);
  }

  function hashString(value) {
    let hash = 0;
    for (let i = 0; i < value.length; i += 1) {
      hash = (hash << 5) - hash + value.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash);
  }

  function defaultSettings() {
    return {
      bibleVersion: "esv",
      facebook: { enabled: true }
    };
  }

  async function getSettings() {
    return new Promise((resolve) => {
      chrome.storage.sync.get(["settings"], (result) => {
        const defaults = defaultSettings();
        const saved = result.settings || {};
        resolve({
          ...defaults,
          ...saved,
          facebook: { ...defaults.facebook, ...(saved.facebook || {}) }
        });
      });
    });
  }

  function resolveVersion(settings) {
    const value = String(settings.bibleVersion || "esv").toLowerCase();
    return value === "niv" ? "niv" : "esv";
  }

  async function loadDevotionals() {
    const url = chrome.runtime.getURL("src/data/devotionals.json");
    const response = await fetch(url);
    return response.json();
  }

  async function getTodayDevotional() {
    if (selectedDevotional) {
      return selectedDevotional;
    }

    try {
      const list = await loadDevotionals();
      if (!Array.isArray(list) || list.length === 0) {
        throw new Error("No devotional data available");
      }

      const index = Math.floor(Math.random() * list.length);
      selectedDevotional = list[index];
      return selectedDevotional;
    } catch (error) {
      selectedDevotional = {
        id: "fallback_ps46_10",
        reference: "Psalm 46:10",
        verses: {
          esv: "Be still, and know that I am God.",
          niv: "He says, \"Be still, and know that I am God.\""
        },
        reflection: "When the world is loud, stillness helps us hear God again.",
        prayer: "Lord, quiet my heart and teach me to rest in Your presence. Amen."
      };

      return selectedDevotional;
    }
  }

  async function getDailyUserNotes() {
    const dayKey = getDateKey();
    const reflectionKey = `${SW_NS}-reflection-${dayKey}`;
    const prayerKey = `${SW_NS}-prayer-${dayKey}`;

    return new Promise((resolve) => {
      chrome.storage.local.get([reflectionKey, prayerKey], (result) => {
        resolve({
          reflection: result[reflectionKey] || "",
          prayer: result[prayerKey] || "",
          reflectionKey,
          prayerKey
        });
      });
    });
  }

  async function saveDailyUserNotes(reflection, prayer) {
    const { reflectionKey, prayerKey } = await getDailyUserNotes();
    return new Promise((resolve) => {
      chrome.storage.local.set(
        {
          [reflectionKey]: reflection,
          [prayerKey]: prayer,
          [`${SW_NS}-updated-${getDateKey()}`]: new Date().toISOString()
        },
        () => resolve()
      );
    });
  }

  function isHomeFeedPage(siteKey) {
    const path = location.pathname;

    if (siteKey === "facebook") {
      return path === "/";
    }

    return false;
  }

  function makeOverlayId(siteKey) {
    return `${SW_NS}-overlay-${siteKey}`;
  }

  function revealOriginalTargets(siteKey) {
    const hidden = document.querySelectorAll(`[data-${SW_NS}-hidden="${siteKey}"]`);
    hidden.forEach((node) => {
      node.style.removeProperty("display");
      node.removeAttribute(`data-${SW_NS}-hidden`);
    });

    const overlays = document.querySelectorAll(`[data-${SW_NS}-overlay="${siteKey}"]`);
    overlays.forEach((node) => node.remove());
  }

  async function renderOverlay(siteKey, target, settings) {
    const existing = document.getElementById(makeOverlayId(siteKey));
    if (existing) {
      return;
    }

    const devotional = await getTodayDevotional();
    const notes = await getDailyUserNotes();
    const version = resolveVersion(settings);
    const verseText = devotional.verses && devotional.verses[version] ? devotional.verses[version] : devotional.verse;
    const versionLabel = version.toUpperCase();

    const wrapper = document.createElement("section");
    wrapper.className = "sw-replacement";
    wrapper.id = makeOverlayId(siteKey);
    wrapper.setAttribute(`data-${SW_NS}-overlay`, siteKey);

    wrapper.innerHTML = `
      <header class="sw-header">
        <h1 class="sw-brand">Still Waters</h1>
        <p class="sw-sub">Your feed is paused. Breathe, reflect, and pray.</p>
      </header>
      <div class="sw-content">
        <article class="sw-card">
          <h3>Daily Verse</h3>
          <p class="sw-verse">"${verseText}"</p>
          <p class="sw-ref">${devotional.reference} (${versionLabel})</p>
        </article>

        <article class="sw-card">
          <details class="sw-details">
            <summary>Show Reflection and Prayer</summary>
            <div class="sw-details-content">
              <div class="sw-block">
                <h4>Devotional Reflection</h4>
                <p class="sw-text">${devotional.reflection}</p>
              </div>
              <div class="sw-block">
                <h4>Devotional Prayer</h4>
                <p class="sw-text">${devotional.prayer}</p>
              </div>
              <div class="sw-field">
                <label for="sw-user-reflection">Your Reflection (Today)</label>
                <textarea id="sw-user-reflection" placeholder="Write what God is showing you today...">${notes.reflection}</textarea>
              </div>
              <div class="sw-field">
                <label for="sw-user-prayer">Your Prayer (Today)</label>
                <textarea id="sw-user-prayer" placeholder="Write your personal prayer...">${notes.prayer}</textarea>
              </div>
              <div class="sw-actions">
                <button type="button" class="sw-btn" id="sw-save-notes">Save Today\'s Notes</button>
                <span class="sw-status" id="sw-save-status"></span>
              </div>
            </div>
          </details>
        </article>
      </div>
    `;

    target.parentElement.insertBefore(wrapper, target);

    const saveButton = wrapper.querySelector("#sw-save-notes");
    const statusNode = wrapper.querySelector("#sw-save-status");

    saveButton.addEventListener("click", async () => {
      const reflection = wrapper.querySelector("#sw-user-reflection").value.trim();
      const prayer = wrapper.querySelector("#sw-user-prayer").value.trim();
      await saveDailyUserNotes(reflection, prayer);
      statusNode.textContent = "Saved.";
      setTimeout(() => {
        statusNode.textContent = "";
      }, 1600);
    });
  }

  async function applyStillWaters(config) {
    const siteKey = getCurrentSiteKey();
    if (siteKey !== config.siteKey) {
      return;
    }

    const settings = await getSettings();
    const enabled = settings[siteKey] ? settings[siteKey].enabled !== false : true;

    if (!enabled || !isHomeFeedPage(siteKey)) {
      revealOriginalTargets(siteKey);
      return;
    }

    const targets = config.selectTargets();
    if (!targets.length) {
      return;
    }

    const primary = targets[0];
    if (!primary || !primary.parentElement) {
      return;
    }

    await renderOverlay(siteKey, primary, settings);

    const overlay = document.getElementById(makeOverlayId(siteKey));

    targets.forEach((node) => {
      if (node.getAttribute(`data-${SW_NS}-hidden`)) {
        return;
      }

      if (overlay && node.contains(overlay)) {
        return;
      }

      if (!node.getAttribute(`data-${SW_NS}-hidden`)) {
        node.setAttribute(`data-${SW_NS}-hidden`, siteKey);
        node.style.display = "none";
      }
    });
  }

  function startStillWaters(config) {
    const run = () => {
      applyStillWaters(config).catch(() => {
        // No-op by design: site DOMs change frequently.
      });
    };

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", run, { once: true });
    } else {
      run();
    }

    let timer = null;
    const observer = new MutationObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(run, 400);
    });

    observer.observe(document.documentElement, {
      childList: true,
      subtree: true
    });

    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === "sync" && changes.settings) {
        run();
      }
    });
  }

  window.StillWaters = { startStillWaters };
})();
