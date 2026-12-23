# WeMD · Page to Markdown (WeChat-ready)

[![Featured on Product Hunt](https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1302571&theme=light)](https://www.producthunt.com/products/wemd?utm_source=badge-featured&utm_medium=badge)

[中文说明 →](README.zh-CN.md)

![WeMD](docs/screenshots/promo_large_1400x560.png)

> Turn any web page — including WeChat Official Account articles — into clean, LLM-ready Markdown, 100% inside your browser. 0.5.0 adds a bundled offline GPT tokenizer, exact token counts, and a Pro Context Pack.

**Version 0.5.0** · MV3 · No account · No telemetry · One HTTPS call, only on Pro activation

| Browser | Store / package status | Install or download |
|---|---|---|
| Chrome | 🟡 **v0.5.0 in review** · live v0.4.8 | [Chrome Web Store](https://chromewebstore.google.com/detail/wemd-%C2%B7-page-to-markdown-w/aiijpaddpkdppaabanaafiffoiidamgi) · [GitHub v0.5.0](https://github.com/stwhwing/wemd-extension/releases/tag/v0.5.0) |
| Edge | 🟢 **Live v0.4.8** · 0.5.0 package on GitHub | [Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/wemd-%C2%B7-page-to-markdown-/genfncfahlncmphhoaoomepbdooeiajj) · [GitHub v0.5.0](https://github.com/stwhwing/wemd-extension/releases/tag/v0.5.0) |
| Firefox | 🟢 **Live v0.4.8** · 0.5.0 package on GitHub | [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/wemd-page-to-markdown/) · [GitHub v0.5.0](https://github.com/stwhwing/wemd-extension/releases/tag/v0.5.0) |

> Chrome Web Store 0.5.0 was submitted for review on 2026-12-23. The live Chrome store version is 0.4.8 until the update is approved and published. Edge and Firefox Add-ons remain on live 0.4.8; 0.5.0 packages for all three browsers are attached to the GitHub release.

## What's new in 0.5.0 / 0.5.0 更新

- **Bundled offline GPT tokenizer** — `gpt-tokenizer@4.1.2` ships inside the extension and computes exact `o200k_base` / `cl100k_base` counts locally, with an explicitly labelled `chars/4` estimate still available. No API keys, no network calls; if the local tokenizer is unavailable it falls back to `chars/4` and labels it as an estimate.
- **Pro Context Pack** — in the batch page, select 2–10 open tabs from the current window, deduplicate URLs, isolate per-source failures, and combine them into one Markdown pack with YAML front-matter, a source index, an optional task prompt and a **warn-only** token budget (never truncates). Copy or download as `.md`. Classic Batch keeps front-matter templates, image bundling and one-file export.
- **Five new local site adapters** — YouTube watch (title / channel / page description; **captions are not downloaded**), X threads, Reddit posts with comments, GitHub repository READMEs, and arXiv abstract + HTML pages. Together with WeChat / Zhihu / Juejin, that makes **8 local site adapters**.
- **Reproducible 8-page offline benchmark** — 8/8 fixed offline samples pass; 121,568 output chars / 34,215 `o200k_base` tokens total. This is an **8-page offline benchmark, not a 50-page public benchmark** — see the [benchmark page](https://wemd.zyx.pink/benchmark.html) and limitations.
- **Permissions and privacy unchanged** — still 6 permissions (`contextMenus`, `activeTab`, `scripting`, `clipboardWrite`, `downloads`, `storage`) plus optional `<all_urls>`; no `host_permissions`, no telemetry, no cloud AI or MCP. Token counting and Context Pack assembly stay local.

## Why / 为什么

Most "save as Markdown" tools fetch the page from a server — which fails on logins, paywalls, SPAs and WeChat's 3 MB JS shells. WeMD converts **in your browser, on the live DOM**, and shows the token math before you paste:

| Page (0.5.0 offline benchmark) | Raw HTML chars | Markdown chars | Markdown tokens (`o200k_base`) |
|---|---|---|---|
| YouTube watch (metadata + description; no captions) | 1,900,112 | 5,269 | 1,462 |
| X thread | 210,819 | 1,771 | 490 |
| Reddit post + comments | 638,693 | 2,402 | 596 |
| GitHub repository README | 260,505 | 4,311 | 1,244 |
| arXiv HTML paper | 312,456 | 83,003 | 23,905 |
| Python docs tutorial (generic path) | 71,456 | 18,757 | 5,154 |
| **All 8 fixed samples** | — | **121,568** | **34,215** |

*Exact GPT token counts use the bundled `gpt-tokenizer` 4.1.2 (`o200k_base` / `cl100k_base`). The original-page figure in the popup is an explicitly labelled `chars/4` estimate. Full table, method and limitations: [benchmark page](https://wemd.zyx.pink/benchmark.html) · [`docs/benchmark.html`](docs/benchmark.html).*

## What it does / 功能

**Free · 免费版**

- **One-click conversion** — full page or selection; headings, lists, tables, links and fenced code blocks (with language tags) preserved
- **WeChat-specific extraction** — real title, account name, publish time, `#js_content` body, lazy-loaded `data-src` image repair, promo tails and hidden template nodes trimmed
- **8 local site adapters** — WeChat, Zhihu, Juejin, YouTube watch, X threads, Reddit posts with comments, GitHub repository READMEs, arXiv abs + HTML (no caption download)
- **Shadow-DOM aware** — content rendered inside web components is captured too
- **Token panel with offline GPT tokenizer** — exact `o200k_base` / `cl100k_base` counts or explicitly labelled `chars/4` estimate, selectable in the popup
- **Send to AI** — one click opens DeepSeek / Kimi / Doubao / Yuanbao / ChatGPT / Claude / Gemini / Perplexity with the Markdown ready to paste
- **Context menu + hotkey** — right-click download, `Alt+Shift+M` popup
- **English & Chinese UI**

**Pro · 付费版**

- **Context Pack** — combine 2–10 selected tabs into one Markdown pack with YAML front-matter, source index, optional task prompt and warn-only token budget; duplicate URLs deduplicated, per-source failures isolated; copy or download `.md`
- **Classic Batch convert** — merge every open http(s) tab in the window into one Markdown file
- **Image bundling** — export tabs and their images into one folder with rewritten local links
- **Front-matter templates** — `{{title}} {{url}} {{site}} {{author}} {{account}} {{date}}` rendered on every export
- **Pricing** — $3.99/month · $29/year · $59 lifetime (early users lock lifetime)

## Screenshots / 截图

| | |
|---|---|
| ![Pro Context Pack](docs/screenshots/wemd-0.5.0-1-context-pack.png) | ![Offline GPT tokenizer](docs/screenshots/wemd-0.5.0-2-offline-tokenizer.png) |
| ![8 local site adapters](docs/screenshots/wemd-0.5.0-3-site-adapters.png) | ![Send to AI](docs/screenshots/wemd-0.5.0-4-send-to-ai.png) |
| ![Clean Markdown output](docs/screenshots/wemd-0.5.0-5-clean-markdown.png) | |

*0.5.0 screenshots, Chrome 1280×800. Real extension UI, not mockups.*

## Privacy / 隐私

**Page content never leaves your browser** and conversion makes zero network requests. The 0.5.0 additions run locally too: the bundled GPT tokenizer computes counts on your machine, and the Pro Context Pack reads only the tabs you selected, assembles Markdown and counts tokens locally. No account, no telemetry, no analytics, no cloud; conversion dies with the popup unless you save it. One HTTPS call exists, only when you activate a Pro license: it sends the license key, the purchase email and a locally derived device ID (`license_key`, `email`, `device_id`) to the license server — never page content, never URLs, never browsing history.

Full policy: [PRIVACY.md](PRIVACY.md) · [Privacy Policy (web)](https://wemd.zyx.pink/privacy.html)

## Install from source / 从源码安装

```bash
git clone https://github.com/stwhwing/wemd-extension.git
```

1. Chrome/Edge → `chrome://extensions` (or `edge://extensions`) → enable **Developer mode**
2. **Load unpacked** → select the cloned folder (repo root, where `manifest.json` lives)
3. Open any page → click the WeMD icon, or press `Alt+Shift+M`

## License / 许可

Copyright (c) 2026 Wing (stwhwing). **All Rights Reserved.** Source is public for security audit and research; see [LICENSE](LICENSE). Bundled libraries keep their own licenses: Mozilla Readability (Apache-2.0) · Turndown (MIT) · gpt-tokenizer 4.1.2 (MIT — see [`shared/vendor/gpt-tokenizer.LICENSE`](shared/vendor/gpt-tokenizer.LICENSE)).

## Contact / 联系

wing@zyx.pink · [GitHub Issues](https://github.com/stwhwing/wemd-extension/issues) · Landing page: [wemd.zyx.pink](https://wemd.zyx.pink/)

Agent-side sibling project: [markitdown-skill](https://github.com/stwhwing/markitdown-skill) — the same "clean Markdown + honest token math" as a CLI skill for AI agents.