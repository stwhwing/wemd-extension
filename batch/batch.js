// WeMD batch conversion — runs in a dedicated extension TAB (batch/batch.html).
// Why a tab and not the popup (Firefox real-device evidence, 2026-10-26 #7):
// a permissions.request() from the popup dies when the doorhanger takes focus
// and the popup closes — the one-time grant never resolves. A regular tab
// survives focus loss, so the grant, the orchestration and the progress UI all
// live here. Extraction itself is delegated to the background service
// (message "wemd-bg-extract" -> injectAndExtract), keeping the Firefox-proven
// v5/v6 injection channel single-sourced in background.js.
(function () {
  "use strict";

  var ALL_URLS = "<all_urls>";

  // Minimal bilingual UI (follows the popup's stored language preference).
  var STR = {
    en: {
      h: "WeMD Batch Convert",
      sub: "Converts every open http(s) tab in this window into one merged Markdown file. Everything runs locally.",
      needPro: "Batch conversion is a Pro feature. Activate Pro in the WeMD popup first, then reopen this page.",
      grantBtn: "Allow access to all tabs & start",
      startBtn: "Start batch conversion",
      withimg: "Bundle images into an export folder (md + images/)",
      imgDl: function (d, n) { return "Downloading images " + d + "/" + n + "…"; },
      folderDone: function (n, folder) { return "✅ Exported " + n + " tabs + images into Downloads/" + folder + "/"; },
      denied: "Access was not granted. Click the button again to retry.",
      scanning: "Scanning tabs…",
      converting: function (d, n, ti) { return "Converting " + d + "/" + n + " — " + ti; },
      ok: "✓ converted",
      bad: "✕ skipped",
      none: "No convertible tabs found.",
      downloading: "Merging & exporting…",
      done: function (n, tok) { return "✅ Exported " + n + " tabs (~" + tok + " tok) — check your downloads."; },
      exportFail: function (e) { return "❌ Export failed — " + String(e || "unknown error").slice(0, 120); },
      imgFail: function (n) { return " (" + n + " image(s) failed)"; },
      srcFail: function (u, e) { return String(u).slice(0, 60) + " — " + String(e || "").slice(0, 80); },
    },
    zh: {
      h: "WeMD 批量转换",
      sub: "把当前窗口所有打开的 http(s) 标签页合并转换为一个 Markdown 文件。全程本地处理，零外发。",
      needPro: "批量转换是 Pro 功能。请先在 WeMD 弹窗中激活 Pro，再重新打开本页。",
      grantBtn: "允许访问所有标签页并开始",
      startBtn: "开始批量转换",
      withimg: "把图片一并打包进导出文件夹（md + images/）",
      imgDl: function (d, n) { return "正在下载图片 " + d + "/" + n + "…"; },
      folderDone: function (n, folder) { return "✅ 已导出 " + n + " 个标签页及图片到 Downloads/" + folder + "/"; },
      denied: "未获得授权。请再次点击按钮重试。",
      scanning: "正在扫描标签页…",
      converting: function (d, n, ti) { return "转换中 " + d + "/" + n + " — " + ti; },
      ok: "✓ 已转换",
      bad: "✕ 已跳过",
      none: "没有可转换的标签页。",
      downloading: "合并导出中…",
      done: function (n, tok) { return "✅ 已合并导出 " + n + " 个标签页（约 " + tok + " tok），请查看下载。"; },
      exportFail: function (e) { return "❌ 导出失败 — " + String(e || "未知错误").slice(0, 120); },
      imgFail: function (n) { return "（" + n + " 张图片失败）"; },
      srcFail: function (u, e) { return String(u).slice(0, 60) + " — " + String(e || "").slice(0, 80); },
    },
  };
  var S = STR.en;

  function $(id) { return document.getElementById(id); }
  function show(id) { $(id).classList.remove("hidden"); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  // R8 (2026-12-10): Firefox rejects chrome.downloads.download({url:"data:…"})
  // with "Access denied for URL data:text/markdown…" — Chromium accepts it.
  // blob: URLs work on both engines, so every markdown export goes through
  // this helper. The object URL is revoked only after the download has been
  // handed to the browser, so the fetch cannot lose its source.
  function wemdMdUrl(md) {
    var url = URL.createObjectURL(new Blob([md], { type: "text/markdown;charset=utf-8" }));
    setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 120000);
    return url;
  }

  function bgExtract(tabId) {
    return new Promise(function (resolve) {
      try {
        chrome.runtime.sendMessage({ type: "wemd-bg-extract", tabId: tabId, selectionOnly: false }, function (res) {
          if (chrome.runtime.lastError) {
            resolve({ ok: false, error: chrome.runtime.lastError.message });
            return;
          }
          resolve(res || { ok: false, error: "empty response" });
        });
      } catch (e) {
        resolve({ ok: false, error: String((e && e.message) || e) });
      }
    });
  }

  async function runBatch() {
    var line = $("p-line");
    line.textContent = S.scanning;
    // Per-article front-matter template (Pro, v0.4.7) — read once, empty = off.
    var fmTpl = "";
    try {
      var fmStore = await chrome.storage.local.get("wemd.fm.v1");
      fmTpl = (fmStore && fmStore["wemd.fm.v1"]) || "";
    } catch (e) {}
    var tabs = await chrome.tabs.query({ currentWindow: true });
    var targets = tabs.filter(function (t) {
      return t.id && t.id > 0 && /^https?:/i.test(t.url || "");
    });
    if (!targets.length) {
      line.textContent = S.none;
      return;
    }
    var rows = $("p-rows");
    var parts = [];
    var done = 0;
    // D1 fix (2026-12-11, real-device evidence): Chromium freezes background
    // tabs. chrome.scripting.executeScript into a frozen tab raises no error but
    // the injected code never executes, so extraction died on the 10s runner
    // timeout ("runner never ran (injection had no effect)") — in the Edge run
    // 12 of 14 tabs were frozen and none of them converted. Activate the tab,
    // wait until it is unfrozen and loaded, then extract; restore the original
    // active tab when the loop is done. Firefox has no frozen/discarded flag,
    // so the guard short-circuits and behaviour there is unchanged.
    var origActive = 0;
    for (var oi = 0; oi < targets.length; oi++) {
      if (targets[oi].active) { origActive = targets[oi].id; break; }
    }
    async function wakeTab(t) {
      if (!t.frozen && !t.discarded && t.status === "complete") return;
      try { await chrome.tabs.update(t.id, { active: true }); } catch (e) { return; }
      for (var w = 0; w < 40; w++) {
        await sleep(250);
        var cur;
        try { cur = await chrome.tabs.get(t.id); } catch (e) { return; }
        if (!cur.frozen && !cur.discarded && cur.status === "complete") return;
      }
    }
    for (var i = 0; i < targets.length; i++) {
      var tab = targets[i];
      var row = document.createElement("div");
      row.className = "row";
      var tt = document.createElement("span");
      tt.className = "t";
      tt.textContent = (tab.title || tab.url || "Untitled").slice(0, 70);
      var st = document.createElement("span");
      st.className = "s";
      row.appendChild(tt);
      row.appendChild(st);
      rows.appendChild(row);
      line.textContent = S.converting(done + 1, targets.length, (tab.title || "").slice(0, 40));

      await wakeTab(tab);
      var res = await bgExtract(tab.id);
      done++;
      if (res && res.ok && res.md) {
        st.textContent = S.ok;
        var body = "# " + (res.title || tab.title || "Untitled") + "\n\nSource: " + (res.url || tab.url || "") + "\n\n" + res.md;
        var fm = wemdRenderFrontMatter(fmTpl, {
          title: res.title || tab.title || "",
          url: res.url || tab.url || "",
          site: String(res.url || tab.url || "").replace(/^https?:\/\/([^\/?#]+).*$/i, "$1"),
          author: (res.meta && res.meta.author) || "",
          account: (res.meta && res.meta.account) || "",
          date: (res.meta && res.meta.time) || new Date().toISOString().slice(0, 10),
        });
        parts.push(fm + body);
      } else {
        st.textContent = S.bad;
        st.className = "s bad";
        var why = document.createElement("div");
        why.className = "row";
        why.style.color = "#c0392b";
        why.textContent = S.srcFail(tab.url, res && res.error);
        rows.appendChild(why);
      }
    }
    if (origActive) { try { await chrome.tabs.update(origActive, { active: true }); } catch (e) {} }
    if (!parts.length) {
      line.textContent = S.none;
      return;
    }
    var merged = parts.join("\n\n---\n\n");
    var withImg = false;
    try { withImg = !!$("withimg").checked; } catch (e) {}
    if (withImg) {
      // Folder export (v0.4.7 Pro): md + images/ land inside Downloads/<folder>/
      // silently (saveAs:false) so the rewritten relative image links resolve
      // as-is. chrome.downloads fetches the images itself — no CORS involved.
      line.textContent = S.downloading;
      var plan = wemdPlanImageExports(merged);
      var folder = "wemd-export-" + new Date().toISOString().slice(0, 10);
      var imgFail = 0;
      for (var im = 0; im < plan.images.length; im++) {
        line.textContent = S.imgDl(im + 1, plan.images.length);
        try {
          await chrome.downloads.download({
            url: plan.images[im].url,
            filename: folder + "/" + plan.images[im].filename,
            saveAs: false,
            conflictAction: "uniquify",
          });
        } catch (e) { imgFail++; /* one failed image must not kill the export */ }
      }
      try {
        await chrome.downloads.download({
          url: wemdMdUrl(plan.md),
          filename: folder + "/wemd-batch.md",
          saveAs: false,
          conflictAction: "uniquify",
        });
      } catch (e) {
        line.textContent = S.exportFail(e && e.message ? e.message : e) + (imgFail ? S.imgFail(imgFail) : "");
        return;
      }
      line.textContent = S.folderDone(targets.length, folder) + (imgFail ? S.imgFail(imgFail) : "");
      $("preview").textContent = plan.md.slice(0, 4000) + (plan.md.length > 4000 ? "\n\n…" : "");
      show("result");
      return;
    }
    line.textContent = S.downloading;
    var stamp = new Date().toISOString().slice(0, 10);
    try {
      // D7 (2026-12-13, full-048 retest): this used to pass saveAs: true.
      // chrome.downloads.download() resolves as soon as the download is QUEUED,
      // so with saveAs: true the line below printed "✅ Exported N tabs — check
      // your downloads" while the file was still sitting in a Save-As dialog
      // nobody had answered. Measured on Chrome 158 + Edge 147: the UI reported
      // success, D:\Download contained no wemd-batch-*.md at all (only an
      // orphan 14,895 B .tmp from the aborted stream). The image-folder branch
      // above already uses saveAs: false, and so does the popup's single-page
      // download, so silent-download is also the consistent behaviour.
      await chrome.downloads.download({
        url: wemdMdUrl(merged),
        filename: "wemd-batch-" + stamp + ".md",
        saveAs: false,
      });
    } catch (e) {
      line.textContent = S.exportFail(e && e.message ? e.message : e);
      return;
    }
    line.textContent = S.done(parts.length, Math.round(merged.length / 4).toLocaleString());
    $("preview").textContent = merged.slice(0, 4000) + (merged.length > 4000 ? "\n\n…" : "");
    show("result");
  }

  async function init() {
    try {
      var s = await chrome.storage.local.get("lang");
      if (s && s.lang && STR[s.lang]) S = STR[s.lang];
    } catch (e) { /* default EN */ }
    $("h").textContent = S.h;
    $("sub").textContent = S.sub;

    var pro = null;
    try { pro = await getProEntitlement(); } catch (e) { pro = null; }
    if (!pro) {
      $("gate-msg").textContent = S.needPro;
      return;
    }

    // Export options are chosen BEFORE anything runs (v0.4.7): the checkbox
    // switches between the classic single-file save dialog and the silent
    // folder export (md + images/). Auto-run gives way to an explicit Start
    // so the option can never be missed.
    $("imglabel").textContent = S.withimg;
    $("imgrow").classList.remove("hidden");
    var begin = async function () {
      $("imgrow").classList.add("hidden");
      $("start").classList.add("hidden");
      $("grant").classList.add("hidden");
      $("gate-msg").textContent = "";
      show("progress");
      await runBatch();
      // D2 fix (2026-12-13, real-device evidence): the entry controls were hidden
      // unconditionally and never restored, so a second run on the same page was
      // impossible without reloading it. Restore the start control once the run
      // settles; the click handler bound in init() is still on the same node.
      $("imgrow").classList.remove("hidden");
      var again = $("start");
      again.textContent = S.startBtn;
      again.classList.remove("hidden");
    };
    var granted = false;
    try { granted = await chrome.permissions.contains({ origins: [ALL_URLS] }); } catch (e) {}
    if (granted) {
      var sb = $("start");
      sb.textContent = S.startBtn;
      sb.classList.remove("hidden");
      sb.addEventListener("click", begin);
      return;
    }
    // Not granted yet: the button click is the user gesture that powers
    // permissions.request — from a real tab this survives the doorhanger.
    var btn = $("grant");
    btn.textContent = S.grantBtn;
    btn.classList.remove("hidden");
    btn.addEventListener("click", async function () {
      var ok = false;
      try { ok = await chrome.permissions.request({ origins: [ALL_URLS] }); } catch (e) { ok = false; }
      if (!ok) {
        $("gate-msg").textContent = S.denied;
        return;
      }
      await begin();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
