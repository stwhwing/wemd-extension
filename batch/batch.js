// WeMD batch page (v0.5.0) — Context Pack (Pro) + Classic Batch (0.4.8 path).
// Runs in a dedicated extension tab. Extraction is delegated to the service
// worker's single Firefox-proven channel ("wemd-bg-extract"). No network calls.
(function () {
  "use strict";

  var ALL_URLS = "<all_urls>";
  var TOK_KEY = "wemd.tokmode.v1";
  var PREVIEW_LIMIT = 2000;
  var PACK_PREVIEW_LIMIT = 4000;

  var STR = {
    en: {
      h: "WeMD Context Pack & Batch",
      sub: "Everything runs locally in your browser. No page content leaves this device.",
      needPro: "Context Pack and batch conversion are Pro features. Activate Pro in the WeMD popup first, then reopen this page.",
      tabPack: "Context Pack",
      tabClassic: "Classic Batch",
      permTitle: "Allow access to your open tabs",
      permMsg: "WeMD needs access to the tabs in this window to list and convert them. Extraction, token counting, and pack generation all run locally in your browser — nothing is uploaded.",
      permBtn: "Allow access to tabs",
      packTitle: "Build a Context Pack from open tabs",
      packHint: "Pick 2–10 open tabs. WeMD extracts each page locally, removes duplicate URLs/content, and builds one Markdown pack with [S1]…[Sn] citations.",
      sourcesLabel: "Open tabs in this window",
      defaultNote10: "Only the first 10 tabs are selected by default (maximum 10).",
      noTabs: "No open http(s) tabs found in this window.",
      previewShow: "Preview",
      previewHide: "Hide preview",
      statusPending: "Not converted yet",
      statusExtracting: "Converting…",
      statusReady: "✓ converted",
      statusFailed: "✕ failed",
      statusSkippedUrl: "Skipped: duplicate URL",
      statusSkippedContent: "Skipped: duplicate content",
      tokPending: "—",
      tokFmt: function (n, label, exact) { return (exact ? "" : "≈ ") + Number(n).toLocaleString() + " tokens · " + label; },
      reasonMin: function (n) { return "Select at least 2 tabs — currently " + n + "."; },
      reasonMax: function (n) { return "Select at most 10 tabs — currently " + n + "."; },
      tokLabel: "Tokenizer",
      budgetLabel: "Token budget (warn only, never truncates)",
      taskLabel: "Task prompt (optional)",
      taskPlaceholder: "Leave blank for the default task prompt",
      budgetNone: "No limit",
      budgetOpt: function (v) { return v === "none" ? "No limit" : Number(v).toLocaleString() + " tokens"; },
      generateBtn: "Generate Context Pack",
      generatingMsg: function (d, n, title) { return "Extracting " + d + "/" + n + " — " + title; },
      copyBtn: "Copy Context Pack",
      downloadBtn: "Download .md",
      copyOk: "✅ Copied Context Pack to clipboard.",
      copyFail: function (e) { return "❌ Copy failed — " + e; },
      downloadOk: function (name) { return "✅ Download started: " + name; },
      downloadFail: function (e) { return "❌ Download failed — " + e; },
      permDenied: "Access was not granted. Click the button again to retry.",
      acceptedTooFew: "Need at least 2 successful unique sources to copy or download.",
      selectionChanged: "Selection changed. Generate again to refresh the pack.",
      packBuildFail: function (e) { return "❌ Could not build pack — " + e; },
      statsLine: function (n, label, src, exact) { return "Pack total: " + (exact ? "" : "≈ ") + Number(n).toLocaleString() + " tokens · " + label + " · " + src + " sources (includes front-matter and index)"; },
      budgetLineNone: function (n, label, exact) { return "Total: " + (exact ? "" : "≈ ") + Number(n).toLocaleString() + " tokens (" + label + ") · No limit"; },
      budgetLineRemain: function (n, label, exact, rem, limit) { return "Total: " + (exact ? "" : "≈ ") + Number(n).toLocaleString() + " tokens (" + label + ") · " + Number(rem).toLocaleString() + " of " + Number(limit).toLocaleString() + " tokens remaining"; },
      budgetLineOver: function (n, label, exact, over, limit) { return "Total: " + (exact ? "" : "≈ ") + Number(n).toLocaleString() + " tokens (" + label + ") · ⚠ over budget by " + Number(over).toLocaleString() + " / " + Number(limit).toLocaleString() + " tokens — content NOT truncated"; },
      previewLabel: function (max) { return "Context Pack preview (first " + Number(max).toLocaleString() + " characters)"; },
      noteSkippedUrl: function (t) { return "Skipped duplicate URL: " + t; },
      noteSkippedContent: function (t) { return "Skipped duplicate content: " + t; },
      noteFailed: function (t, e) { return "Failed: " + t + " — " + e; },
      // Classic Batch (0.4.8) strings
      classicTitle: "Classic Batch (0.4.8)",
      classicHint: "Converts every open http(s) tab in this window into one merged Markdown file. Everything runs locally.",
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
      classicNeedPro: "Batch conversion is a Pro feature.",
    },
    zh: {
      h: "WeMD Context Pack 与批量转换",
      sub: "所有处理都在你的浏览器本地完成，页面内容不会离开本设备。",
      needPro: "Context Pack 与批量转换均为 Pro 功能。请先在 WeMD 弹窗中激活 Pro，再重新打开本页。",
      tabPack: "Context Pack",
      tabClassic: "经典批量",
      permTitle: "允许访问当前打开的标签页",
      permMsg: "WeMD 需要访问当前窗口的标签页才能列出并转换它们。页面提取、token 计数与 Context Pack 生成都在本机浏览器内完成，不会上传任何内容。",
      permBtn: "允许访问标签页",
      packTitle: "用当前打开的标签页生成 Context Pack",
      packHint: "勾选 2–10 个标签页。WeMD 在本地逐页提取、去除重复 URL/正文，并生成一份带 [S1]…[Sn] 引用的 Markdown Context Pack。",
      sourcesLabel: "当前窗口打开的标签页",
      defaultNote10: "默认只勾选前 10 个标签页（上限 10 个）。",
      noTabs: "当前窗口没有可用的 http(s) 标签页。",
      previewShow: "预览",
      previewHide: "收起预览",
      statusPending: "尚未转换",
      statusExtracting: "转换中…",
      statusReady: "✓ 已转换",
      statusFailed: "✕ 失败",
      statusSkippedUrl: "已跳过：URL 重复",
      statusSkippedContent: "已跳过：正文重复",
      tokPending: "—",
      tokFmt: function (n, label, exact) { return (exact ? "" : "≈ ") + Number(n).toLocaleString() + " tokens · " + label; },
      reasonMin: function (n) { return "至少选择 2 个标签页 — 当前 " + n + " 个。"; },
      reasonMax: function (n) { return "最多选择 10 个标签页 — 当前 " + n + " 个。"; },
      tokLabel: "Token 计数口径",
      budgetLabel: "Token 预算（仅提示，不截断内容）",
      taskLabel: "任务提示（可选）",
      taskPlaceholder: "留空使用默认任务提示",
      budgetNone: "不限",
      budgetOpt: function (v) { return v === "none" ? "不限" : Number(v).toLocaleString() + " tokens"; },
      generateBtn: "生成 Context Pack",
      generatingMsg: function (d, n, title) { return "提取中 " + d + "/" + n + " — " + title; },
      copyBtn: "复制 Context Pack",
      downloadBtn: "下载 .md",
      copyOk: "✅ 已复制 Context Pack 到剪贴板。",
      copyFail: function (e) { return "❌ 复制失败 — " + e; },
      downloadOk: function (name) { return "✅ 已开始下载：" + name; },
      downloadFail: function (e) { return "❌ 下载失败 — " + e; },
      permDenied: "未获得授权。请再次点击重试。",
      acceptedTooFew: "至少需要 2 个成功且不重复的来源才能复制或下载。",
      selectionChanged: "选择已变更，请重新生成以更新 Context Pack。",
      packBuildFail: function (e) { return "❌ 无法生成 Context Pack — " + e; },
      statsLine: function (n, label, src, exact) { return "整包合计：" + (exact ? "" : "≈ ") + Number(n).toLocaleString() + " tokens · " + label + " · " + src + " 个来源（含 front-matter 与来源索引）"; },
      budgetLineNone: function (n, label, exact) { return "合计：" + (exact ? "" : "≈ ") + Number(n).toLocaleString() + " tokens（" + label + "）· 不限"; },
      budgetLineRemain: function (n, label, exact, rem, limit) { return "合计：" + (exact ? "" : "≈ ") + Number(n).toLocaleString() + " tokens（" + label + "）· 剩余 " + Number(rem).toLocaleString() + " / " + Number(limit).toLocaleString() + " tokens"; },
      budgetLineOver: function (n, label, exact, over, limit) { return "合计：" + (exact ? "" : "≈ ") + Number(n).toLocaleString() + " tokens（" + label + "）· ⚠ 超出预算 " + Number(over).toLocaleString() + " / " + Number(limit).toLocaleString() + " tokens — 未截断内容"; },
      previewLabel: function (max) { return "Context Pack 预览（前 " + Number(max).toLocaleString() + " 个字符）"; },
      noteSkippedUrl: function (t) { return "已跳过重复 URL：" + t; },
      noteSkippedContent: function (t) { return "已跳过重复正文：" + t; },
      noteFailed: function (t, e) { return "失败：" + t + " — " + e; },
      classicTitle: "经典批量（0.4.8）",
      classicHint: "把当前窗口所有打开的 http(s) 标签页合并转换为一个 Markdown 文件。全程本地处理，零外发。",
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
      classicNeedPro: "批量转换是 Pro 功能。",
    },
  };

  var S = STR.en;
  var state = {
    lang: "en",
    pro: false,
    hasPermission: false,
    permDenied: false,
    mode: "pack",
    tabs: [],
    prepared: null,
    pack: null,
    notes: [],
    status: null,
    running: false,
    classicRunning: false,
    selectedSignature: "",
    initialDefaultNote: false,
    previewMax: PREVIEW_LIMIT,
  };

  function $(id) { return document.getElementById(id); }
  function show(id) { $(id).classList.remove("hidden"); }
  function hide(id) { $(id).classList.add("hidden"); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function getTok() { return window.WEMDTokenizer; }
  function getCP() { return window.WEMDContextPack; }
  function tokenizerMode() { return $("tok-mode") ? $("tok-mode").value || "o200k_base" : "o200k_base"; }
  function tokLabel(det) {
    if (!det) return "";
    return state.lang === "zh" ? (det.zhLabel || det.label || "") : (det.label || "");
  }

  // --- exports/downloads (Firefox blob URL path, preserved from 0.4.8) --------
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

  async function hasAllUrls() {
    try { return await chrome.permissions.contains({ origins: [ALL_URLS] }); } catch (e) { return false; }
  }
  async function requestAllUrls() {
    try { return await chrome.permissions.request({ origins: [ALL_URLS] }); } catch (e) { return false; }
  }

  function findRow(tabId) {
    for (var i = 0; i < state.tabs.length; i++) if (state.tabs[i].id === tabId) return state.tabs[i];
    return null;
  }

  function selectionCount() {
    var n = 0;
    for (var i = 0; i < state.tabs.length; i++) if (state.tabs[i].checked) n++;
    return n;
  }

  function selectedSignature() {
    return state.tabs.filter(function (r) { return r.checked; }).map(function (r) { return r.id + "|" + r.url; }).join("\n");
  }

  // --- language / static text -------------------------------------------------
  function setText(id, value) { var el = $(id); if (el) el.textContent = value == null ? "" : String(value); }
  function setOptionTexts() {
    var tok = $("tok-mode");
    if (tok) {
      for (var i = 0; i < tok.options.length; i++) {
        var v = tok.options[i].value;
        tok.options[i].textContent = getTok().label(v, state.lang);
      }
    }
    var b = $("budget");
    if (b) {
      for (var j = 0; j < b.options.length; j++) {
        b.options[j].textContent = S.budgetOpt(b.options[j].value);
      }
    }
  }

  function applyStaticTexts() {
    document.documentElement.lang = state.lang === "zh" ? "zh-CN" : "en";
    document.title = state.lang === "zh" ? "WeMD Context Pack 与批量转换" : "WeMD Context Pack & Batch";
    setText("h", S.h);
    setText("sub", S.sub);
    setText("tab-pack", S.tabPack);
    setText("tab-classic", S.tabClassic);
    setText("perm-title", S.permTitle);
    setText("perm-msg", S.permMsg);
    setText("perm-grant", S.permBtn);
    if (state.permDenied) setText("perm-reason", S.permDenied);
    setText("pack-title", S.packTitle);
    setText("pack-hint", S.packHint);
    setText("sources-label", S.sourcesLabel);
    setText("pack-empty", state.tabs.length ? "" : S.noTabs);
    setText("tok-label", S.tokLabel);
    setText("budget-label", S.budgetLabel);
    setText("task-label", S.taskLabel);
    $("task-input").setAttribute("placeholder", S.taskPlaceholder);
    setText("pack-generate", S.generateBtn);
    setText("pack-copy", S.copyBtn);
    setText("pack-download", S.downloadBtn);
    setText("pack-preview-label", S.previewLabel(PACK_PREVIEW_LIMIT));
    setText("classic-title", S.classicTitle);
    setText("classic-hint", S.classicHint);
    setText("imglabel", S.withimg);
    setOptionTexts();
    if (!state.pro) setText("gate-msg", S.needPro);
    refreshClassicGateLabels();
    refreshDynamicUI();
  }

  // --- source rows ------------------------------------------------------------
  function renderSourceList() {
    var list = $("pack-sources");
    list.innerHTML = "";
    for (var i = 0; i < state.tabs.length; i++) {
      var row = state.tabs[i];
      var li = document.createElement("li");
      li.className = "src-row";
      li.setAttribute("data-tab-id", String(row.id));

      var head = document.createElement("div");
      head.className = "src-head";

      var label = document.createElement("label");
      label.className = "src-check";
      var cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = !!row.checked;
      cb.setAttribute("data-tab-id", String(row.id));
      cb.setAttribute("aria-label", row.title || row.url || "tab");
      cb.disabled = state.running;
      cb.addEventListener("change", function (ev) {
        var id = Number(ev.target.getAttribute("data-tab-id"));
        var r = findRow(id);
        if (!r) return;
        r.checked = !!ev.target.checked;
        onSelectionChanged();
      });
      row.cb = cb;
      var txtWrap = document.createElement("span");
      var title = document.createElement("span");
      title.className = "src-title";
      title.textContent = row.title || row.url || "Untitled";
      var url = document.createElement("span");
      url.className = "src-url";
      url.textContent = row.url || "";
      txtWrap.appendChild(title);
      txtWrap.appendChild(url);
      label.appendChild(cb);
      label.appendChild(txtWrap);

      var st = document.createElement("span");
      st.className = "src-state";
      var tk = document.createElement("span");
      tk.className = "src-tokens";

      var pbtn = document.createElement("button");
      pbtn.type = "button";
      pbtn.className = "small preview-toggle";
      pbtn.disabled = !row.preview;
      pbtn.addEventListener("click", function () {
        var id2 = Number(this.getAttribute("data-tab-id"));
        var r2 = findRow(id2);
        if (!r2 || !r2.preview) return;
        r2.previewOpen = !r2.previewOpen;
        renderRow(r2);
      });
      pbtn.setAttribute("data-tab-id", String(row.id));
      pbtn.setAttribute("aria-expanded", "false");

      head.appendChild(label);
      head.appendChild(st);
      head.appendChild(tk);
      head.appendChild(pbtn);

      var errEl = document.createElement("div");
      errEl.className = "src-error hidden";
      var pre = document.createElement("pre");
      pre.className = "src-preview hidden";
      pre.setAttribute("tabindex", "0");

      li.appendChild(head);
      li.appendChild(errEl);
      li.appendChild(pre);
      list.appendChild(li);

      row.el = li;
      row.elState = st;
      row.elTokens = tk;
      row.elPreviewBtn = pbtn;
      row.elError = errEl;
      row.elPreview = pre;
      renderRow(row);
    }
  }

  function statusText(row) {
    switch (row.status) {
      case "extracting": return S.statusExtracting;
      case "ready": return S.statusReady;
      case "failed": return S.statusFailed;
      case "skipped_url": return S.statusSkippedUrl;
      case "skipped_content": return S.statusSkippedContent;
      default: return S.statusPending;
    }
  }

  function renderRow(row) {
    if (!row.el) return;
    row.elState.textContent = statusText(row);
    row.elState.className = "src-state" +
      (row.status === "ready" ? " ok" : (row.status === "failed" ? " bad" : (row.status.indexOf("skipped") === 0 ? " skip" : "")));
    if (row.status === "ready" && row.tokens != null) {
      var d = getTok().describe(tokenizerMode());
      row.elTokens.textContent = S.tokFmt(row.tokens, tokLabel(d), !!d.exact);
    } else {
      row.elTokens.textContent = S.tokPending;
    }
    if (row.status === "failed" && row.error) {
      row.elError.textContent = row.error;
      row.elError.classList.remove("hidden");
    } else {
      row.elError.textContent = "";
      row.elError.classList.add("hidden");
    }
    row.elPreviewBtn.disabled = !row.preview;
    row.elPreviewBtn.textContent = row.previewOpen ? S.previewHide : S.previewShow;
    row.elPreviewBtn.setAttribute("aria-expanded", row.previewOpen ? "true" : "false");
    if (row.preview) {
      row.elPreview.textContent = row.preview;
      row.elPreview.classList.toggle("hidden", !row.previewOpen);
    } else {
      row.elPreview.textContent = "";
      row.elPreview.classList.add("hidden");
    }
    if (row.cb) row.cb.disabled = state.running;
  }

  // --- selection + dynamic UI -------------------------------------------------
  function invalidatePack() {
    state.prepared = null;
    state.pack = null;
    state.notes = [];
    for (var i = 0; i < state.tabs.length; i++) {
      var r = state.tabs[i];
      r.status = "pending";
      r.error = "";
      r.md = null;
      r.preview = "";
      r.previewOpen = false;
      r.tokens = null;
      r.skippedReason = "";
    }
    hide("pack-preview-wrap");
    hide("pack-stats");
    setText("budget-status", "");
    $("budget-status").className = "status";
  }

  function onSelectionChanged() {
    if (state.running) return;
    var sig = selectedSignature();
    if (state.prepared || state.pack || sig !== state.selectedSignature) {
      invalidatePack();
      state.status = sig !== state.selectedSignature ? { key: "selectionChanged" } : null;
      state.selectedSignature = sig;
    }
    refreshDynamicUI();
  }

  function renderStatus() {
    var el = $("pack-status");
    if (!el) return;
    var st = state.status;
    if (!st) { el.textContent = ""; return; }
    if (typeof st.text === "string") { el.textContent = st.text; return; }
    if (st.key === "generating") el.textContent = S.generatingMsg(st.params[0], st.params[1], st.params[2]);
    else if (st.key === "copyFail") el.textContent = S.copyFail(st.params[0]);
    else if (st.key === "downloadOk") el.textContent = S.downloadOk(st.params[0]);
    else if (st.key === "downloadFail") el.textContent = S.downloadFail(st.params[0]);
    else if (st.key === "packBuildFail") el.textContent = S.packBuildFail(st.params[0]);
    else if (st.key && S[st.key] != null) {
      el.textContent = typeof S[st.key] === "function" ? S[st.key].apply(null, st.params || []) : S[st.key];
    } else el.textContent = "";
  }

  function renderNotes() {
    var el = $("pack-notes");
    if (!el) return;
    var lines = [];
    for (var i = 0; i < state.notes.length; i++) {
      var n = state.notes[i];
      if (n.kind === "url") lines.push(S.noteSkippedUrl(n.title));
      else if (n.kind === "failed") lines.push(S.noteFailed(n.title, n.detail || ""));
    }
    if (state.pack && state.pack.skipped) {
      for (var j = 0; j < state.pack.skipped.length; j++) {
        var sk = state.pack.skipped[j];
        if (sk.reason === "duplicate_url") lines.push(S.noteSkippedUrl(sk.title));
        else if (sk.reason === "duplicate_content") lines.push(S.noteSkippedContent(sk.title));
      }
    }
    if (state.pack && state.pack.ok && state.pack.sourceCount < 2) lines.push(S.acceptedTooFew);
    el.textContent = lines.join("\n");
  }

  function renderPackResult() {
    var pack = state.pack;
    if (!pack || !pack.ok) {
      hide("pack-stats");
      hide("pack-preview-wrap");
      setText("budget-status", "");
      $("budget-status").className = "status";
      return;
    }
    var label = tokLabel(pack.tokenizer);
    var exact = !!pack.exact;
    var stats = S.statsLine(pack.tokenCount, label, pack.sourceCount, exact);
    setText("pack-stats", stats);
    show("pack-stats");

    var budget = $("budget").value;
    var b = getCP().computeBudget(pack.tokenCount, budget);
    var line;
    if (b.limit == null) line = S.budgetLineNone(pack.tokenCount, label, exact);
    else if (b.over) line = S.budgetLineOver(pack.tokenCount, label, exact, b.overBy, b.limit);
    else line = S.budgetLineRemain(pack.tokenCount, label, exact, b.remaining, b.limit);
    setText("budget-status", line);
    $("budget-status").className = "status" + (b.over ? " over" : "");

    setText("pack-preview-label", S.previewLabel(PACK_PREVIEW_LIMIT));
    setText("pack-preview", getCP().truncatePreview(pack.markdown, PACK_PREVIEW_LIMIT));
    show("pack-preview-wrap");
  }

  function updateSelectionReason() {
    var el = $("selection-reason");
    if (!el) return;
    var val = getCP().validateSelection(selectionCount());
    if (val.reason === "min") el.textContent = S.reasonMin(val.count);
    else if (val.reason === "max") el.textContent = S.reasonMax(val.count);
    else el.textContent = "";
  }

  function updatePackButtons() {
    var val = getCP().validateSelection(selectionCount());
    var can = state.pack && state.pack.ok && state.pack.sourceCount >= 2 && val.valid && !state.running;
    $("pack-copy").disabled = !can;
    $("pack-download").disabled = !can;
    $("pack-generate").disabled = !val.valid || state.running;
  }

  function refreshPermissionGate() {
    var gate = $("perm-gate"), body = $("pack-body");
    if (!gate || !body) return;
    gate.classList.toggle("hidden", !!state.hasPermission);
    body.classList.toggle("hidden", !state.hasPermission);
    setText("perm-reason", state.permDenied ? S.permDenied : "");
  }

  function refreshDynamicUI() {
    if (!getTok || !getTok() || !getCP()) return;
    refreshPermissionGate();
    for (var i = 0; i < state.tabs.length; i++) renderRow(state.tabs[i]);
    if ($("pack-empty")) $("pack-empty").textContent = state.tabs.length ? "" : S.noTabs;
    $("sources-default-note").textContent = state.initialDefaultNote ? S.defaultNote10 : "";
    updateSelectionReason();
    renderStatus();
    renderNotes();
    renderPackResult();
    updatePackButtons();
  }

  // --- permission + wake tab --------------------------------------------------
  async function ensurePermission() {
    if (await hasAllUrls()) { state.hasPermission = true; return true; }
    var ok = await requestAllUrls();
    if (ok) { state.hasPermission = true; state.permDenied = false; }
    return ok;
  }

  async function grantFromPack() {
    state.permDenied = false;
    refreshDynamicUI();
    var ok = await requestAllUrls();
    if (!ok) {
      state.permDenied = true;
      refreshDynamicUI();
      return;
    }
    state.hasPermission = true;
    state.permDenied = false;
    await loadTabs();
    renderSourceList();
    state.selectedSignature = selectedSignature();
    state.status = null;
    refreshDynamicUI();
    await refreshClassicGate();
  }

  async function wakeTab(row) {
    if (!row.frozen && !row.discarded && row.tabStatus === "complete") return;
    try { await chrome.tabs.update(row.id, { active: true }); } catch (e) { return; }
    for (var w = 0; w < 40; w++) {
      await sleep(250);
      var cur;
      try { cur = await chrome.tabs.get(row.id); } catch (e) { return; }
      row.frozen = !!cur.frozen;
      row.discarded = !!cur.discarded;
      row.tabStatus = cur.status;
      if (!cur.frozen && !cur.discarded && cur.status === "complete") return;
    }
  }

  // --- Context Pack generation ------------------------------------------------
  function rebuildPackFromPrepared() {
    if (!state.prepared) { state.pack = null; return; }
    try {
      state.pack = getCP().buildContextPack({
        sources: state.prepared,
        task: $("task-input").value,
        tokenizer: tokenizerMode(),
        now: new Date(),
      });
      if (state.pack && state.pack.ok) {
        // Sync UI row tokens with the pack's authoritative source tokens.
        for (var i = 0; i < state.prepared.accepted.length; i++) {
          var a = state.prepared.accepted[i];
          var row = findRow(a.tabId);
          if (row && state.pack.sources[i]) row.tokens = state.pack.sources[i].tokens;
        }
      }
    } catch (e) {
      state.pack = null;
      state.status = { key: "packBuildFail", params: [String((e && e.message) || e)] };
    }
  }

  async function generatePack() {
    if (state.running) return;
    var selected = state.tabs.filter(function (r) { return r.checked; });
    var val = getCP().validateSelection(selected.length);
    if (!val.valid) { refreshDynamicUI(); return; }
    if (!(await ensurePermission())) {
      state.status = { key: "permDenied" };
      refreshDynamicUI();
      return;
    }
    state.running = true;
    state.prepared = null;
    state.pack = null;
    state.notes = [];
    state.status = null;
    state.selectedSignature = selectedSignature();
    for (var r = 0; r < state.tabs.length; r++) {
      var rr = state.tabs[r];
      rr.status = "pending"; rr.error = ""; rr.md = null; rr.preview = ""; rr.previewOpen = false;
      rr.tokens = null; rr.skippedReason = "";
    }
    $("task-input").disabled = false;
    refreshDynamicUI();

    var origActive = 0;
    for (var ai = 0; ai < state.tabs.length; ai++) if (state.tabs[ai].active) { origActive = state.tabs[ai].id; break; }
    var seenUrl = {};
    var rawSources = [];
    var done = 0;
    try {
      for (var i = 0; i < selected.length; i++) {
        var row = selected[i];
        var norm = getCP().normalizeUrl(row.url);
        if (norm && seenUrl[norm]) {
          row.status = "skipped_url";
          row.skippedReason = "duplicate_url";
          state.notes.push({ kind: "url", title: row.title || row.url });
          done++;
          refreshDynamicUI();
          continue;
        }
        if (norm) seenUrl[norm] = true;
        row.status = "extracting";
        row.error = "";
        row.tokens = null;
        state.status = { key: "generating", params: [done + 1, selected.length, (row.title || "").slice(0, 40)] };
        refreshDynamicUI();

        await wakeTab(row);
        var res = await bgExtract(row.id);
        done++;
        if (res && res.ok && res.md) {
          row.md = res.md;
          row.preview = getCP().truncatePreview(res.md, PREVIEW_LIMIT);
          row.tokens = getTok().countDetailed(getCP().normalizeContent(res.md), tokenizerMode()).tokens;
          row.status = "ready";
          rawSources.push({
            rowId: row.id,
            title: res.title || row.title || row.url || "Untitled",
            url: res.url || row.url || "",
            md: res.md,
            meta: res.meta || {},
            tabId: row.id,
          });
        } else {
          row.status = "failed";
          row.error = (res && res.error) || "extract failed";
          state.notes.push({ kind: "failed", title: row.title || row.url, detail: row.error });
        }
        refreshDynamicUI();
      }
    } finally {
      if (origActive) { try { await chrome.tabs.update(origActive, { active: true }); } catch (e) {} }
      state.running = false;
    }

    var prepared = getCP().prepareSources(rawSources);
    for (var sk = 0; sk < prepared.skipped.length; sk++) {
      var item = prepared.skipped[sk];
      if (item.reason === "duplicate_content" || item.reason === "duplicate_url") {
        var raw = rawSources[item.index];
        if (raw) {
          var sr = findRow(raw.rowId);
          if (sr) {
            sr.status = item.reason === "duplicate_content" ? "skipped_content" : "skipped_url";
            sr.skippedReason = item.reason;
            sr.tokens = null;
          }
        }
      }
    }
    state.prepared = prepared;
    state.status = null;
    rebuildPackFromPrepared();
    if (state.pack && state.pack.ok && state.pack.sourceCount < 2) {
      state.status = null; // acceptedTooFew is shown in notes; copy/download stay disabled
    }
    refreshDynamicUI();
  }

  // --- copy / download --------------------------------------------------------
  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "0";
    ta.style.left = "0";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  async function copyPack() {
    if (!state.pack || !state.pack.ok || state.pack.sourceCount < 2) return;
    var md = state.pack.markdown;
    var ok = false;
    try {
      await navigator.clipboard.writeText(md);
      ok = true;
    } catch (e) {
      ok = fallbackCopy(md);
    }
    if (ok) state.status = { key: "copyOk" };
    else state.status = { key: "copyFail", params: ["clipboard unavailable"] };
    refreshDynamicUI();
  }

  async function downloadPack() {
    if (!state.pack || !state.pack.ok || state.pack.sourceCount < 2) return;
    var pack = state.pack;
    var url = wemdMdUrl(pack.markdown);
    try {
      var p = chrome.downloads.download({
        url: url,
        filename: pack.filename,
        saveAs: false,
        conflictAction: "uniquify",
      });
      if (p && typeof p.then === "function") await p;
      state.status = { key: "downloadOk", params: [pack.filename] };
    } catch (e) {
      state.status = { key: "downloadFail", params: [String((e && e.message) || e).slice(0, 120)] };
    }
    refreshDynamicUI();
  }

  // --- Classic Batch (0.4.8 behavior preserved) --------------------------------
  function classicGateMsg(msg) { setText("classic-msg", msg || ""); }

  function refreshClassicGateLabels() {
    if (!state.pro) return;
    var start = $("start"), grant = $("grant");
    if (start && !state.classicRunning) start.textContent = S.startBtn;
    if (grant) grant.textContent = S.grantBtn;
  }

  async function refreshClassicGate() {
    if (!state.pro) return;
    var granted = await hasAllUrls();
    var start = $("start"), grant = $("grant");
    if (state.classicRunning) return;
    if (granted) {
      hide("grant");
      show("start");
      start.textContent = S.startBtn;
    } else {
      hide("start");
      show("grant");
      grant.textContent = S.grantBtn;
    }
  }

  async function runBatch() {
    var line = $("p-line");
    line.textContent = S.scanning;
    var fmTpl = "";
    try {
      var fmStore = await chrome.storage.local.get("wemd.fm.v1");
      fmTpl = (fmStore && fmStore["wemd.fm.v1"]) || "";
    } catch (e) {}
    var tabs = await chrome.tabs.query({ currentWindow: true });
    var targets = tabs.filter(function (t) {
      return t.id && t.id > 0 && /^https?:/i.test(t.url || "");
    });
    if (!targets.length) { line.textContent = S.none; return; }
    var rows = $("p-rows");
    rows.innerHTML = "";
    hide("result");
    var parts = [];
    var done = 0;
    var origActive = 0;
    for (var oi = 0; oi < targets.length; oi++) if (targets[oi].active) { origActive = targets[oi].id; break; }
    async function wakeClassicTab(t) {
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

      await wakeClassicTab(tab);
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
    if (!parts.length) { line.textContent = S.none; return; }
    var merged = parts.join("\n\n---\n\n");
    var withImg = false;
    try { withImg = !!$("withimg").checked; } catch (e) {}
    if (withImg) {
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
        } catch (e) { imgFail++; }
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
      var dp = chrome.downloads.download({
        url: wemdMdUrl(merged),
        filename: "wemd-batch-" + stamp + ".md",
        saveAs: false,
      });
      if (dp && typeof dp.then === "function") await dp;
    } catch (e) {
      line.textContent = S.exportFail(e && e.message ? e.message : e);
      return;
    }
    line.textContent = S.done(parts.length, Math.round(merged.length / 4).toLocaleString());
    $("preview").textContent = merged.slice(0, 4000) + (merged.length > 4000 ? "\n\n…" : "");
    show("result");
  }

  async function classicBegin() {
    if (state.classicRunning) return;
    state.classicRunning = true;
    hide("imgrow");
    hide("start");
    hide("grant");
    classicGateMsg("");
    $("err").textContent = "";
    show("progress");
    try {
      await runBatch();
    } catch (e) {
      $("err").textContent = S.exportFail(e && e.message ? e.message : e);
    } finally {
      state.classicRunning = false;
      show("imgrow");
      var st = $("start");
      st.textContent = S.startBtn;
      var granted = await hasAllUrls();
      if (granted) show("start"); else { hide("start"); show("grant"); }
      refreshClassicGateLabels();
    }
  }

  // --- mode switching ---------------------------------------------------------
  function setMode(mode) {
    if (state.running || state.classicRunning) return;
    state.mode = mode === "classic" ? "classic" : "pack";
    var isPack = state.mode === "pack";
    $("tab-pack").setAttribute("aria-selected", isPack ? "true" : "false");
    $("tab-classic").setAttribute("aria-selected", isPack ? "false" : "true");
    $("pack-panel").classList.toggle("hidden", !isPack);
    $("classic-panel").classList.toggle("hidden", isPack);
    if (!isPack) refreshClassicGate();
  }

  // --- init -------------------------------------------------------------------
  async function loadLanguage() {
    try {
      var s = await chrome.storage.local.get("lang");
      if (s && s.lang && STR[s.lang]) { state.lang = s.lang; S = STR[s.lang]; }
    } catch (e) { /* default EN */ }
  }

  async function loadTokenizerMode() {
    try {
      var s = await chrome.storage.local.get(TOK_KEY);
      var m = s && s[TOK_KEY];
      if (m && getTok().MODES[m]) $("tok-mode").value = m;
    } catch (e) {}
  }

  async function loadTabs() {
    var tabs = [];
    try { tabs = await chrome.tabs.query({ currentWindow: true }); } catch (e) { tabs = []; }
    var list = [];
    for (var i = 0; i < tabs.length; i++) {
      var t = tabs[i];
      if (!t || !t.id || t.id <= 0) continue;
      if (!/^https?:/i.test(t.url || "")) continue;
      list.push({
        id: t.id,
        index: typeof t.index === "number" ? t.index : i,
        title: t.title || t.url || "Untitled",
        url: t.url || "",
        active: !!t.active,
        frozen: !!t.frozen,
        discarded: !!t.discarded,
        status: t.status || "complete",
        tabStatus: t.status || "complete",
        checked: false,
        statusCode: "pending",
        error: "",
        md: null,
        preview: "",
        previewOpen: false,
        tokens: null,
        skippedReason: "",
      });
    }
    list.sort(function (a, b) { return a.index - b.index; });
    for (var j = 0; j < list.length; j++) {
      if (j < 10) list[j].checked = true;
    }
    state.tabs = list;
    for (var k = 0; k < list.length; k++) {
      list[k].tabStatus = list[k].tabStatus || "complete";
      list[k].status = "pending";
      list[k].statusCode = "pending";
    }
    state.initialDefaultNote = list.length > 10;
    state.selectedSignature = selectedSignature();
  }

  function bindEvents() {
    $("tab-pack").addEventListener("click", function () { setMode("pack"); });
    $("tab-classic").addEventListener("click", function () { setMode("classic"); });
    $("perm-grant").addEventListener("click", grantFromPack);
    $("pack-generate").addEventListener("click", generatePack);
    $("pack-copy").addEventListener("click", copyPack);
    $("pack-download").addEventListener("click", downloadPack);
    $("tok-mode").addEventListener("change", async function () {
      var m = $("tok-mode").value;
      try { var o = {}; o[TOK_KEY] = m; await chrome.storage.local.set(o); } catch (e) {}
      if (state.prepared) {
        rebuildPackFromPrepared();
        state.status = null;
      }
      refreshDynamicUI();
    });
    $("budget").addEventListener("change", function () { refreshDynamicUI(); });
    $("task-input").addEventListener("input", function () {
      if (state.prepared) {
        rebuildPackFromPrepared();
        state.status = null;
        refreshDynamicUI();
      }
    });
    $("start").addEventListener("click", classicBegin);
    $("grant").addEventListener("click", async function () {
      classicGateMsg("");
      var ok = await requestAllUrls();
      if (!ok) { classicGateMsg(S.denied); return; }
      await classicBegin();
    });
    try {
      chrome.storage.onChanged.addListener(function (changes, area) {
        if (area !== "local" || !changes) return;
        if (changes.lang && changes.lang.newValue && STR[changes.lang.newValue]) {
          state.lang = changes.lang.newValue;
          S = STR[state.lang];
          applyStaticTexts();
        }
        if (changes[TOK_KEY] && changes[TOK_KEY].newValue && $("tok-mode").value !== changes[TOK_KEY].newValue) {
          var m = changes[TOK_KEY].newValue;
          if (getTok().MODES[m]) {
            $("tok-mode").value = m;
            if (state.prepared) rebuildPackFromPrepared();
            refreshDynamicUI();
          }
        }
      });
    } catch (e) {}
  }

  async function init() {
    await loadLanguage();
    await loadTokenizerMode();
    bindEvents();
    applyStaticTexts();

    var pro = null;
    try { pro = await getProEntitlement(); } catch (e) { pro = null; }
    state.pro = !!pro;
    if (!pro) {
      setText("gate-msg", S.needPro);
      hide("app");
      return;
    }
    show("app");
    setText("gate-msg", "");
    state.hasPermission = await hasAllUrls();
    if (state.hasPermission) {
      await loadTabs();
      renderSourceList();
    } else {
      state.tabs = [];
      state.initialDefaultNote = false;
    }
    refreshDynamicUI();
    await refreshClassicGate();
    setMode("pack");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();