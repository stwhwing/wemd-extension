// Juejin adapter (v0.4.8) — NEW site coverage for the Chinese-content moat.
// Juejin article pages inject floating panels and recommendation lists that
// Readability sometimes promotes into the article body. This adapter prunes
// those non-article blocks from the CLONED DOM before Readability runs.
(function () {
  var R = window.__wemdSiteRules;
  if (!R) return;
  R.register({
    name: "juejin",
    basis: "Juejin article (site adapter)",
    meta: { source: "Juejin" },
    match: function (url) { return /(^|\.)juejin\.cn$/i.test(new URL(url).hostname || ""); },
    clean: function (root) {
      var selectors = [
        ".article-suspended-panel",
        ".recommend-list",
        ".sidebar",
        ".author-info-box",
        "#comment-list",
        ".related-articles",
      ];
      var removed = 0;
      selectors.forEach(function (sel) {
        Array.prototype.forEach.call(root.querySelectorAll(sel), function (n) {
          n.remove();
          removed += 1;
        });
      });
      return removed;
    },
  });
})();
