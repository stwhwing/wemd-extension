// X / Twitter status thread adapter (v0.5.0). The saved/live React DOM exposes
// each tweet as an <article>; we keep only the thread author's tweets, in DOM
// order, deduplicated by status id. No sidebar, trends, login prompt or ads
// enter the output. Pure DOM parsing; no network calls.
(function () {
  var R = window.__wemdSiteRules;
  if (!R) return;

  function norm(s) { return String(s || "").replace(/\s+/g, " ").trim(); }

  function statusFromHref(href, base) {
    if (!href) return null;
    try {
      var u = new URL(href, base || "https://x.com/");
      var m = u.pathname.match(/^\/([^/]+)\/status\/(\d+)(\/.*)?$/);
      if (!m) return null;
      var sub = m[3] || "";
      // Exact permalink is preferred over /photo/1, /analytics, /quotes ...
      var rank = sub === "" || sub === "/" ? 0 : (sub.indexOf("/photo/") === 0 ? 1 : 2);
      return { handle: m[1], id: m[2], rank: rank, url: "https://x.com/" + m[1] + "/status/" + m[2] };
    } catch (e) { return null; }
  }

  function pickStatus(article, base) {
    var links = article.querySelectorAll('a[href*="/status/"]');
    var best = null;
    for (var i = 0; i < links.length; i++) {
      var st = statusFromHref(links[i].getAttribute("href"), base);
      if (!st) continue;
      if (!best || st.rank < best.rank) best = st;
    }
    return best;
  }

  function pickText(article) {
    var nodes = article.querySelectorAll('div[data-testid="tweetText"], div.whitespace-pre-wrap');
    for (var i = 0; i < nodes.length; i++) {
      var txt = String(nodes[i].innerText != null ? nodes[i].innerText : nodes[i].textContent || "")
        .replace(/\r\n?/g, "\n").trim();
      if (txt) return txt;
    }
    return "";
  }

  R.register({
    name: "x",
    basis: "X thread (site adapter)",
    meta: { source: "X" },
    match: function (url) {
      try {
        var u = new URL(url);
        var h = u.hostname.replace(/^www\./i, "").toLowerCase();
        if (!/(^|\.)(x|twitter)\.com$/.test(h)) return false;
        return /^\/[^/]+\/status\/\d+/i.test(u.pathname);
      } catch (e) { return false; }
    },
    extract: function (root, url) {
      var pageHandle = "", pageId = "";
      try {
        var pu = new URL(url);
        var pm = pu.pathname.match(/^\/([^/]+)\/status\/(\d+)/);
        if (pm) { pageHandle = pm[1]; pageId = pm[2]; }
      } catch (e) { return null; }
      var articles = root.querySelectorAll("article");
      if (!articles || !articles.length) return null;

      var tweets = [];
      var seenId = {}, seenText = {};
      for (var i = 0; i < articles.length; i++) {
        var art = articles[i];
        var st = pickStatus(art, url);
        if (!st) continue;
        if (pageHandle && st.handle.toLowerCase() !== pageHandle.toLowerCase()) continue;
        if (seenId[st.id]) continue;
        var txt = pickText(art);
        if (!txt) continue;
        var key = txt.replace(/\s+/g, " ").trim();
        if (seenText[key]) continue;
        seenId[st.id] = true;
        seenText[key] = true;
        tweets.push({ id: st.id, handle: st.handle, url: st.url, text: txt });
      }
      if (!tweets.length) return null;

      var mainHandle = pageHandle || tweets[0].handle;
      var mainAt = "@" + mainHandle;
      var title = "Thread by " + mainAt;

      // Keep the thread author mentioned exactly once in the body (title),
      // while per-post authors are added only when a reply differs.
      var out = ["# " + title, "", "**Posts:** " + tweets.length, ""];
      for (var t = 0; t < tweets.length; t++) {
        var tw = tweets[t];
        out.push("## Post " + (t + 1));
        if (tw.handle.toLowerCase() !== mainHandle.toLowerCase()) {
          out.push("", "**Author:** @" + tw.handle);
        }
        out.push("", tw.text.trim(), "", "<" + tw.url + ">", "");
      }
      var md = out.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
      return {
        title: title,
        md: md,
        basis: "X thread (site adapter)",
        meta: { source: "X", author: mainAt, posts: String(tweets.length), statusId: pageId || tweets[0].id },
      };
    },
  });
})();