// WeChat Official Account adapter (v0.4.8).
// The dedicated WeChat extractor already handles hidden template nodes and
// promo tails; this adapter adds a light, idempotent pass on CLONED DOM only
// (never the live page) plus source metadata for downstream front-matter.
(function () {
  var R = window.__wemdSiteRules;
  if (!R) return;
  R.register({
    name: "wechat",
    basis: "WeChat article (site adapter)",
    meta: { source: "WeChat Official Account" },
    match: function (url) { return /(^|\.)mp\.weixin\.qq\.com$/i.test(new URL(url).hostname || ""); },
    clean: function (root) {
      var removed = 0;
      // QR-code / follow cards that survive the dedicated extractor are
      // always img-wrapped promo blocks inside #js_content.
      var cards = root.querySelectorAll("#js_content img[data-src*='qrcode'], #js_content .qr_code_pc");
      Array.prototype.forEach.call(cards, function (img) {
        var card = img.closest("p, section, div");
        if (card && (card.textContent || "").trim().length < 120) { card.remove(); removed += 1; }
      });
      return removed;
    },
  });
})();
