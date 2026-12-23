# WeMD · 网页/公众号转 Markdown

[![Featured on Product Hunt](https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1302571&theme=light)](https://www.producthunt.com/products/wemd?utm_source=badge-featured&utm_medium=badge)

[English README →](README.md)

> 把任意网页——包括微信公众号文章——一键转换成干净、适合大模型输入的 Markdown，全部在你的浏览器本地完成。0.5.0 新增随扩展打包的离线 GPT tokenizer、精确 token 计数，以及 Pro Context Pack。

**版本 0.5.0** · MV3 · 无账号 · 无遥测 · 仅在激活 Pro 时发生一次 HTTPS 调用

| 浏览器 | 商店 / 安装包状态 | 安装或下载 |
|---|---|---|
| Chrome | 🟡 **0.5.0 审核中** · 线上 0.4.8 | [Chrome 应用商店](https://chromewebstore.google.com/detail/wemd-%C2%B7-page-to-markdown-w/aiijpaddpkdppaabanaafiffoiidamgi) · [GitHub 0.5.0](https://github.com/stwhwing/wemd-extension/releases/tag/v0.5.0) |
| Edge | 🟢 **已上线 0.4.8** · 0.5.0 安装包见 GitHub | [Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/wemd-%C2%B7-page-to-markdown-/genfncfahlncmphhoaoomepbdooeiajj) · [GitHub 0.5.0](https://github.com/stwhwing/wemd-extension/releases/tag/v0.5.0) |
| Firefox | 🟢 **已上线 0.4.8** · 0.5.0 安装包见 GitHub | [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/wemd-page-to-markdown/) · [GitHub 0.5.0](https://github.com/stwhwing/wemd-extension/releases/tag/v0.5.0) |

> Chrome 应用商店 0.5.0 已于 2026-12-23 提交审核；审核通过并手动发布前，Chrome 线上版本仍为 0.4.8。Edge / Firefox 扩展商店当前线上版本为 0.4.8；三端 0.5.0 安装包均已附在 GitHub Release。

## 0.5.0 更新

- **离线 GPT tokenizer**：`gpt-tokenizer@4.1.2` 随扩展打包，在本机计算 `o200k_base` / `cl100k_base` 精确 token 数；仍保留明确标注的 `chars/4` 估算模式。不需要 API key，也不发网络请求；本地 tokenizer 不可用时回退 `chars/4` 并标明是估算。
- **Pro Context Pack**：在批量页勾选当前窗口 2–10 个已打开标签页，自动去重 URL、单页失败隔离，合并为一份带 YAML front-matter、来源索引、可选任务提示与**只警告不截断** token 预算的 Markdown；支持复制或下载 `.md`。Classic Batch 保留 front-matter 模板、图片打包与单文件导出。
- **5 个新本地站点适配器**：YouTube watch（标题 / 频道 / 页面描述正文，**不下载字幕**）、X thread、Reddit post + comments、GitHub 仓库 README、arXiv abs + HTML；加上微信 / 知乎 / 掘金，共 **8 个本地站点适配器**。
- **可复现的 8 页离线基准**：8/8 固定离线样本通过；输出合计 121,568 字符 / 34,215 个 `o200k_base` token。**这是 8 页离线基准，不是 50 页公开基准**，方法与限制见[基准页](https://wemd.zyx.pink/benchmark.html)。
- **权限与隐私边界不变**：仍为 6 项权限（`contextMenus`、`activeTab`、`scripting`、`clipboardWrite`、`downloads`、`storage`）+ 可选 `<all_urls>`；无 `host_permissions`、无遥测、无云端 AI / MCP。token 计数与 Context Pack 拼装全程本地。

## 为什么做它 / Why

大多数"存为 Markdown"工具在**服务端**抓取页面——登录后的文档、付费墙、SPA 空壳、微信公众号的 3 MB JS 壳统统失败。WeMD 在**你的浏览器里、渲染后的真实 DOM 上**转换，并在粘贴前显示 token 数量：

| 页面（0.5.0 离线基准） | 原始 HTML 字符 | Markdown 字符 | Markdown token（`o200k_base`） |
|---|---:|---:|---:|
| YouTube watch（元数据 + 描述；不含字幕） | 1,900,112 | 5,269 | 1,462 |
| X thread | 210,819 | 1,771 | 490 |
| Reddit post + comments | 638,693 | 2,402 | 596 |
| GitHub 仓库 README | 260,505 | 4,311 | 1,244 |
| arXiv HTML 论文 | 312,456 | 83,003 | 23,905 |
| Python 官方教程（通用路径） | 71,456 | 18,757 | 5,154 |
| **全部 8 个固定样本** | — | **121,568** | **34,215** |

*精确 GPT token 数由随扩展打包的 `gpt-tokenizer` 4.1.2 计算（`o200k_base` / `cl100k_base`）；弹窗里的原始页面数字仍为明确标注的 `chars/4` 估算。完整表格、方法与环境限制见[基准页](https://wemd.zyx.pink/benchmark.html) · [`docs/benchmark.html`](docs/benchmark.html)。*

## 功能

**免费版**

- **一键转换**——整页或选中内容；标题、列表、表格、链接与带语言标注的围栏代码块完整保留
- **微信公众号专项提取**——真实标题、公众号名、发布时间、`#js_content` 正文、懒加载 `data-src` 图片修复，并自动清理推广尾与隐藏模板节点
- **8 个本地站点适配器**——微信、知乎、掘金、YouTube watch、X thread、Reddit post + comments、GitHub README、arXiv abs + HTML（不下载字幕）
- **支持 Shadow DOM**——网页组件（Web Components）内渲染的内容同样可提取
- **Token 面板 + 离线 GPT tokenizer**——`o200k_base` / `cl100k_base` 精确计数或明确标注的 `chars/4` 估算，可在弹窗切换
- **发送到 AI**——一键打开 DeepSeek / Kimi / 豆包 / 元宝 / ChatGPT / Claude / Gemini / Perplexity，Markdown 已就绪
- **右键菜单 + 快捷键**——右键下载整页/选区，`Alt+Shift+M` 打开弹窗
- **中英文界面**

**Pro**

- **Context Pack**——把勾选的 2–10 个标签页合并为一份带 YAML front-matter、来源索引、可选任务提示与只警告不截断预算的 Markdown；重复 URL 去重，单页失败隔离；支持复制或下载 `.md`
- **Classic Batch 批量转换**——把当前窗口所有打开的 http(s) 标签页合并为一个 Markdown 文件
- **图片打包**——标签页与图片导出到同一文件夹，图片链接改写为本地相对路径
- **Front-matter 模板**——`{{title}} {{url}} {{site}} {{author}} {{account}} {{date}}` 随每次导出渲染
- **定价**——$3.99/月 · $29/年 · $59 终身买断（早期用户锁定买断价）

## 截图

| | |
|---|---|
| ![Pro Context Pack](docs/screenshots/wemd-0.5.0-1-context-pack.png) | ![离线 GPT tokenizer](docs/screenshots/wemd-0.5.0-2-offline-tokenizer.png) |
| ![8 个本地站点适配器](docs/screenshots/wemd-0.5.0-3-site-adapters.png) | ![发送到 AI](docs/screenshots/wemd-0.5.0-4-send-to-ai.png) |
| ![干净的 Markdown 输出](docs/screenshots/wemd-0.5.0-5-clean-markdown.png) | |

*0.5.0 实拍，Chrome 1280×800，真实扩展界面，非示意图。*

## 隐私

**网页内容永不离开浏览器**，转换本身零网络请求。0.5.0 新增能力同样本地运行：随扩展打包的 GPT tokenizer 在本机计数，Pro Context Pack 只读取你勾选的标签页并在本地拼装 Markdown、计算 token。无账号、无遥测、无统计、无云端；转换结果随弹窗关闭而消失，除非你主动保存。唯一一次联网只发生在你主动激活 Pro 时：发送许可密钥、购买邮箱与本地派生的设备标识（`license_key`、`email`、`device_id`）——绝不发送网页内容、访问网址或浏览历史。

完整政策：[PRIVACY.md](PRIVACY.md) · [隐私政策（网页版）](https://wemd.zyx.pink/privacy.html)

## 从源码安装

```bash
git clone https://github.com/stwhwing/wemd-extension.git
```

1. Chrome/Edge → `chrome://extensions`（或 `edge://extensions`）→ 开启**开发人员模式**
2. **加载解压缩的扩展** → 选择克隆下来的文件夹（仓库根目录，`manifest.json` 所在处）
3. 打开任意网页 → 点 WeMD 图标，或按 `Alt+Shift+M`

## 许可

Copyright (c) 2026 Wing (stwhwing)。**保留所有权利。** 源码公开仅用于安全审计与研究，详见 [LICENSE](LICENSE)。内置第三方库保留各自许可：Mozilla Readability（Apache-2.0）· Turndown（MIT）· gpt-tokenizer 4.1.2（MIT，见 [`shared/vendor/gpt-tokenizer.LICENSE`](shared/vendor/gpt-tokenizer.LICENSE)）。

## 联系

wing@zyx.pink · [GitHub Issues](https://github.com/stwhwing/wemd-extension/issues) · 官网：[wemd.zyx.pink](https://wemd.zyx.pink/)

Agent 侧姊妹项目：[markitdown-skill](https://github.com/stwhwing/markitdown-skill)——同样的「干净 Markdown + 诚实 token 数学」，做成 AI Agent 的 CLI 技能。