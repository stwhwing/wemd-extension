# WeMD Changelog

All notable changes to this project are documented here. This file ships with
the extension and mirrors the "Recently updated" block on the landing page.

## 0.4.8 — 2026-12-13 (拟发布态 / prepublish, not released)

Status: **candidate build only**. No store submission has been made for this
version. Publishing requires an explicit instruction from the owner.

### Added
- **Site-adapter framework** (`content/adapters/`): a registry plus first-party
  rules for WeChat Official Account, Zhihu and Juejin. Rules run on a cloned DOM
  inside the browser, are isolated per rule (fail-open), and make zero network
  requests. Juejin is new site coverage; floating panels / recommendation
  blocks are pruned before Readability.
- `CHANGELOG.md` itself, plus a "Recently updated" block on the landing-page
  draft: continuous maintenance is visible to users and reviewers.
- `checks/regression_v048.js`: version-local regression sentinels covering code
  fence language, tables, Mermaid, Shadow DOM, zhida tracker links, hidden
  WeChat template nodes, and shell-page detection.

### Changed
- `content/extractor.js`: one guarded call to the adapter registry on the
  generic Readability path; on any adapter failure the 0.4.7 behaviour is kept.
- `background.js`: `RUNNER_LIBS` now injects the four adapter files before
  `extractor.js` (absolute paths, Firefox-compatible).
- `manifest.json`: version 0.4.8. Permissions are unchanged; there is still no
  `host_permissions` and no content backend. The only server in the product is
  the license service (`zyx.pink/wemd-api`), contacted solely on Pro activation.
- `manifest.json` (Firefox build only): `browser_specific_settings.gecko.
  data_collection_permissions` changed from `["none"]` to
  `["authenticationInfo","personallyIdentifyingInfo"]`, to match what the Pro
  activation request actually transmits (license key + purchase email + a
  locally derived device ID). The Firefox install prompt now discloses required
  data collection instead of claiming "none".

### Fixed

#### Found in the 0.4.8 full three-browser retest (2026-12-13)

- **Pro device identity drifted with every browser update.** The device ID was
  derived from the full `navigator.userAgent`, which embeds the browser version
  (`Chrome/158.0.8127.108`), so every Chrome/Edge/Firefox release produced a
  different UUID and consumed another of the 5 device slots — five browser
  updates and a lifetime license reads "all devices used". Digits are now
  stripped from the UA before hashing. The ID keeps the browser/OS family and
  becomes version-invariant: Chrome 158 → `951d47ce…` vs 159 → `8b4498b8…`
  before, both `a83105d5…` after; Chrome/Edge/Firefox still hash differently
  (`a83105d5…` / `dfac4ec1…` / `d43105fe…`), and the same browser reinstalling
  WeMD reuses its slot.
- **"Selection only" wrongly showed the feed / app-shell warning.** The feed
  heuristic ran on the selection path too, where both of its conditions are
  trivially true, so converting a selection on a WeChat article printed
  "No article body on this page". The heuristic is now skipped when
  `selectionOnly` is set (`!opts.selectionOnly`). Verified in a real popup:
  status hidden, `basis: selection`, 34-char selection → 9 tok.
- **Firefox: both right-click menu items never appeared.** Two causes stacked:
  the menus were created only inside `runtime.onInstalled` (never fired for
  temporary `about:debugging` installs), and the `contextMenus.create()` call sat
  inside a `contextMenus.removeAll(callback)` callback that Firefox does not
  guarantee to run. Menus are now created once at top level (idempotent, a
  duplicate-id error is swallowed), `onInstalled` re-creates them, and a 500 ms
  fallback covers slow starts. Verified on a real Firefox context menu.
- **Batch export reported success but no file landed.** `batch.js` used
  `saveAs: true` while `chrome.downloads.download()` resolves as soon as the item
  is queued, so the UI said "exported" while Chrome logged `interrupted/CRASH`
  (14,895 B stuck in a temp file) and Firefox opened a save dialog leaving a 0 B
  file. Switched to `saveAs: false`; real files now land on all three browsers —
  Chrome 4,571 B, Edge 5,968 B, Firefox 5,968 B.
- **WeChat 1×1 SVG tracking pixels leaked into the Markdown.** `fixWeChatImages()`
  removed `<svg>` nodes but not `<img src="data:image/svg+xml,…">`, so the merged
  Markdown contained `![图片](<data:image/svg+xml,…>)` three times. Those images
  are now filtered out as junk: `data:image/svg` count is 0 on all three
  browsers, and the WeChat sample dropped from 849 to 483 tokens.
- **Switching the UI language left stale error text behind.** Status and error
  strings were written straight into the DOM and `applyLang()` never re-rendered
  them, so a Chinese UI still showed `Nothing selected…`. Error paths now pass a
  message key through `friendlyErrorKey()` / `runnerErrorInfo()` into
  `showError(msg, key)`, and `applyLang()` re-renders the current key. Verified:
  Chinese UI shows 未选中内容——请先在页面上选中要转换的文字.

#### Adapter and fidelity fixes from earlier in the 0.4.8 cycle

- **Zhihu "column square" ranking pages were emitted as article content**:
  `www.zhihu.com/column/column-square` is a navigation shell (ranking cards,
  hot searches, sidebar ads), not a column home. The feed whitelist did not
  cover `/column/*` and the column-home extractor produced no article items,
  so generic Readability returned 13.7k characters of navigation while still
  reporting a 92% token "saving". Known aggregator slugs are now rejected with
  the friendly "no readable content (app shell page)" message; concrete column
  homes (`/column/c_*`, custom slugs) and article pages are unaffected.
- **Selection conversion leaked Zhihu `zhida.zhihu.com` tracking links** when
  converting a user selection on a Zhihu page: the `selectionOnly` path only ran
  `fixWeChatImages()` and skipped the Zhihu link cleanup that the full-page path
  applies. Cleanup is now shared via `cleanZhihuLinks()` and the selection path
  calls it (gated to Zhihu hosts), so `zhida`/`link.zhihu`/`union-click.jd`
  tracking is stripped from selections too. Verified by a jsdom run of the real
  extractor (7/7 checks).
- **Code blocks on Sphinx/pygments sites** (docs.python.org and similar):
  those pages emit bare `<pre><span>…</span></pre>` with no `<code>` child,
  which the fence rule skipped — code degraded into per-line escaped plain
  text. Any non-empty `<pre>` is now fenced, and the language tag is also
  harvested from wrapper classes (`highlight-python3` → ` ```python3 `),
  while `highlight-default` is no longer leaked as a language. The skip was
  present in 0.4.7 as well; conversion output is unchanged for `<pre><code>`
  pages.

### Not in this version
- AI polishing (BYO key), multi-format export, additional locales: deferred.
- Pro/commercial changes: none. The payment path is verified separately.

## 0.4.7 — 2026-10-28 (published)
- Three stores live (Chrome / Edge / Firefox), bilingual listing, device UUID
  reporting, permission-minimal MV3 build.
