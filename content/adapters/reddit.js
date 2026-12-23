// Reddit post + comments adapter (v0.5.0). Extracts the shreddit-post that
// matches the current permalink and the light-DOM shreddit-comment nodes in
// document order. Never reads ads, login walls or navigation. Pure DOM; zero
// network calls.
(function () {
  var R = window.__wemdSiteRules;
  if (!R) return;

  function norm(s) { return String(s || "").replace(/\s+/g, " ").trim(); }
  function attr(el, name) { return el && el.getAttribute ? (el.getAttribute(name) || "") : ""; }

  function normPath(p) {
    try {
      var u = new URL(p, "https://www.reddit.com");
      return u.pathname.replace(/\/+$/, "").toLowerCase();
    } catch (e) { return ""; }
  }

  function pickPost(root, url) {
    var posts = root.querySelectorAll("shreddit-post");
    if (!posts || !posts.length) return null;
    var want = normPath(url);
    var best = null;
    for (var i = 0; i < posts.length; i++) {
      var p = posts[i];
      var pp = normPath(attr(p, "permalink"));
      if (pp && want && pp === want) return p;
      if (!best && (attr(p, "post-title") || attr(p, "permalink"))) best = p;
    }
    return best;
  }

  function unwrapTrackingSearchLinks(container) {
    // Reddit auto-links some phrases to /search/?q=...&cId=...&iId=...; these
    // session-scoped tracking wrappers are page chrome, not author links.
    var links = container.querySelectorAll('a[href*="/search/"]');
    var doc = container.ownerDocument || document;
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      var href = a.getAttribute("href") || "";
      if (!/[?&]cId=/.test(href) || !/[?&]iId=/.test(href)) continue;
      if (a.parentNode) a.parentNode.replaceChild(doc.createTextNode(a.textContent || ""), a);
    }
  }

  function convertHtml(helpers, html) {
    if (!html) return "";
    if (helpers && typeof helpers.turndown === "function") {
      return String(helpers.turndown(html) || "").replace(/\n{3,}/g, "\n\n").trim();
    }
    return norm(String(html).replace(/<[^>]+>/g, " "));
  }

  R.register({
    name: "reddit",
    basis: "Reddit post + comments (site adapter)",
    meta: { source: "Reddit" },
    match: function (url) {
      try {
        var u = new URL(url);
        var h = u.hostname.replace(/^www\./i, "").toLowerCase();
        if (!/(^|\.)reddit\.com$/.test(h)) return false;
        return /\/comments\//i.test(u.pathname);
      } catch (e) { return false; }
    },
    extract: function (root, url, helpers) {
      var post = pickPost(root, url);
      if (!post) return null;
      var title = norm(attr(post, "post-title"));
      if (!title) {
        var h1 = post.querySelector("h1");
        title = h1 ? norm(h1.textContent) : "";
      }
      if (!title) return null;
      var author = norm(attr(post, "author")) || "[deleted]";
      var sub = norm(attr(post, "subreddit-prefixed-name"));
      if (!sub) {
        var sn = norm(attr(post, "subreddit-name"));
        sub = sn ? "r/" + sn : "";
      }
      var score = norm(attr(post, "score"));
      var commentCount = norm(attr(post, "comment-count"));
      var created = norm(attr(post, "created-timestamp"));
      var permalink = attr(post, "permalink");
      var absUrl = permalink ? (function () {
        try { return new URL(permalink, "https://www.reddit.com").href; } catch (e) { return permalink; }
      })() : url;

      // Post body: own .md node inside [slot="text-body"].
      var bodyEl = post.querySelector('[slot="text-body"] .md');
      var bodyMd = "";
      if (bodyEl) {
        var bClone = bodyEl.cloneNode(true);
        var drop = bClone.querySelectorAll("script, style, button");
        for (var d = 0; d < drop.length; d++) drop[d].remove();
        unwrapTrackingSearchLinks(bClone);
        bodyMd = convertHtml(helpers, bClone.innerHTML);
      } else {
        var rawBody = post.querySelector('[slot="text-body"]');
        if (rawBody) bodyMd = norm(rawBody.textContent);
      }

      // Comments: light-DOM custom elements, own .md (closest shreddit-comment
      // must be the current element so nested replies do not leak upward).
      var commentEls = root.querySelectorAll("shreddit-comment");
      var comments = [];
      for (var i = 0; i < commentEls.length; i++) {
        var c = commentEls[i];
        if (c.closest && c.closest("shreddit-comments-page-ad, [ad-type]")) continue;
        var mdEl = null;
        var mds = c.querySelectorAll('[slot="comment"] .md, .md');
        for (var m = 0; m < mds.length; m++) {
          var owner = mds[m].closest("shreddit-comment");
          if (owner === c) { mdEl = mds[m]; break; }
        }
        var cmMd = "";
        if (mdEl) {
          var cClone = mdEl.cloneNode(true);
          var cdrop = cClone.querySelectorAll("script, style, button");
          for (var k = 0; k < cdrop.length; k++) cdrop[k].remove();
          unwrapTrackingSearchLinks(cClone);
          cmMd = convertHtml(helpers, cClone.innerHTML);
        } else {
          var slot = c.querySelector('[slot="comment"]');
          if (slot) {
            var sClone = slot.cloneNode(true);
            var nested = sClone.querySelectorAll("shreddit-comment");
            for (var n = 0; n < nested.length; n++) nested[n].remove();
            cmMd = norm(sClone.textContent);
          }
        }
        if (!cmMd) continue;
        var cAuthor = norm(attr(c, "author")) || "[deleted]";
        var cScore = norm(attr(c, "score"));
        var cDepth = norm(attr(c, "depth") || attr(c, "data-depth")) || "0";
        comments.push({ author: cAuthor, score: cScore, depth: cDepth, md: cmMd });
      }

      var out = ["# " + title, ""];
      if (sub) out.push("- **Subreddit:** " + sub);
      out.push("- **Author:** u/" + author);
      if (score) out.push("- **Score:** " + score);
      if (commentCount) out.push("- **Comments:** " + commentCount);
      if (created) out.push("- **Created:** " + created);
      out.push("- **Permalink:** " + absUrl);
      if (bodyMd) out.push("", "## Post", "", bodyMd);
      if (comments.length) {
        out.push("", "## Comments (" + comments.length + ")");
        for (var j = 0; j < comments.length; j++) {
          var cm = comments[j];
          var metaLine = "u/" + cm.author + " · depth " + cm.depth + (cm.score ? " · score " + cm.score : "");
          out.push("", "### Comment " + (j + 1) + " — " + metaLine, "", cm.md);
        }
      }
      var md = out.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
      var meta = { source: "Reddit", author: author };
      if (sub) meta.subreddit = sub;
      if (commentCount) meta.commentCount = commentCount;
      return {
        title: title,
        md: md,
        basis: "Reddit post + comments (site adapter)",
        meta: meta,
      };
    },
  });
})();