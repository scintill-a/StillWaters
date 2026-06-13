(function () {
  "use strict";

  const NAMESPACE = "selah";
  const VERSION = "2.1.0";

  function defaultSettings() {
    return {
      version: VERSION,
      facebook: { enabled: true }
    };
  }

  function dateKey(date) {
    const d = date || new Date();
    return d.toISOString().slice(0, 10);
  }

  function reflectionKey(day) { return `${NAMESPACE}-reflection-${day}`; }
  function prayerKey(day)      { return `${NAMESPACE}-prayer-${day}`; }
  function devotionalIndexKey(day) { return `${NAMESPACE}-devIndex-${day}`; }
  function lastSavedKey(day)   { return `${NAMESPACE}-lastSaved-${day}`; }
  function shownIndicesKey()   { return `${NAMESPACE}-shownIndices`; }

  function overlayId(siteKey) { return `${NAMESPACE}-overlay-${siteKey}`; }
  function hiddenAttr()       { return `data-${NAMESPACE}-hidden`; }
  function overlayAttr()      { return `data-${NAMESPACE}-overlay`; }

  const SUPPORTED_SITES = Object.freeze(["facebook"]);

  window.SelahConfig = Object.freeze({
    NAMESPACE,
    VERSION,
    SUPPORTED_SITES,
    defaultSettings,
    dateKey,
    reflectionKey,
    prayerKey,
    devotionalIndexKey,
    lastSavedKey,
    shownIndicesKey,
    overlayId,
    hiddenAttr,
    overlayAttr
  });
})();
