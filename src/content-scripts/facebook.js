(function () {
  "use strict";

  window.Selah.start({
    siteKey: "facebook",
    selectTargets: () => {
      const selectors = [
        '[role="main"] [role="feed"]',
        '[role="feed"]',
        'div[data-pagelet="MainFeed"]',
        'div[data-pagelet="StreamingBrowseFeed"]',
        'div[aria-label*="Feed"]'
      ];

      for (const selector of selectors) {
        const nodes = Array.from(document.querySelectorAll(selector)).filter(
          (node) => node.offsetHeight > 260 && node.offsetWidth > 260
        );
        if (nodes.length) {
          return nodes;
        }
      }

      const main = document.querySelector('[role="main"]');
      if (!main) return [];

      const candidates = Array.from(main.querySelectorAll("div, section")).filter(
        (node) => node.offsetHeight > 520 && node.offsetWidth > 280
      );

      const scored = candidates
        .map((node) => {
          const score = node.querySelectorAll('[aria-posinset], div[role="article"], div[data-ad-preview]').length;
          return { node, score };
        })
        .filter((item) => item.score >= 3)
        .sort((a, b) => b.score - a.score);

      if (scored.length) return [scored[0].node];
      if (main.offsetHeight > 600) return [main];

      return [];
    }
  });
})();
