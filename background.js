// WeMD background service worker (MV3)
// Responsibilities: context menus, download-based right-click actions, badge feedback.
// No network requests are ever made by this extension.

const MENU_PAGE = "wemd-download-page";
const MENU_SELECTION = "wemd-download-selection";

function createWeMDMenus() {
  // Duplicate-id errors are expected when the menus already exist (Firefox
  // re-runs the background on every temporary-add-on load, Chrome on every
  // service-worker boot). Swallow them instead of throwing.
  var ignore = function () { void chrome.runtime.lastError; };
  try {
    chrome.contextMenus.create({
      id: MENU_PAGE,
      title: "WeMD：下载整页为 Markdown / Download page as Markdown",
      contexts: ["page"],
    }, ignore);
  } catch (e) { /* menus API unavailable — nothing to register */ }
  try {
    chrome.contextMenus.create({
      id: MENU_SELECTION,
      title: "WeMD：下载选中内容为 Markdown / Download selection as Markdown",
      contexts: ["selection"],
    }, ignore);
  } catch (e) { /* menus API unavailable — nothing to register */ }
}

// D6 (2026-12-13, full-048 retest): Firefox showed NEITHER menu item. Native
// context-menu screenshots on mp.weixin.qq.com and example.com list 另存页面为 /
// 全选 / 截图 / 检查 …, no WeMD entry. Two Firefox-specific traps caused it:
//   1. runtime.onInstalled does not fire for about:debugging temporary add-ons,
//      so wiring menu creation ONLY to onInstalled leaves such a build with no
//      menus at all;
//   2. the creates used to live INSIDE the chrome.contextMenus.removeAll(callback)
//      shim, and that callback is not guaranteed to run on Firefox — a missed
//      callback silently skipped both creates.
// Fix: create on every background boot (idempotent via the swallowed
// duplicate-id error) and keep a guarded refresh on install/update.
createWeMDMenus();
chrome.runtime.onInstalled.addListener(function () {
  try {
    chrome.contextMenus.removeAll(function () { createWeMDMenus(); });
  } catch (e) {
    createWeMDMenus();
  }
  // Belt-and-braces: if the removeAll callback never fires, create anyway.
  setTimeout(createWeMDMenus, 500);
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (!tab || !tab.id || tab.id < 0) return;
  const selectionOnly = info.menuItemId === MENU_SELECTION;
  injectAndExtract(tab.id, selectionOnly)
    .then((res) => {
      if (!res || !res.ok) {
        flashBadge("✕", res && res.error ? res.error : "extract failed");
        return;
      }
      downloadMarkdown(res);
      flashBadge("✓", "downloaded");
    })
    .catch((e) => {
      flashBadge("✕", String(e).slice(0, 60));
    });
});

// Extraction channel v5 (per-file lib injection + func runner — Firefox-proven).
// Firefox retest findings (2026-10-21, rounds 1-4): func injection + storage
// round-trip work, but the executeScript({files}) batch never delivered the
// extractor, and Firefox reports per-script errors in InjectionResult.error
// (NOT chrome.runtime.lastError — MDN), so the old callback swallowed them.
// v5: inject the 3 lib files one by one collecting results[].error, then run
// the runner as a FUNC, which writes probe + result into chrome.storage.local;
// callers poll storage. runtime messaging stays as a Chrome fast-path bonus.
var BG_PENDING = {};
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg) return;
  // Batch tab (batch/batch.html) delegates per-tab extraction to the single,
  // Firefox-proven channel below. Async response -> keep the channel open.
  if (msg.type === "wemd-bg-extract" && typeof msg.tabId === "number" && msg.tabId > 0) {
    injectAndExtract(msg.tabId, !!msg.selectionOnly).then(sendResponse);
    return true;
  }
  if (msg.type !== "wemd-result" || !msg.id) return;
  const cb = BG_PENDING[msg.id];
  if (cb) {
    delete BG_PENDING[msg.id];
    cb(msg.res || null);
  }
  return; // synchronous; no async response needed
});

// Leading "/" is REQUIRED: Firefox resolves executeScript({files}) paths
// against the CALLING page URL, not the extension root (round-5 retest
// evidence). Absolute paths work on Firefox AND Chrome alike.
const RUNNER_LIBS = [
  "/content/libs/readability.js",
  "/content/libs/turndown.js",
  "/content/adapters/registry.js",
  "/content/adapters/wechat.js",
  "/content/adapters/zhihu.js",
  "/content/adapters/juejin.js",
  "/content/adapters/youtube.js",
  "/content/adapters/x.js",
  "/content/adapters/reddit.js",
  "/content/adapters/github.js",
  "/content/adapters/arxiv.js",
  "/content/extractor.js",
];

function injectOneFileBg(tabId, file) {
  return new Promise((resolve) => {
    const readResults = (results) => {
      const r = results && results[0];
      resolve(r && r.error != null ? `${file}: ${String(r.error).slice(0, 140)}` : null);
    };
    const p = chrome.scripting.executeScript({ target: { tabId }, files: [file] });
    if (p && typeof p.then === "function") {
      p.then(readResults).catch((e) =>
        resolve(`${file}: inject rejected — ${String((e && e.message) || e).slice(0, 120)}`)
      );
    } else {
      chrome.scripting.executeScript({ target: { tabId }, files: [file] }, (results) => {
        if (chrome.runtime.lastError) resolve(`${file}: ${chrome.runtime.lastError.message}`);
        else readResults(results);
      });
    }
  });
}

// The runner, injected as a func (Firefox-proven to execute and reach storage).
// Mirrors content/runner.js logic; idempotent per request id.
const BG_RUNNER_FUNC = (selOnly, libErrs) => {
  try {
    chrome.storage.local.get("wemdReq", (s) => {
      const req = s && s.wemdReq;
      if (!req || !req.id) return;
      if (window.__wemdLastReqId === req.id) return; // already handled
      window.__wemdLastReqId = req.id;
      try { chrome.storage.local.set({ wemdProbe: { id: req.id, ts: Date.now() } }); } catch (e) {}
      let res;
      if (libErrs && libErrs.length) {
        res = { ok: false, error: "lib inject errors — " + libErrs.join(" | ") };
      } else if (typeof window.__wemdExtract !== "function") {
        res = { ok: false, error: "runner: extractor missing (libs ran but export not visible)" };
      } else {
        try { res = window.__wemdExtract({ selectionOnly: !!selOnly }); }
        catch (e) { res = { ok: false, error: String((e && e.message) || e).slice(0, 200) }; }
      }
      try { chrome.storage.local.set({ wemdRes: { id: req.id, ts: Date.now(), res } }); } catch (e) {}
      try {
        chrome.runtime.sendMessage({ type: "wemd-result", id: req.id, res }, () => {
          void chrome.runtime.lastError;
        });
      } catch (e) { /* secondary only */ }
    });
  } catch (e) { /* master timeout diagnostics will report */ }
};

function injectAndExtract(tabId, selectionOnly) {
  return new Promise((resolve) => {
    const reqId = "bg-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
    let settled = false;
    let poll = null;
    function finish(res, err) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (poll) clearInterval(poll);
      delete BG_PENDING[reqId];
      resolve(err ? { ok: false, error: err } : res || { ok: false, error: "empty result" });
    }
    const timer = setTimeout(() => {
      chrome.storage.local.get(["wemdRes", "wemdProbe"], (s) => {
        const r = s && s.wemdRes;
        const p = s && s.wemdProbe;
        if (r && r.id === reqId && r.res) {
          finish(r.res, r.res.ok ? null : r.res.error || "extract failed");
          return;
        }
        if (p && p.id === reqId) {
          finish(null, "runner started but did not finish (script hang?)");
          return;
        }
        // D3 fix (2026-12-13): "runner never ran" used to be reported even when the
        // page itself never loaded (offline / unreachable host, e.g. chatgpt.com on a
        // blocked network). Probe the tab so the popup can say which one happened.
        chrome.tabs.get(tabId, (tab) => {
          if (chrome.runtime.lastError || !tab) {
            finish(null, "page not reachable (tab closed or crashed)");
            return;
          }
          if (tab.status && tab.status !== "complete") {
            finish(null, "page not fully loaded (status: " + tab.status + ")");
            return;
          }
          if (!/^https?:/i.test(tab.url || "")) {
            finish(null, "page is not a normal web page (browser-internal)");
            return;
          }
          if (tab.frozen) {
            finish(null, "page is frozen by the browser (background tab discarded)");
            return;
          }
          finish(null, "runner never ran (injection had no effect)");
        });
      });
    }, 10000);
    poll = setInterval(() => {
      chrome.storage.local.get("wemdRes", (s) => {
        const r = s && s.wemdRes;
        if (r && r.id === reqId && r.res) {
          finish(r.res, r.res.ok ? null : r.res.error || "extract failed");
        }
      });
    }, 250);
    BG_PENDING[reqId] = (res) => finish(res, null);
    // v5 pipeline: write request -> per-file lib injection (each checked) -> func runner.
    chrome.storage.local.set(
      { wemdReq: { id: reqId, selectionOnly: !!selectionOnly, tabId } },
      async () => {
        const libErrs = [];
        for (const file of RUNNER_LIBS) {
          const err = await injectOneFileBg(tabId, file);
          if (err) libErrs.push(err);
          if (settled) return;
        }
        const p = chrome.scripting.executeScript(
          { target: { tabId }, func: BG_RUNNER_FUNC, args: [!!selectionOnly, libErrs] },
          (results) => {
            const r = results && results[0];
            if (chrome.runtime.lastError) console.warn("[WeMD bg] runner injection failed:", chrome.runtime.lastError.message);
            else if (r && r.error != null) console.warn("[WeMD bg] runner threw:", String(r.error).slice(0, 140));
          }
        );
        if (p && typeof p.then === "function") {
          p.catch((e) => console.warn("[WeMD bg] runner injection rejected:", String((e && e.message) || e).slice(0, 140)));
        }
      }
    );
  });
}

function downloadMarkdown(res) {
  const safe = (res.title || "page").replace(/[\\/:*?"<>|\r\n]+/g, "_").slice(0, 80);
  const onFail = (e) => {
    const msg = String((e && e.message) || e || "unknown error").slice(0, 160);
    console.warn("[WeMD bg] download rejected:", msg);
    flashBadge("!", "download failed — " + msg);
  };
  const start = (url) => {
    try {
      const p = chrome.downloads.download({ url: url, filename: safe + ".md", saveAs: false });
      if (p && typeof p.then === "function") p.catch(onFail);
    } catch (e) { onFail(e); }
  };
  // R8 (2026-12-10): Firefox rejects chrome.downloads.download({url:"data:…"})
  // — "Access denied for URL data:text/markdown…" — while Chromium accepts it.
  // Chromium's MV3 service worker has no URL.createObjectURL (and no
  // FileReader), so the object URL is used only on engines that provide it.
  if (typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
    const url = URL.createObjectURL(new Blob([res.md], { type: "text/markdown;charset=utf-8" }));
    setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) {} }, 120000);
    start(url);
  } else {
    start("data:text/markdown;charset=utf-8," + encodeURIComponent(res.md));
  }
}

function flashBadge(text, tooltip) {
  chrome.action.setBadgeText({ text: String(text).slice(0, 4) });
  chrome.action.setTitle({ title: "WeMD — " + tooltip });
  setTimeout(() => chrome.action.setBadgeText({ text: "" }), 3000);
}
