// WeMD result bridge (content -> extension). v4: storage round-trip.
// Firefox real-device retest history (2026-10-21):
//  r1) executeScript({func}) return values came back undefined -> bare "No result".
//  r2) tabs.sendMessage to a DYNAMICALLY injected listener threw
//      "Receiving end does not exist" even after injection reported success.
//  r3) content -> extension chrome.runtime.sendMessage ALSO never reached the
//      popup (10s timeout, "runner did not respond"). Extension messaging is
//      simply unreliable for dynamically injected scripts on Firefox, so v4
//      stops depending on it entirely: the runner writes the result INTO
//      chrome.storage.local and the caller polls for it. Storage is a baseline
//      capability of every content script regardless of host permissions.
// chrome.runtime.sendMessage is kept only as a fast-path bonus for Chrome.
(function () {
  var LAST_KEY = "__wemdLastReqId";
  var RES_KEY = "wemdRes";
  var PROBE_KEY = "wemdProbe";

  function runOnce(selectionOnly) {
    try {
      if (typeof window.__wemdExtract !== "function") {
        return { ok: false, error: "extractor missing (libs injection incomplete)" };
      }
      return window.__wemdExtract({ selectionOnly: !!selectionOnly });
    } catch (e) {
      return { ok: false, error: String((e && e.message) || e).slice(0, 200) };
    }
  }

  function handleReq(req) {
    if (!req || !req.id) return;
    if (window[LAST_KEY] === req.id) return; // already handled (re-injection is idempotent)
    window[LAST_KEY] = req.id;
    console.debug("[WeMD runner] handling req", req.id, "readyState", document.readyState);
    // Probe FIRST so the caller can tell "runner is alive" from "runner never ran"
    // even if extraction below hangs or the reply write fails.
    try { chrome.storage.local.set({ wemdProbe: { id: req.id, ts: Date.now() } }); }
    catch (e) { console.error("[WeMD runner] probe write failed:", e && e.message); }
    var res = runOnce(req.selectionOnly);
    if (!res || !res.ok) console.error("[WeMD runner] extract failed:", res && res.error);
    else console.debug("[WeMD runner] extracted", (res.basis || ""), "md", (res.md || "").length, "chars");
    // Primary reply channel: storage round-trip (immune to messaging quirks).
    try {
      chrome.storage.local.set({ wemdRes: { id: req.id, ts: Date.now(), res: res } });
    } catch (e) { console.error("[WeMD runner] storage reply failed:", e && e.message); }
    // Secondary fast path (works on Chrome/Edge): runtime message.
    try {
      chrome.runtime.sendMessage({ type: "wemd-result", id: req.id, res: res }, function () {
        void chrome.runtime.lastError; // no listener / port closed is fine here
      });
    } catch (e) { /* secondary only; storage reply already covers us */ }
  }

  function init() {
    if (!chrome || !chrome.runtime || !chrome.storage || !chrome.storage.local) return;
    chrome.storage.local.get("wemdReq", function (s) {
      handleReq(s && s.wemdReq);
    });
    // Keep a tab-message listener as a secondary channel (probes / tests).
    if (chrome.runtime.onMessage && !window.__wemdRunnerInstalled) {
      window.__wemdRunnerInstalled = true;
      chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
        if (!msg || msg.type !== "wemd-extract") return; // not ours
        try { sendResponse(runOnce(!!msg.selectionOnly)); } catch (e) { /* port closed */ }
        return false; // synchronous response
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
