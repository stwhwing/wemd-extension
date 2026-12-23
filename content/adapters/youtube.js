// YouTube watch adapter (v0.5.0) — metadata + description + chapter timestamp
// formatting from the page's own inline player-response JSON. Purely local:
// never fetches captions or any network resource. If the JSON cannot be found,
// the adapter returns nothing and the generic Readability path still runs.
(function () {
  var R = window.__wemdSiteRules;
  if (!R) return;

  function norm(s) { return String(s || "").replace(/\s+/g, " ").trim(); }

  function fmtDuration(total) {
    var n = parseInt(total, 10);
    if (!isFinite(n) || n < 0) return "";
    var h = Math.floor(n / 3600);
    var m = Math.floor((n % 3600) / 60);
    var s = n % 60;
    function p2(v) { return (v < 10 ? "0" : "") + v; }
    return h > 0 ? (h + ":" + p2(m) + ":" + p2(s)) : (m + ":" + p2(s));
  }

  function fmtNumber(v) {
    var n = String(v == null ? "" : v).replace(/[^0-9]/g, "");
    if (!n) return "";
    return n.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  // Balanced-brace JSON object extraction (strings/escapes aware).
  function jsonAfter(scriptText, marker) {
    var at = scriptText.indexOf(marker);
    if (at < 0) return null;
    var start = scriptText.indexOf("{", at + marker.length);
    if (start < 0) return null;
    var depth = 0, inStr = false, esc = false;
    for (var i = start; i < scriptText.length; i++) {
      var c = scriptText.charAt(i);
      if (inStr) {
        if (esc) esc = false;
        else if (c === "\\") esc = true;
        else if (c === '"') inStr = false;
      } else if (c === '"') {
        inStr = true;
      } else if (c === "{") {
        depth++;
      } else if (c === "}") {
        depth--;
        if (depth === 0) {
          try { return JSON.parse(scriptText.slice(start, i + 1)); } catch (e) { return null; }
        }
      }
    }
    return null;
  }

  function findPlayerResponse(root) {
    var scripts = root.querySelectorAll("script");
    for (var i = 0; i < scripts.length; i++) {
      var txt = scripts[i].textContent || "";
      if (txt.indexOf("ytInitialPlayerResponse") < 0) continue;
      var obj = jsonAfter(txt, "ytInitialPlayerResponse");
      if (obj && obj.videoDetails && obj.videoDetails.title) return obj;
    }
    return null;
  }

  function domFallback(root) {
    function txt(sel) {
      var el = root.querySelector(sel);
      return el ? norm(el.textContent) : "";
    }
    var title = txt("h1.ytd-watch-metadata yt-formatted-string") ||
      txt("h1.title yt-formatted-string") ||
      ((root.querySelector('meta[name="title"]') || {}).getAttribute && root.querySelector('meta[name="title"]').getAttribute("content")) ||
      txt("title");
    var author = txt("#owner #channel-name a") ||
      txt("ytd-channel-name a") ||
      txt("#upload-info #channel-name a");
    var desc = txt("#description-inline-expander") ||
      txt("#description ytd-text-inline-expander") ||
      ((root.querySelector('meta[name="description"]') || {}).getAttribute && root.querySelector('meta[name="description"]').getAttribute("content")) ||
      "";
    return { title: norm(title), author: norm(author), desc: desc };
  }

  // Preserve every description character; render chapter timestamp lines as
  // Markdown list items so the timeline is readable without duplicating it.
  function formatDescription(desc) {
    var text = String(desc || "").replace(/\r\n?/g, "\n");
    var lines = text.split("\n");
    var out = [];
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].replace(/[ \t]+$/g, "");
      var m = line.match(/^(\d{1,2}:\d{2}(?::\d{2})?)\s+(.+)$/);
      if (m) out.push("- `" + m[1] + "` " + m[2]);
      else out.push(line);
    }
    return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  }

  R.register({
    name: "youtube",
    basis: "YouTube watch page (metadata + description; captions not fetched)",
    meta: { source: "YouTube" },
    match: function (url) {
      try {
        var u = new URL(url);
        var h = u.hostname.replace(/^www\./i, "").toLowerCase();
        if (!/(^|\.)youtube\.com$/.test(h) && !/(^|\.)youtu\.be$/.test(h)) return false;
        if (h === "youtu.be") return u.pathname.length > 1;
        return u.pathname === "/watch" && !!u.searchParams.get("v");
      } catch (e) { return false; }
    },
    extract: function (root, url) {
      var pr = findPlayerResponse(root);
      var vd = pr && pr.videoDetails ? pr.videoDetails : null;
      var fb = vd ? null : domFallback(root);
      var title = norm(vd ? vd.title : fb.title);
      var author = norm(vd ? vd.author : fb.author);
      var desc = String(vd ? vd.shortDescription || "" : fb.desc || "");
      if (!title && !desc) return null;
      if (!title) return null;

      var videoId = norm(vd && vd.videoId);
      if (!videoId) {
        try { videoId = new URL(url).searchParams.get("v") || ""; } catch (e) {}
      }
      var watchUrl = videoId ? ("https://www.youtube.com/watch?v=" + encodeURIComponent(videoId)) : url;
      var lines = ["# " + title, ""];
      // Bullet list keeps each metadata field on its own rendered Markdown line.
      if (author) lines.push("- **Channel:** " + author);
      var dur = vd ? fmtDuration(vd.lengthSeconds) : "";
      var durSec = vd ? String(vd.lengthSeconds || "") : "";
      if (dur) lines.push("- **Duration:** " + dur + (durSec ? " (" + durSec + "s)" : ""));
      var views = vd ? fmtNumber(vd.viewCount) : "";
      if (views) lines.push("- **Views:** " + views);
      lines.push("- **URL:** " + watchUrl);
      var body = formatDescription(desc);
      if (body) {
        lines.push("", "## Description", "", body);
      }
      var md = lines.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
      var meta = { source: "YouTube" };
      if (author) meta.channel = author;
      if (videoId) meta.videoId = videoId;
      if (durSec) meta.durationSeconds = durSec;
      return {
        title: title,
        md: md,
        basis: "YouTube watch page (metadata + description; captions not fetched)",
        meta: meta,
      };
    },
  });
})();