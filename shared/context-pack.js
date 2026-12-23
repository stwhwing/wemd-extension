// WeMD Context Pack pure functions (v0.5.0).
// No chrome.*, no DOM, no network: usable in the batch page and in Node tests.
// Output contract is documented in PLAN_v0.5.0.md section 4.2.
(function (root) {
  "use strict";

  var DEFAULT_TASK = "Use the sources below. Cite claims as [S1], [S2], …";
  var GENERATOR = "WeMD 0.5.0";
  var PACK_VERSION = 1;
  var MAX_SOURCES = 10;
  var MIN_SOURCES = 2;
  var TRACKING_PARAM = /^(?:utm_.*|fbclid|gclid|dclid|igshid|mc_cid|mc_eid|_ga|_gl)$/i;

  function getTokenizer() {
    if (root && root.WEMDTokenizer) return root.WEMDTokenizer;
    if (typeof module !== "undefined" && module.exports && typeof require === "function") {
      try { return require("./tokenizer.js"); } catch (e) { /* ignore */ }
    }
    return null;
  }

  function pad2(n) { return (n < 10 ? "0" : "") + n; }

  function formatLocalIso(d) {
    d = d instanceof Date ? d : (d ? new Date(d) : new Date());
    if (isNaN(d.getTime())) d = new Date();
    var off = -d.getTimezoneOffset();
    var sign = off >= 0 ? "+" : "-";
    var ao = Math.abs(off);
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) +
      "T" + pad2(d.getHours()) + ":" + pad2(d.getMinutes()) + ":" + pad2(d.getSeconds()) +
      sign + pad2(Math.floor(ao / 60)) + ":" + pad2(ao % 60);
  }

  function dateStamp(d) {
    d = d instanceof Date ? d : (d ? new Date(d) : new Date());
    if (isNaN(d.getTime())) d = new Date();
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  function filenameDate(d) { return dateStamp(d); }

  // Track-free, fragment-free canonical URL key for duplicate detection only.
  // The original URL is always kept in the pack output (Source / YAML `url`).
  function normalizeUrl(url) {
    var raw = String(url == null ? "" : url).trim();
    if (!raw) return "";
    try {
      var u = new URL(raw);
      var path = u.pathname || "/";
      path = path.replace(/\/+$/, "");
      var pairs = [];
      u.searchParams.forEach(function (value, key) {
        if (TRACKING_PARAM.test(key)) return;
        pairs.push([key, value]);
      });
      pairs.sort(function (a, b) {
        if (a[0] === b[0]) return a[1] < b[1] ? -1 : (a[1] > b[1] ? 1 : 0);
        return a[0] < b[0] ? -1 : 1;
      });
      var query = pairs.map(function (p) {
        return encodeURIComponent(p[0]) + "=" + encodeURIComponent(p[1]);
      }).join("&");
      return u.origin + path + (query ? "?" + query : "");
    } catch (e) {
      return raw;
    }
  }

  function normalizeContent(md) {
    return String(md == null ? "" : md)
      .replace(/\r\n?/g, "\n")
      .split("\n")
      .map(function (line) { return line.replace(/[ \t]+$/g, ""); })
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  // Deterministic non-cryptographic content fingerprint (two seeded FNV-1a
  // 32-bit hashes + length). Used only to skip identical bodies; not security.
  function contentHash(md) {
    var s = normalizeContent(md);
    var h1 = 0x811c9dc5, h2 = 0x9e3779b9;
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
      h2 = Math.imul(h2 ^ c, 0x85ebca6b) >>> 0;
    }
    function hex(n) { return ("00000000" + n.toString(16)).slice(-8); }
    return "v1-" + hex(h1) + hex(h2) + "-" + s.length;
  }

  function yamlQuote(value) {
    return JSON.stringify(String(value == null ? "" : value))
      .replace(/\u2028/g, "\\u2028")
      .replace(/\u2029/g, "\\u2029");
  }

  function siteFromUrl(url) {
    try { return new URL(url).hostname || ""; } catch (e) { return ""; }
  }

  function truncatePreview(md, limit) {
    var max = limit == null ? 2000 : limit;
    var s = String(md == null ? "" : md);
    if (s.length <= max) return s;
    if (max <= 1) return s.slice(0, max);
    return s.slice(0, max - 1) + "…";
  }

  // Basic dedupe:
  //   1) same normalized URL -> keep first only
  //   2) same normalized body hash -> keep first only
  // Different URLs with similar paragraphs are NEVER touched.
  function prepareSources(sources) {
    var accepted = [];
    var skipped = [];
    var seenUrl = {}, seenHash = {};
    var list = Array.isArray(sources) ? sources : [];
    for (var i = 0; i < list.length; i++) {
      var src = list[i] || {};
      var title = String(src.title || src.url || "Untitled").replace(/\s+/g, " ").trim();
      var url = String(src.url || "").trim();
      if (src.ok === false || !String(src.md == null ? "" : src.md).trim()) {
        skipped.push({ index: i, title: title, url: url, reason: "empty_or_failed" });
        continue;
      }
      var normUrl = normalizeUrl(url);
      if (normUrl && seenUrl[normUrl] != null) {
        skipped.push({ index: i, title: title, url: url, reason: "duplicate_url", keptId: seenUrl[normUrl] });
        continue;
      }
      var hash = contentHash(src.md);
      if (seenHash[hash] != null) {
        skipped.push({ index: i, title: title, url: url, reason: "duplicate_content", keptId: seenHash[hash] });
        continue;
      }
      var id = "S" + (accepted.length + 1);
      if (normUrl) seenUrl[normUrl] = id;
      seenHash[hash] = id;
      accepted.push({
        id: id,
        title: title,
        url: url,
        site: siteFromUrl(url),
        accessed: String(src.accessed || ""),
        md: normalizeContent(src.md),
        meta: src.meta || {},
        tabId: src.tabId,
      });
    }
    return { accepted: accepted, skipped: skipped };
  }

  function validateSelection(count) {
    var n = Number(count) || 0;
    if (n < MIN_SOURCES) return { valid: false, count: n, reason: "min", min: MIN_SOURCES, max: MAX_SOURCES };
    if (n > MAX_SOURCES) return { valid: false, count: n, reason: "max", min: MIN_SOURCES, max: MAX_SOURCES };
    return { valid: true, count: n, reason: "", min: MIN_SOURCES, max: MAX_SOURCES };
  }

  function computeBudget(totalTokens, budget) {
    var limit = budget == null || budget === "none" || budget === "" ? null : Number(budget);
    if (!limit || !isFinite(limit) || limit <= 0) {
      return { budget: "none", limit: null, over: false, remaining: null, overBy: 0, tokens: totalTokens };
    }
    var delta = limit - totalTokens;
    return {
      budget: String(limit),
      limit: limit,
      over: delta < 0,
      remaining: delta >= 0 ? delta : 0,
      overBy: delta < 0 ? -delta : 0,
      tokens: totalTokens,
    };
  }

  function buildFrontMatter(meta) {
    var lines = ["---"];
    lines.push("wemd_pack_version: " + PACK_VERSION);
    lines.push("title: " + yamlQuote(meta.title));
    lines.push("created: " + yamlQuote(meta.created));
    lines.push("generator: " + yamlQuote(GENERATOR));
    lines.push("tokenizer: " + yamlQuote(meta.tokenizer));
    lines.push("token_count: " + meta.token_count);
    lines.push("source_count: " + meta.sources.length);
    lines.push("sources:");
    for (var i = 0; i < meta.sources.length; i++) {
      var s = meta.sources[i];
      lines.push("  - id: " + s.id);
      lines.push("    title: " + yamlQuote(s.title));
      lines.push("    url: " + yamlQuote(s.url));
      lines.push("    site: " + yamlQuote(s.site));
      lines.push("    accessed: " + yamlQuote(s.accessed));
      lines.push("    tokens: " + s.tokens);
    }
    lines.push("---");
    return lines.join("\n");
  }

  function renderMarkdown(opts) {
    var lines = [];
    lines.push(buildFrontMatter({
      title: opts.yamlTitle,
      created: opts.created,
      tokenizer: opts.tokenizer,
      token_count: opts.tokenCount,
      sources: opts.sources,
    }));
    lines.push("");
    lines.push("# Context Pack: " + opts.displayTitle);
    lines.push("");
    lines.push("## Task");
    lines.push("");
    lines.push(opts.taskText);
    lines.push("");
    lines.push("## Sources");
    lines.push("");
    for (var i = 0; i < opts.sources.length; i++) {
      var s = opts.sources[i];
      lines.push("- [" + s.id + "] " + s.title + " — " + s.url + "（" + s.tokens + " tokens）");
    }
    for (var j = 0; j < opts.sources.length; j++) {
      var src = opts.sources[j];
      lines.push("");
      lines.push("---");
      lines.push("");
      lines.push("## [" + src.id + "] " + src.title);
      lines.push("");
      lines.push("Source: " + src.url);
      lines.push("");
      lines.push(src.md);
    }
    return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
  }

  function buildContextPack(options) {
    options = options || {};
    var TK = getTokenizer();
    if (!TK) throw new Error("WEMDTokenizer is required to build a Context Pack");
    var modeRequested = TK.normalizeMode ? TK.normalizeMode(options.tokenizer || options.tokenizerMode || "o200k_base") : (options.tokenizer || options.tokenizerMode || "o200k_base");
    var desc = TK.describe(modeRequested);
    var effectiveMode = desc.mode;
    var now = options.now ? new Date(options.now) : new Date();
    if (isNaN(now.getTime())) now = new Date();
    var nowIso = formatLocalIso(now);
    var stamp = dateStamp(now);

    var prepared = options.sources && options.sources.accepted ? options.sources : prepareSources(options.sources);
    var accepted = prepared.accepted || [];
    var skipped = prepared.skipped || [];
    if (!accepted.length) {
      return {
        ok: false,
        reason: "no_sources",
        markdown: "",
        skipped: skipped,
        tokenizer: desc,
      };
    }

    var baseTitleRaw = options.title != null ? String(options.title).replace(/\s+/g, " ").trim() : "";
    var displayTitle = baseTitleRaw || stamp;
    var yamlTitle = "Context Pack — " + displayTitle;
    var rawTask = options.task == null ? "" : String(options.task).replace(/\r\n?/g, "\n");
    var taskText = rawTask.trim() ? rawTask : DEFAULT_TASK;

    var sources = accepted.map(function (s) {
      var accessed = s.accessed ? String(s.accessed) : nowIso;
      var tokens = TK.countDetailed(s.md, modeRequested).tokens;
      return {
        id: s.id,
        title: s.title,
        url: s.url,
        site: s.site || siteFromUrl(s.url),
        accessed: accessed,
        tokens: tokens,
        md: normalizeContent(s.md),
        meta: s.meta || {},
        tabId: s.tabId,
      };
    });

    // Fixed point: token_count counts the final markdown including the
    // front-matter line that contains token_count itself.
    var n = 0;
    var markdown = "";
    for (var iter = 0; iter < 10; iter++) {
      markdown = renderMarkdown({
        yamlTitle: yamlTitle,
        displayTitle: displayTitle,
        created: nowIso,
        tokenizer: effectiveMode,
        tokenCount: n,
        taskText: taskText,
        sources: sources,
      });
      var counted = TK.countDetailed(markdown, modeRequested).tokens;
      if (counted === n) break;
      n = counted;
    }
    // Safety: if the loop ended without exact equality (digit-width edge),
    // emit the markdown whose count matches the stored number, and report the
    // actual recount so callers can verify.
    var finalCounted = TK.countDetailed(markdown, modeRequested).tokens;
    if (finalCounted !== n) {
      n = finalCounted;
      markdown = renderMarkdown({
        yamlTitle: yamlTitle,
        displayTitle: displayTitle,
        created: nowIso,
        tokenizer: effectiveMode,
        tokenCount: n,
        taskText: taskText,
        sources: sources,
      });
      finalCounted = TK.countDetailed(markdown, modeRequested).tokens;
    }

    return {
      ok: true,
      markdown: markdown,
      title: yamlTitle,
      displayTitle: displayTitle,
      createdAt: nowIso,
      dateStamp: stamp,
      filename: "wemd-context-pack-" + stamp + ".md",
      tokenizer: desc,
      tokenizerMode: effectiveMode,
      exact: !!desc.exact,
      fallback: !!desc.fallback,
      tokenCount: finalCounted,
      sourceCount: sources.length,
      sources: sources.map(function (s) {
        return {
          id: s.id, title: s.title, url: s.url, site: s.site,
          accessed: s.accessed, tokens: s.tokens,
        };
      }),
      sourceBodies: sources.map(function (s) { return { id: s.id, md: s.md }; }),
      skipped: skipped,
    };
  }

  root.WEMDContextPack = {
    version: "0.5.0",
    DEFAULT_TASK: DEFAULT_TASK,
    GENERATOR: GENERATOR,
    PACK_VERSION: PACK_VERSION,
    MIN_SOURCES: MIN_SOURCES,
    MAX_SOURCES: MAX_SOURCES,
    formatLocalIso: formatLocalIso,
    dateStamp: dateStamp,
    filenameDate: filenameDate,
    normalizeUrl: normalizeUrl,
    normalizeContent: normalizeContent,
    contentHash: contentHash,
    yamlQuote: yamlQuote,
    siteFromUrl: siteFromUrl,
    truncatePreview: truncatePreview,
    prepareSources: prepareSources,
    validateSelection: validateSelection,
    computeBudget: computeBudget,
    buildContextPack: buildContextPack,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = root.WEMDContextPack;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);