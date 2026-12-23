// arXiv adapter (v0.5.0) — abstract pages (/abs/id) and HTML papers (/html/id).
// Abs pages become clean metadata + abstract; HTML papers keep title, authors,
// abstract, all section headings and body, with MathML converted to LaTeX
// inline math from the page's own alttext. Pure DOM; zero network requests.
(function () {
  var R = window.__wemdSiteRules;
  if (!R) return;

  function norm(s) { return String(s || "").replace(/\s+/g, " ").trim(); }
  function textWithout(el, dropSel) {
    if (!el) return "";
    var c = el.cloneNode(true);
    if (dropSel) {
      var d = c.querySelectorAll(dropSel);
      for (var i = 0; i < d.length; i++) d[i].remove();
    }
    return norm(c.textContent);
  }
  function metaContent(root, sel) {
    var el = root.querySelector(sel);
    return el ? norm(el.getAttribute("content")) : "";
  }
  function absIdFrom(url) {
    try {
      var m = new URL(url).pathname.match(/\/abs\/([^/?#]+)/i);
      return m ? decodeURIComponent(m[1]) : "";
    } catch (e) { return ""; }
  }

  function cleanMd(md) {
    return String(md || "")
      .replace(/\[\]\([^)]*\)/g, "")
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  function extractAbs(root, url) {
    var h1 = root.querySelector("h1.title");
    var title = textWithout(h1, ".descriptor");
    if (!title) title = metaContent(root, 'meta[name="citation_title"]');
    if (!title) return null;

    var authorEls = root.querySelectorAll(".authors a");
    var authors = [];
    var seenAuthors = {};
    for (var i = 0; i < authorEls.length; i++) {
      var ael = authorEls[i];
      var ahref = ael.getAttribute("href") || "";
      var a = norm(ael.textContent);
      // Long author lists append a JS "et al. (N additional authors)" toggle
      // link inside .authors. It is page UI, not an author.
      if (!a || /^javascript:/i.test(ahref) || /^et al\./i.test(a) || /additional authors/i.test(a)) continue;
      if (seenAuthors[a]) continue;
      seenAuthors[a] = true;
      authors.push(a);
    }
    if (!authors.length) {
      var au = textWithout(root.querySelector(".authors"), ".descriptor");
      if (au) authors.push(au);
    }
    var abstractEl = root.querySelector("blockquote.abstract");
    var abstractText = textWithout(abstractEl, ".descriptor");
    if (!abstractText) abstractText = metaContent(root, 'meta[property="og:description"]');
    if (!abstractText) return null;

    var subjects = "";
    var subjEl = root.querySelector(".subjects") || root.querySelector(".primary-subject");
    if (subjEl) subjects = norm(subjEl.textContent);
    var comments = norm((root.querySelector("td.tablecell.comments") || {}).textContent);
    var submitted = metaContent(root, 'meta[name="citation_date"]');
    var arxivId = metaContent(root, 'meta[name="citation_arxiv_id"]') || absIdFrom(url);

    var out = ["# " + title, ""];
    // Bullet list keeps each metadata field on its own rendered line in
    // Markdown (plain consecutive lines collapse into one paragraph).
    if (authors.length) out.push("- **Authors:** " + authors.join(", "));
    if (arxivId) out.push("- **arXiv:** " + arxivId);
    if (submitted) out.push("- **Submitted:** " + submitted);
    if (subjects) out.push("- **Subjects:** " + subjects);
    if (comments) out.push("- **Comments:** " + comments);
    out.push("", "## Abstract", "", abstractText);
    var md = cleanMd(out.join("\n")) + "\n";
    var meta = { source: "arXiv", arxivId: arxivId };
    if (authors.length) meta.authors = authors.join(", ");
    if (subjects) meta.subjects = subjects;
    return {
      title: title,
      md: md,
      basis: "arXiv abstract page (site adapter)",
      meta: meta,
    };
  }

  function replaceMath(container) {
    var maths = container.querySelectorAll("math");
    var store = [];
    for (var i = 0; i < maths.length; i++) {
      var m = maths[i];
      var alt = m.getAttribute("alttext") || m.getAttribute("data-latex") || norm(m.textContent);
      if (!alt) { m.remove(); continue; }
      var isBlock = (m.getAttribute("display") || "").toLowerCase() === "block";
      var token = "WEMDMATHPLACEHOLDER" + store.length + "END";
      store.push(isBlock ? ("\n\n$$" + alt + "$$\n\n") : ("$" + alt + "$"));
      var span = document.createElement("span");
      span.textContent = token;
      if (m.parentNode) m.parentNode.replaceChild(span, m);
    }
    return store;
  }

  function restoreMath(md, store) {
    var out = String(md || "");
    for (var i = 0; i < store.length; i++) {
      var token = "WEMDMATHPLACEHOLDER" + i + "END";
      out = out.split(token).join(store[i]);
    }
    return out;
  }

  function personName(el) {
    var c = el.cloneNode(true);
    // Some LaTeXML exports put a contact email after <br> inside the person
    // name span; keep only the name before the break.
    var br = c.querySelector("br");
    if (br) {
      var n = br.nextSibling;
      while (n) {
        var next = n.nextSibling;
        if (n.parentNode) n.parentNode.removeChild(n);
        n = next;
      }
      if (br.parentNode) br.parentNode.removeChild(br);
    }
    var drop = c.querySelectorAll(".ltx_contact, a[href^='mailto:']");
    for (var d = 0; d < drop.length; d++) drop[d].remove();
    return norm(c.textContent).replace(/\S+@\S+\.\S+/g, " ").replace(/\s+/g, " ").trim();
  }

  function extractHtml(root, url, helpers) {
    var article = root.querySelector("article.ltx_document") || root.querySelector("article");
    if (!article) return null;
    var clone = article.cloneNode(true);
    // Drop unresolved LaTeX metadata paragraphs (e.g. \reportnumber + "001")
    // that LaTeXML emits before the real title on some HTML papers.
    var topH1 = clone.querySelector("h1.ltx_title_document");
    if (topH1) {
      var prevEl = topH1.previousElementSibling;
      while (prevEl) {
        var beforePrev = prevEl.previousElementSibling;
        if (prevEl.classList && prevEl.classList.contains("ltx_para") && prevEl.querySelector(".ltx_ERROR")) {
          if (prevEl.parentNode) prevEl.parentNode.removeChild(prevEl);
        }
        prevEl = beforePrev;
      }
    }
    var errSpans = clone.querySelectorAll(".ltx_ERROR");
    for (var e = 0; e < errSpans.length; e++) {
      if (errSpans[e].parentNode) errSpans[e].parentNode.removeChild(errSpans[e]);
    }
    var mathStore = replaceMath(clone);

    // Clean author block: keep the actual person names once, drop affiliations.
    var authorsEl = clone.querySelector(".ltx_authors");
    if (authorsEl) {
      var ppl = clone.querySelectorAll(".ltx_personname");
      var names = [], seen = {};
      for (var i = 0; i < ppl.length; i++) {
        var nm = personName(ppl[i]);
        if (nm && !seen[nm]) { seen[nm] = true; names.push(nm); }
      }
      if (names.length) {
        var pEl = document.createElement("p");
        var strongEl = document.createElement("strong");
        strongEl.textContent = "Authors:";
        pEl.appendChild(strongEl);
        pEl.appendChild(document.createTextNode(" " + names.join(", ")));
        authorsEl.textContent = "";
        authorsEl.appendChild(pEl);
      } else {
        authorsEl.remove();
      }
    }
    // Abstract heading h6 -> h2 for consistent Markdown structure.
    var absHead = clone.querySelector(".ltx_abstract h6, .ltx_abstract .ltx_title_abstract");
    if (absHead) {
      var h2 = document.createElement("h2");
      h2.textContent = "Abstract";
      absHead.parentNode.replaceChild(h2, absHead);
    }
    var drop = clone.querySelectorAll("script, style, nav, button, svg, .ltx_pagination, li .ltx_tag_item");
    for (var d = 0; d < drop.length; d++) drop[d].remove();

    var h1 = clone.querySelector("h1.ltx_title_document, h1");
    var title = h1 ? norm(h1.textContent) : "";
    var md = "";
    if (helpers && typeof helpers.turndown === "function") md = helpers.turndown(clone.innerHTML);
    else md = clone.textContent || "";
    md = restoreMath(md, mathStore);
    md = cleanMd(md);
    if (!md) return null;
    if (!title) {
      var first = md.match(/^#\s+(.+)$/m);
      title = first ? norm(first[1]) : "";
    }
    if (!title) return null;
    if (!/^#\s+/.test(md)) {
      // If the heading appears just below leftover preamble text, move it to
      // the top instead of prepending a second copy of the title.
      var heading = "# " + title;
      var headingAt = md.indexOf(heading);
      if (headingAt >= 0 && headingAt < 600) md = md.slice(headingAt);
      else md = heading + "\n\n" + md;
    }

    var absLink = root.querySelector('a[href^="/abs/"]');
    var arxivId = "";
    if (absLink) {
      var am = (absLink.getAttribute("href") || "").match(/\/abs\/([^/?#]+)/);
      if (am) arxivId = am[1];
    }
    if (!arxivId) {
      try {
        var m2 = new URL(url).pathname.match(/\/html\/([^/?#]+)/i);
        if (m2) arxivId = m2[1];
      } catch (e) {}
    }
    var meta = { source: "arXiv HTML" };
    if (arxivId) meta.arxivId = arxivId;
    return {
      title: title,
      md: md + "\n",
      basis: "arXiv HTML paper (site adapter)",
      meta: meta,
    };
  }

  R.register({
    name: "arxiv",
    basis: "arXiv (site adapter)",
    meta: { source: "arXiv" },
    match: function (url) {
      try {
        var u = new URL(url);
        var h = u.hostname.replace(/^www\./i, "").toLowerCase();
        if (h !== "arxiv.org") return false;
        return /^\/abs\//i.test(u.pathname) || /^\/html\//i.test(u.pathname);
      } catch (e) { return false; }
    },
    extract: function (root, url, helpers) {
      if (/\/abs\//i.test(url)) return extractAbs(root, url);
      if (/\/html\//i.test(url)) return extractHtml(root, url, helpers);
      return null;
    },
  });
})();