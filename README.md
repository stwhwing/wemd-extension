# WeMD · Page to Markdown (WeChat-ready)

[![Featured on Product Hunt](https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1302571&theme=light)](https://www.producthunt.com/products/wemd?utm_source=badge-featured&utm_medium=badge)

[中文说明 →](README.zh-CN.md)

![WeMD](docs/screenshots/promo_large_1400x560.png)

> Turn any web page — including WeChat Official Account articles — into clean, LLM-ready Markdown, 100% inside your browser, with the token savings **quantified** before you paste.

**Version 0.4.8** · MV3 · No account · No telemetry · One HTTPS call, only on Pro activation

| Browser | Status | Install |
|---|---|---|
| Firefox | 🟢 **Live** (v0.4.8) | [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/wemd-page-to-markdown/) |
| Edge | 🟡 In review (v0.4.8) · live v0.4.7 | [Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/wemd-%C2%B7-page-to-markdown-/genfncfahlncmphhoaoomepbdooeiajj) |
| Chrome | 🟡 In review (v0.4.8) · live v0.4.7 | [Chrome Web Store](https://chromewebstore.google.com/detail/wemd-%C2%B7-page-to-markdown-w/aiijpaddpkdppaabanaafiffoiidamgi) |

## Why / 为什么

Most "save as Markdown" tools fetch the page from a server — which fails on logins, paywalls, SPAs and WeChat's 3 MB JS shells. WeMD converts **in your browser, on the live DOM**, and tells you exactly what it saved:

| Page (0.4.8 retest) | Raw tokens | WeMD tokens | Saved |
|---|---|---|---|
| WeChat Official Account article 公众号文章 | 1,320,081 | 483 | **−99.96%** |
| Zhihu column 知乎专栏 | 105,084 | 904 | −99.1% |
| Juejin article 掘金 | 77,544 | 1,297 | −98.3% |
| Python docs (84 code fences kept) | 20,262 | 4,634 | −77.1% |
| MDN page (incl. Shadow DOM) | 24,143 | 8,407 | −65.2% |

*Measured on Chrome 158 / Edge 147 / Firefox 162 — all three agree on every row. (chars/4 heuristic, shown honestly in the UI as an estimate.)*

## What it does / 功能

**Free · 免费版**

- **One-click conversion** — full page or selection; headings, lists, tables, links and fenced code blocks (with language tags) preserved
- **WeChat-specific extraction** — real title, account name, publish time, `#js_content` body, lazy-loaded `data-src` image repair, promo tails and hidden template nodes trimmed
- **Shadow-DOM aware** — content rendered inside web components is captured too
- **Token savings panel** — raw vs Markdown vs saved, before you paste into any AI chat
- **Send to AI** — one click opens DeepSeek / Kimi / Doubao / Yuanbao / ChatGPT / Claude / Gemini / Perplexity with the Markdown ready to paste
- **Context menu + hotkey** — right-click download, `Alt+Shift+M` popup
- **English & Chinese UI**

**Pro · 付费版**

- **Batch convert** — merge every open http(s) tab in the window into one Markdown file
- **Image bundling** — export tabs and their images into one folder with rewritten local links
- **Front-matter templates** — `{{title}} {{url}} {{site}} {{author}} {{account}} {{date}}` rendered on every export
- **Pricing** — $3.99/month · $29/year · $59 lifetime (early users lock lifetime)

## Screenshots / 截图

| | |
|---|---|
| ![WeChat conversion](docs/screenshots/wemd-0.4.8-1-token.png) | ![AI panel](docs/screenshots/wemd-0.4.8-2-ai.png) |
| ![Batch export](docs/screenshots/wemd-0.4.8-3-batch.png) | |

## Privacy / 隐私

**Page content never leaves your browser** and conversion makes zero network requests. No account, no telemetry, no analytics, no cloud; conversion dies with the popup unless you save it. One HTTPS call exists, only when you activate a Pro license: it sends the license key, the purchase email and a locally derived device ID (`license_key`, `email`, `device_id`) to the license server — never page content, never URLs, never browsing history.

Full policy: [PRIVACY.md](PRIVACY.md) · [Privacy Policy (web)](https://wemd.zyx.pink/privacy.html)

## Install from source / 从源码安装

```bash
git clone https://github.com/stwhwing/wemd-extension.git
```

1. Chrome/Edge → `chrome://extensions` (or `edge://extensions`) → enable **Developer mode**
2. **Load unpacked** → select the cloned folder (repo root, where `manifest.json` lives)
3. Open any page → click the WeMD icon, or press `Alt+Shift+M`

## License / 许可

Copyright (c) 2026 Wing (stwhwing). **All Rights Reserved.** Source is public for security audit and research; see [LICENSE](LICENSE). Bundled libraries keep their own licenses: Mozilla Readability (BSD-3) · Turndown (MIT).

## Contact / 联系

wing@zyx.pink · [GitHub Issues](https://github.com/stwhwing/wemd-extension/issues) · Landing page: [wemd.zyx.pink](https://wemd.zyx.pink/)

Agent-side sibling project: [markitdown-skill](https://github.com/stwhwing/markitdown-skill) — the same "clean Markdown + honest token math" as a CLI skill for AI agents.
