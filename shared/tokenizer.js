// WeMD offline tokenizer wrapper (v0.5.0).
// Exact GPT BPE counts are provided by the locally bundled gpt-tokenizer 4.1.2
// encodings (shared/vendor/gpt-tokenizer.bundle.js). No network calls, ever.
// The chars/4 mode stays available as an explicitly-labelled estimate.
(function (root) {
  "use strict";

  var DEFAULT_MODE = "o200k_base";
  var MODES = {
    o200k_base: {
      id: "o200k_base",
      exact: true,
      shortLabel: "o200k_base",
      label: "o200k_base (exact GPT tokens)",
      zhLabel: "o200k_base（GPT 精确计数）",
    },
    cl100k_base: {
      id: "cl100k_base",
      exact: true,
      shortLabel: "cl100k_base",
      label: "cl100k_base (exact GPT tokens)",
      zhLabel: "cl100k_base（GPT 精确计数）",
    },
    chars4: {
      id: "chars4",
      exact: false,
      shortLabel: "chars/4",
      label: "estimate (chars/4)",
      zhLabel: "估算（chars/4）",
    },
  };

  function hasMode(mode) {
    return Object.prototype.hasOwnProperty.call(MODES, mode);
  }

  function normalizeMode(mode) {
    return hasMode(mode) ? mode : DEFAULT_MODE;
  }

  function getLib() {
    var l = root && root.WEMD_TOKENIZER_LIB;
    return l && typeof l.countTokens === "function" ? l : null;
  }

  function available(mode) {
    mode = normalizeMode(mode);
    if (!MODES[mode].exact) return true;
    return !!getLib();
  }

  function estimateChars4(text) {
    return Math.round(String(text == null ? "" : text).length / 4);
  }

  // Returns a plain integer. If an exact mode was requested but the bundled
  // library is missing, callers that display the number MUST use describe()/
  // countDetailed() so the fallback is never mislabelled as exact.
  function countTokens(text, mode) {
    mode = normalizeMode(mode);
    if (MODES[mode].exact) {
      var lib = getLib();
      if (lib) return lib.countTokens(String(text == null ? "" : text), mode);
    }
    return estimateChars4(text);
  }

  function describe(mode, lang) {
    var requested = normalizeMode(mode);
    var def = MODES[requested];
    if (def.exact && !getLib()) {
      return {
        mode: "chars4",
        requestedMode: requested,
        exact: false,
        fallback: true,
        shortLabel: MODES.chars4.shortLabel,
        label: MODES.chars4.label,
        zhLabel: MODES.chars4.zhLabel,
      };
    }
    return {
      mode: requested,
      requestedMode: requested,
      exact: !!def.exact,
      fallback: false,
      shortLabel: def.shortLabel,
      label: def.label,
      zhLabel: def.zhLabel,
    };
  }

  function countDetailed(text, mode) {
    var d = describe(mode);
    var n = d.exact ? countTokens(text, d.mode) : estimateChars4(text);
    return {
      tokens: n,
      chars: String(text == null ? "" : text).length,
      mode: d.mode,
      requestedMode: d.requestedMode,
      exact: d.exact,
      fallback: d.fallback,
      shortLabel: d.shortLabel,
      label: d.label,
      zhLabel: d.zhLabel,
    };
  }

  // Raw page HTML is counted with the documented chars/4 estimate; Markdown is
  // counted with the selected mode (exact by default). The result records both
  // bases explicitly so the UI can label the comparison honestly.
  function compareRawToMarkdown(rawChars, markdown, mode) {
    var rawEstimate = Math.round((Number(rawChars) || 0) / 4);
    var md = countDetailed(markdown, mode);
    var saved = rawEstimate - md.tokens;
    var pct = rawEstimate > 0 ? Math.round((saved / rawEstimate) * 100) : 0;
    return {
      rawEstimate: rawEstimate,
      rawBasis: "chars/4 estimate",
      md: md,
      mdTokens: md.tokens,
      saved: saved,
      savedPct: pct,
      mixedBasis: true,
    };
  }

  function label(mode, lang) {
    var d = describe(mode);
    if (lang === "zh") return d.zhLabel;
    return d.label;
  }

  function shortLabel(mode) {
    return describe(mode).shortLabel;
  }

  root.WEMDTokenizer = {
    version: "0.5.0",
    DEFAULT_MODE: DEFAULT_MODE,
    MODES: MODES,
    normalizeMode: normalizeMode,
    available: available,
    estimateChars4: estimateChars4,
    countTokens: countTokens,
    describe: describe,
    countDetailed: countDetailed,
    compareRawToMarkdown: compareRawToMarkdown,
    label: label,
    shortLabel: shortLabel,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = root.WEMDTokenizer;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);