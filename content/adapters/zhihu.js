// Zhihu adapter (v0.4.8).
// Complements (never replaces) the dedicated zhihuExtract(): on the generic
// Readability path it strips tracker-wrapped links and returns source metadata.
(function () {
  var R = window.__wemdSiteRules;
  if (!R) return;
  R.register({
    name: "zhihu",
    basis: "Zhihu page (site adapter)",
    meta: { source: "Zhihu" },
    match: function (url) { return /(^|\.)zhihu\.com$/i.test(new URL(url).hostname || ""); },
    clean: function (root) {
      var removed = 0;
      // zhida entity links carry 500+ char JWT tokens and inflate token counts.
      var links = root.querySelectorAll("a[href*='zhida.zhihu.com']");
      Array.prototype.forEach.call(links, function (a) {
        var t = document.createTextNode((a.textContent || "").replace(/[\u200b\u200c\u200d\ufeff]/g, ""));
        a.parentNode && a.parentNode.replaceChild(t, a);
        removed += 1;
      });
      return removed;
    },
  });
})();
