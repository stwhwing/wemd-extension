// WeMD v0.5.0 site-adapter registry.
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
  // v0.5.0 adds `extract(root, url, helpers)` for sites whose content needs a
  // deterministic markdown shape (X thread, Reddit post+comments, YouTube …).
  // helpers.turndown(html) converts an HTML fragment with WeMD's Turndown rules.
  function applySiteRules(root, url, helpers) {
    var out = { cleaned: 0, basis: "", meta: {}, matched: [], direct: null };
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
      if (!out.direct && typeof r.extract === "function") {
        try {
          var d = r.extract(root, url, helpers || {});
          if (d && d.md && String(d.md).trim()) {
            out.direct = {
              name: r.name,
              title: d.title || "",
              md: String(d.md),
              basis: d.basis || r.basis || ("Site adapter: " + r.name),
            };
            if (d.meta) {
              Object.keys(d.meta).forEach(function (k) { out.meta[k] = d.meta[k]; });
            }
          }
        } catch (e2) {
          // fail-open: Readability fallback still runs
        }
      }
    });
    return out;
  }

  window.__wemdSiteRules = {
    version: "0.5.0",
    register: register,
    count: function () { return rules.length; },
    matched: matched,
    applySiteRules: applySiteRules,
  };
})();