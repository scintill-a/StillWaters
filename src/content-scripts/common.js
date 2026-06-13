(function () {
  "use strict";

  const C = window.SelahConfig;
  const S = window.SelahStorage;
  const E = window.SelahEngine;

  const SITE_KEY_MAP = {
    "www.facebook.com": "facebook",
    "facebook.com": "facebook"
  };

  function getCurrentSiteKey() {
    return SITE_KEY_MAP[location.hostname] || "unknown";
  }

  function isHomeFeedPage(siteKey) {
    if (siteKey === "facebook") return location.pathname === "/";
    return false;
  }

  function parseRgb(value) {
    if (!value || value === "transparent") return null;
    const m = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
    return m ? { r: +m[1], g: +m[2], b: +m[3] } : null;
  }

  function getBasePageColor() {
    const bodyBg = parseRgb(getComputedStyle(document.body).backgroundColor);
    const rootBg = parseRgb(getComputedStyle(document.documentElement).backgroundColor);
    return bodyBg || rootBg || { r: 240, g: 243, b: 247 };
  }

  function isDarkPage() {
    const base = getBasePageColor();
    const lum = (0.2126 * base.r + 0.7152 * base.g + 0.0722 * base.b) / 255;
    return lum < 0.5;
  }

  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const [key, val] of Object.entries(attrs)) {
        if (key === "className") node.className = val;
        else if (key === "textContent") node.textContent = val;
        else if (key.startsWith("on")) node.addEventListener(key.slice(2).toLowerCase(), val);
        else node.setAttribute(key, val);
      }
    }
    for (const child of children) {
      if (typeof child === "string") node.appendChild(document.createTextNode(child));
      else if (child) node.appendChild(child);
    }
    return node;
  }

  async function renderOverlay(siteKey, target, settings) {
    const existingId = C.overlayId(siteKey);
    if (document.getElementById(existingId)) return;

    const devotional = await E.getTodayDevotional();
    const dark = isDarkPage();

    const arrowBtn = el("button", {
      className: "selah-arrow",
      id: "selah-new-verse",
      type: "button",
      title: "Next verse",
      "aria-label": "Show a different verse"
    });
    arrowBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>`;

    const verseEl = el("blockquote", { className: "selah-verse" },
      el("p", { className: "selah-verse-text", textContent: `\u201C${devotional.verse}\u201D` })
    );

    const refEl = el("p", { className: "selah-ref" },
      el("span", { textContent: `\u2014 ${devotional.reference}` }),
      el("span", { className: "selah-ref-version", textContent: " KJV" })
    );

    const refContainer = el("div", { className: "selah-ref-container" },
      refEl,
      arrowBtn
    );

    const detailsContent = el("div", { className: "selah-details-body" },
      el("div", { className: "selah-section" },
        el("h4", { className: "selah-section-label", textContent: "Reflection" }),
        el("p", { className: "selah-section-text", textContent: devotional.reflection })
      ),
      el("div", { className: "selah-section" },
        el("h4", { className: "selah-section-label", textContent: "Prayer" }),
        el("p", { className: "selah-section-text", textContent: devotional.prayer })
      )
    );

    const details = el("details", { className: "selah-details" },
      el("summary", { className: "selah-summary", textContent: "Reflection & Prayer" }),
      detailsContent
    );

    const body = el("div", { className: "selah-body" },
      verseEl,
      refContainer,
      details
    );

    const content = el("div", { className: "selah-content" },
      body
    );

    const wrapper = el("section", {
      className: `selah-overlay ${dark ? "selah-dark" : "selah-light"}`,
      id: existingId,
      role: "complementary",
      "aria-label": "Selah devotional"
    }, content);

    wrapper.setAttribute(C.overlayAttr(), siteKey);

    target.parentElement.insertBefore(wrapper, target);

    arrowBtn.addEventListener("click", async () => {
      arrowBtn.disabled = true;
      try {
        const newDev = await E.getNewDevotional();

        body.classList.add("selah-transitioning");

        setTimeout(() => {
          wrapper.querySelector(".selah-verse-text").textContent = `\u201C${newDev.verse}\u201D`;
          wrapper.querySelector(".selah-ref span:first-child").textContent = `\u2014 ${newDev.reference}`;
          const sections = wrapper.querySelectorAll(".selah-section-text");
          if (sections[0]) sections[0].textContent = newDev.reflection;
          if (sections[1]) sections[1].textContent = newDev.prayer;

          body.classList.remove("selah-transitioning");
          body.classList.add("selah-entering");
          setTimeout(() => body.classList.remove("selah-entering"), 400);
        }, 250);
      } catch (err) {
        console.warn("New verse error:", err.message);
      } finally {
        arrowBtn.disabled = false;
      }
    });

    requestAnimationFrame(() => {
      wrapper.classList.add("selah-visible");
    });
  }

  function revealFeed() { document.documentElement.classList.add("selah-feed-visible"); }
  function hideFeed()   { document.documentElement.classList.remove("selah-feed-visible"); }

  function removeOverlay(siteKey) {
    const o = document.getElementById(C.overlayId(siteKey));
    if (o) o.remove();
  }

  function hideTargets(siteKey, targets, overlay) {
    targets.forEach((node) => {
      if (node.getAttribute(C.hiddenAttr())) return;
      if (overlay && node.contains(overlay)) return;
      node.setAttribute(C.hiddenAttr(), siteKey);
      node.style.display = "none";
    });
  }

  function revealTargets(siteKey) {
    document.querySelectorAll(`[${C.hiddenAttr()}="${siteKey}"]`).forEach((node) => {
      node.style.removeProperty("display");
      node.removeAttribute(C.hiddenAttr());
    });
  }

  async function applySelah(config) {
    const siteKey = getCurrentSiteKey();
    if (siteKey !== config.siteKey) return;

    const settings = await S.getSettings();
    const enabled = settings[siteKey] ? settings[siteKey].enabled !== false : true;

    if (!enabled || !isHomeFeedPage(siteKey)) {
      revealTargets(siteKey);
      removeOverlay(siteKey);
      revealFeed();
      return;
    }

    hideFeed();
    const targets = config.selectTargets();
    if (!targets.length) return;

    const primary = targets[0];
    if (!primary || !primary.parentElement) return;

    await renderOverlay(siteKey, primary, settings);
    const overlay = document.getElementById(C.overlayId(siteKey));
    hideTargets(siteKey, targets, overlay);
  }

  function start(config) {
    const run = () => applySelah(config).catch((e) => console.warn(e.message));

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", run, { once: true });
    } else {
      run();
    }

    let timer = null;
    const observer = new MutationObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(run, 350);
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "sync" && changes.settings) run();
    });
  }

  window.Selah = Object.freeze({ start });
})();
