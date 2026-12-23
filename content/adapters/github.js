// GitHub repository README adapter (v0.5.0). Repository root pages only:
// extracts the rendered README <article class="markdown-body"> directly so the
// file tree, sidebar, header and footer never enter the output. Normalizes
// GitHub's highlight-source-* code languages to standard Markdown fence tags.
(function () {
  var R = window.__wemdSiteRules;
  if (!R) return;

  var RESERVED = {
    explore: 1, topics: 1, trending: 1, collections: 1, events: 1, sponsors: 1,
    marketplace: 1, pricing: 1, features: 1, enterprise: 1, about: 1, security: 1,
    settings: 1, notifications: 1, issues: 1, pulls: 1, search: 1, login: 1,
    signup: 1, new: 1, organizations: 1, orgs: 1, users: 1, site: 1, readme: 1,
    contact: 1, codespaces: 1, team: 1, customer: 1, education: 1, solutions: 1,
    github: 1, apps: 1, join: 1, logout: 1, sessions: 1, account: 1,
  };

  var LANG_MAP = {
    shell: "bash", sh: "bash", bash: "bash", zsh: "bash", console: "bash",
    js: "javascript", javascript: "javascript", node: "javascript", jsx: "jsx",
    ts: "typescript", typescript: "typescript", tsx: "tsx",
    py: "python", python: "python", python3: "python",
    rb: "ruby", ruby: "ruby", go: "go", golang: "go", rust: "rust", rs: "rust",
    java: "java", kotlin: "kotlin", swift: "swift", c: "c", cpp: "cpp", "c++": "cpp",
    csharp: "csharp", cs: "csharp", php: "php", sql: "sql", html: "html", css: "css",
    scss: "scss", json: "json", yaml: "yaml", yml: "yaml", xml: "xml",
    diff: "diff", patch: "diff", markdown: "markdown", md: "markdown",
    powershell: "powershell", ps1: "powershell", dockerfile: "dockerfile",
  };

  function norm(s) { return String(s || "").replace(/\s+/g, " ").trim(); }

  function repoFrom(url, root) {
    try {
      var segs = new URL(url).pathname.split("/").filter(Boolean);
      if (segs.length === 2 && !RESERVED[segs[0].toLowerCase()]) return segs[0] + "/" + segs[1];
    } catch (e) {}
    var meta = root.querySelector && root.querySelector('meta[name="octolytics-dimension-repository_nwo"]');
    return meta ? norm(meta.getAttribute("content")) : "";
  }

  function mapLang(raw) {
    var k = String(raw || "").toLowerCase();
    if (LANG_MAP[k]) return LANG_MAP[k];
    if (k.indexOf("js") === 0) return "javascript";
    if (k.indexOf("ts") === 0) return "typescript";
    return k.replace(/[^a-z0-9+#-]/g, "");
  }

  function fixGithubCodeLangs(container) {
    var pres = container.querySelectorAll("pre");
    for (var i = 0; i < pres.length; i++) {
      var pre = pres[i];
      if (pre.getAttribute("data-wemd-lang")) continue;
      var src = "";
      var el = pre;
      for (var d = 0; el && d < 3 && !src; d++) {
        var cls = (el.getAttribute && el.getAttribute("class")) || "";
        var m = cls.match(/highlight-source-([a-z0-9+#-]+)/i);
        if (m) src = m[1];
        el = el.parentNode;
      }
      if (!src) {
        var code = pre.querySelector("code[class]");
        if (code) {
          var cm = (code.getAttribute("class") || "").match(/(?:language|lang)-([a-z0-9+#-]+)/i);
          if (cm) src = cm[1];
        }
      }
      if (src) {
        var lang = mapLang(src);
        if (lang && lang !== "plain" && lang !== "text" && lang !== "default" && lang !== "none") {
          pre.setAttribute("data-wemd-lang", lang);
        }
      }
    }
  }

  function stripGithubNoise(container) {
    var drop = container.querySelectorAll("script, style, noscript, template, a.anchor, .anchor, svg.octicon, .zeroclipboard-container, clipboard-copy, button");
    for (var i = 0; i < drop.length; i++) drop[i].remove();
    // Drop badge images (license/build/npm shields, Product Hunt) and their
    // now-empty wrapping links, while keeping real content images.
    var imgs = container.querySelectorAll("img");
    for (var b = 0; b < imgs.length; b++) {
      var img = imgs[b];
      var isrc = (img.getAttribute("src") || "") + " " + (img.getAttribute("data-canonical-src") || "");
      var ialt = img.getAttribute("alt") || "";
      if (!/badge|shields\.io|producthunt\.com\/widgets|embed-image|actions\/workflows/i.test(isrc + " " + ialt)) continue;
      var parent = img.parentNode;
      img.remove();
      if (parent && parent.tagName === "A" && !String(parent.textContent || "").trim() && !parent.querySelector("img")) {
        parent.remove();
      }
    }
    // Drop remaining paragraphs that became empty after badge removal.
    var ps = container.querySelectorAll("p");
    for (var p = 0; p < ps.length; p++) {
      var el = ps[p];
      if (String(el.textContent || "").trim() === "" && !el.querySelector("img")) el.remove();
    }
  }

  R.register({
    name: "github",
    basis: "GitHub README (site adapter)",
    meta: { source: "GitHub" },
    match: function (url, root) {
      try {
        var u = new URL(url);
        var h = u.hostname.replace(/^www\./i, "").toLowerCase();
        if (h !== "github.com") return false;
        var segs = u.pathname.split("/").filter(Boolean);
        if (segs.length !== 2) return false;
        if (RESERVED[segs[0].toLowerCase()]) return false;
        if (root && root.querySelector && !root.querySelector("article.markdown-body")) return false;
        return true;
      } catch (e) { return false; }
    },
    extract: function (root, url, helpers) {
      var article = root.querySelector("article.markdown-body") || root.querySelector("main article.markdown-body");
      if (!article) return null;
      var repo = repoFrom(url, root);
      var clone = article.cloneNode(true);
      stripGithubNoise(clone);
      fixGithubCodeLangs(clone);
      var md = "";
      if (helpers && typeof helpers.turndown === "function") md = helpers.turndown(clone.innerHTML);
      else md = String(clone.textContent || "");
      md = String(md || "")
        .replace(/\[\]\([^)]*\)/g, "")
        .replace(/ [·|]\s*$/gm, "")
        .replace(/[ \t]+\n/g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
      if (!md) return null;
      var h1 = clone.querySelector("h1");
      var title = h1 ? norm(h1.textContent) : "";
      if (title === "React ·") title = "React"; // README H1 on react/react
      if (!title) title = repo || "GitHub README";
      return {
        title: title,
        md: md + "\n",
        basis: "GitHub README (site adapter)",
        meta: { source: "GitHub", repo: repo },
      };
    },
  });
})();