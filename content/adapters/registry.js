// WeMD v0.4.8 site-adapter registry.
// Injected BEFORE the per-site rule modules and extractor.js via RUNNER_LIBS.
// Pure local DOM cleanup + metadata enrichment; ZERO network requests.
(function () {
  if (window.__wemdSiteRules) return; // idempotent re-injection
  var rules = [];

  function register(rule) {
    if (rule && typeof rule.match === "function") rules.push(rule);
  }

  function matched(url, root) {
    return rules.filter(function (r) {
      try { return r.match(url, root); } catch (e) { return false; }
    });
  }

  // Single entry point called by extractor.js. Each rule is isolated: a broken
  // adapter must never break conversion (fail-open). Returns a plain result.
  function applySiteRules(root, url) {
    var out = { cleaned: 0, basis: "", meta: {}, matched: [] };
    if (!root) return out;
    matched(url || (location && location.href) || "", root).forEach(function (r) {
      try {
        out.matched.push(r.name);
        if (typeof r.clean === "function") out.cleaned += (r.clean(root) || 0);
        if (r.basis) out.basis = r.basis;
        if (r.meta) {
          Object.keys(r.meta).forEach(function (k) { out.meta[k] = r.meta[k]; });
        }
      } catch (e) {
        // fail-open: one bad rule must not abort extraction
      }
    });
    return out;
  }

  window.__wemdSiteRules = {
    version: "0.4.8",
    register: register,
    count: function () { return rules.length; },
    matched: matched,
    applySiteRules: applySiteRules,
  };
})();
