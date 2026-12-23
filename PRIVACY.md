# Privacy Policy / 隐私政策

**WeMD · Page to Markdown (WeChat-ready)**

_Last updated / 更新: 2026-12-17_

## EN

**Short version: your pages are converted on your own machine and are never uploaded. The only time WeMD talks to a server is when _you_ activate a Pro license — and that request carries no page content.**

### What never leaves your device
- All conversion happens **entirely inside your browser**, on your machine.
- **Page content never leaves your browser.** The extension makes no analytics, telemetry, or tracking requests of any kind.
- **0.5.0 additions run locally too**: the bundled GPT tokenizer (`o200k_base` / `cl100k_base`, gpt-tokenizer 4.1.2) is shipped inside the extension and computes token counts on your machine; the Pro Context Pack reads the tabs you selected, assembles Markdown and counts tokens locally; no page content, URLs, token counts or pack text are uploaded anywhere. No new permissions and no additional data collection were added in 0.5.0.
- No account, no sign-in, no cloud sync, no cloud AI/MCP service, no advertising, no tracking.
- Converted Markdown lives only in memory for as long as the popup is open, until you copy or download it.

### The one outbound request: Pro activation
When — and only when — you type a license key and your purchase email and press **Activate**, WeMD sends one HTTPS POST to `https://zyx.pink/wemd-api/license/activate` with exactly three fields:

| Field | Value | Why |
|---|---|---|
| `license_key` | the key you typed | to verify the purchase |
| `email` | the purchase email you typed | to match the key to its buyer |
| `device_id` | a UUID derived locally from this browser (browser family + platform + UI language + colour depth + this installation's extension ID, hashed with SHA-256) | to count how many devices use the license (the license covers 5 devices) |

- **No page content, no URLs you visited, no browsing history, no clipboard content is ever sent.**
- The `device_id` is **not** a hardware fingerprint: it contains no serial numbers, no MAC addresses, no IMEI, no file paths, and it changes only if the browser family changes.
- The activation response is a signed entitlement token, stored locally (`storage.local`) so Pro keeps working offline.
- Refused/never activated? Nothing is sent. There is no heartbeat, no periodic check-in.

### What the license server retains
- The three fields above, plus the activation timestamp, to enforce the device limit and to answer support questions.
- Retention: kept while the license is active. Ask for deletion at the contact address below and the device record is removed.

### Permissions explained
- `activeTab` + `scripting`: to read and convert the page **you explicitly act on** (popup click / right-click menu / keyboard shortcut). The extension cannot read any page you have not invoked WeMD on.
- `contextMenus`: to provide the right-click "download page / download selection as Markdown" entries.
- `clipboardWrite` / `downloads`: to save the converted Markdown to your clipboard or disk when you click Copy / Download.
- `storage`: to remember your language choice, the "selection only" toggle, the chosen tokenizer mode, the editable front-matter template, a locally derived device ID and the Pro entitlement token locally.
- `optional_host_permissions: <all_urls>`: **optional**, requested at runtime only when you start a Pro batch or Context Pack conversion of several tabs, and revocable at any time. It is never requested at install time.

### Third parties
- Three open-source libraries are bundled locally and run offline: Mozilla **Readability** (Apache-2.0), **Turndown** (MIT) and **gpt-tokenizer 4.1.2** (MIT, `shared/vendor/gpt-tokenizer.LICENSE`).
- When you click one of the "send to AI" buttons, your browser opens that vendor's site. From that moment the vendor's own privacy policy applies; WeMD sends nothing itself.
- No data is sold or shared with anyone else.

Contact: open an issue at the project repository.

## 中文

**一句话版本：你的网页只在本机转换，从不上传。WeMD 唯一一次联网，是你主动激活 Pro 许可时——那次请求不携带任何网页内容。**

### 永远不会离开你设备的东西
- 全部转换**完全在您的浏览器内、您的机器上**完成。
- **网页内容永不离开您的浏览器。** 本扩展不发出任何统计、遥测或追踪请求。
- **0.5.0 新增能力同样本地运行**：随扩展打包的 GPT tokenizer（`o200k_base` / `cl100k_base`，gpt-tokenizer 4.1.2）在本机计算 token；Pro Context Pack 在本地读取您勾选的标签页、拼装 Markdown 并计数；网页内容、URL、token 计数或 pack 文本都不会上传。0.5.0 未新增权限，也未新增数据收集。
- 无账号、无登录、无云同步、无云端 AI / MCP 服务、无广告、无跟踪。
- 转换出的 Markdown 仅存在于内存中，弹窗关闭即消失，除非您主动复制或下载。

### 唯一的外发请求：Pro 激活
仅在您填入许可证密钥与购买邮箱并点击**激活**时，WeMD 会向 `https://zyx.pink/wemd-api/license/activate` 发送一次 HTTPS POST，字段恰好三个：

| 字段 | 内容 | 用途 |
|---|---|---|
| `license_key` | 您填写的密钥 | 校验购买 |
| `email` | 您填写的购买邮箱 | 把密钥和买家对应起来 |
| `device_id` | 在本机派生的 UUID（浏览器家族 + 平台 + 界面语言 + 色深 + 本次安装的扩展 ID，经 SHA-256 哈希） | 统计一台许可用了几台设备（一份许可覆盖 5 台） |

- **不发送网页内容、不发送访问过的网址、不发送浏览历史、不发送剪贴板内容。**
- `device_id` **不是**硬件指纹：不含序列号、MAC 地址、IMEI、文件路径；只有浏览器家族变化时才会变。
- 激活返回一个签名凭证，本地（`storage.local`）保存，因此 Pro 离线也能用。
- 没有激活过？那就什么都没发。没有心跳、没有定期回连。

### 许可服务器留存什么
- 上述三个字段与激活时间，用于执行设备位上限、以及回答客服问题。
- 留存期：许可有效期内保留。按下面联系方式申请删除，即删除该设备记录。

### 权限说明
- `activeTab` + `scripting`：仅用于读取并转换**您通过 WeMD 主动操作**的页面（点击弹窗 / 右键菜单 / 快捷键）。您未调用 WeMD 的页面，扩展无法读取。
- `contextMenus`：提供右键"下载整页为 Markdown / 下载选中内容为 Markdown"两项。
- `clipboardWrite` / `downloads`：在您点击复制 / 下载时，把结果写入剪贴板或磁盘。
- `storage`：在本地记住语言选择、"仅转换选中内容"开关、所选 tokenizer 模式、可编辑的 front-matter 模板、本机派生的设备标识以及 Pro 凭证。
- `optional_host_permissions: <all_urls>`：**可选权限**，仅当您主动发起「多标签批量转换」或 Context Pack 时才在运行时申请，可随时撤销；安装时不会申请。

### 第三方
- 三个开源库本地打包、离线运行：Mozilla **Readability**（Apache-2.0）、**Turndown**（MIT）、**gpt-tokenizer 4.1.2**（MIT，见 `shared/vendor/gpt-tokenizer.LICENSE`）。
- 点击"发送到 AI"按钮时，由您的浏览器打开对应厂商站点，此后适用该厂商的隐私政策；WeMD 自身不发送任何内容。
- 不出售、不向任何其他方共享数据。

联系：在项目仓库提交 Issue。
