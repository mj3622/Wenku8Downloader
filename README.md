<p align="center">
  <img src="resources/icon.png" width="96" alt="轻小说文库下载器图标" />
</p>

<h1 align="center">轻小说文库下载器</h1>

<p align="center">
  把喜欢的轻小说打包带走：发现、找书、书架同步、下载管理与 EPUB 导出，一站式完成
</p>

<p align="center">
  <a href="https://github.com/mj3622/Wenku8Downloader/releases"><img src="https://img.shields.io/github/v/release/mj3622/Wenku8Downloader?label=release" alt="Release" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-green" alt="License" /></a>
  <a href="https://github.com/mj3622/Wenku8Downloader/releases"><img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-blue" alt="Platform" /></a>
</p>

<p align="center">
  <img src="resources/screenshots/discover.png" alt="发现页：热门榜单与新书推荐" width="920" />
</p>

<p align="center"><sub>发现页会集中展示热门榜单、新书推荐与站内排行</sub></p>

## ✨ 这是什么？

**轻小说文库下载器**是一款面向桌面端的轻小说下载工具，用来从[轻小说文库](https://www.wenku8.net/)检索作品，并将小说内容整理导出为 EPUB 文件

它适合想把小说放进阅读器、平板、手机里慢慢看的用户：打开应用，配置账号，搜索作品，选择整本或分卷下载，然后就可以把一本本轻小说收进自己的电子书架

> 请在遵守目标站点规则与版权要求的前提下使用本工具。本项目仅用于个人学习、资料整理与技术交流。

## 🚀 功能亮点

| 功能 | 说明 |
| --- | --- |
| 🔍 灵活找书 | 支持按分类、出版社、状态和标签浏览，也能按小说编号、书名或作者搜索 |
| 🧭 作品发现 | 以封面浏览首页推荐、热门内容、完整排行榜与年度专题，支持分页查看 |
| 📚 原站书架 | 同步收藏、最新章节与书签，对比本地下载版本并提醒作品更新 |
| 📚 EPUB 导出 | 支持整本合并导出，也支持按分卷独立导出 |
| 🖼️ 插图下载 | 可单独提取指定卷插图，封面、彩插、插画都能整理保存 |
| 🧭 登录辅助 | 自动填入已保存的账号和密码，默认选中「保存一年」，由你填写图形验证码并登录 |
| 🐢 智能限流 | 根据服务器响应自动调整下载节奏，降低触发访问限制的概率 |
| 🔁 下载管理 | 批次、任务进度、完成版本、产物打开、取消与中断后重试都集中管理 |
| 🆕 版本检查 | 可在项目介绍页手动检查 GitHub 最新正式版本 |
| 📁 自定义路径 | EPUB 与插图保存到哪里，由你决定 |
| 💻 桌面体验 | 基于 Electron 重写，macOS / Windows 打开即用 |

## 🖼️ 更多界面

### 找书

可以按分类与标签浏览，也可以按书名或作者搜索；下图固定使用“异世界咖啡厅”展示书名搜索结果

<p align="center">
  <img src="resources/screenshots/search-results.png" alt="搜索异世界咖啡厅的书名搜索结果页面" width="920" />
</p>

### 作品详情

作品详情页会展示封面、作者、更新状态、简介与分卷信息，可以加入原站书架，并提供整本、分卷和插图三种下载方式

<p align="center">
  <img src="resources/screenshots/book-detail.png" alt="作品详情、加入书架与下载方式" width="920" />
</p>

### 原站书架

书架页会同步原站收藏、最新章节与书签，并显示作品对应的本地下载状态

<p align="center">
  <img src="resources/screenshots/bookshelf.png" alt="原站书架与本地下载状态" width="920" />
</p>

## 📦 下载安装

前往 [Releases](https://github.com/mj3622/Wenku8Downloader/releases) 下载最新版本：

- **macOS Apple Silicon**：选择 `macOS-arm64.dmg`
- **macOS Intel**：选择 `macOS-x64.dmg`
- **Windows**：选择 `Windows-x64.exe` 便携版

macOS 版本要求为 13 Ventura 或更高版本

### 首次打开

发布包未签名，首次运行时系统可能显示安全提示：

- macOS：打开 `.dmg` 并将应用拖入 `Applications`，然后在 Finder 中右键应用并选择「打开」
- Windows：双击 `.exe` 运行；若出现 SmartScreen 提示，选择「更多信息」→「仍要运行」

## 🧭 使用流程

> **网络提示**　轻小说文库限制日本 IP 访问。如果当前网络或代理使用日本 IP，登录、检索和下载可能失败。请切换到非日本 IP 的网络后重试

1. **登录轻小说文库**<br />
   打开「配置」→「登录」，填写用户名和密码，按 Enter 保存并开始登录。也可以点击输入框外的空白处保存

   如果弹出文库窗口，先按网页提示完成安全验证。出现登录表单时，下载器会自动填入账号和密码并选中「保存一年」。输入图形验证码，点击「登录」。窗口自动关闭、配置页显示「已就绪」后，即可继续

2. **设置下载路径**  
   在「配置」→「下载设置」中选择文件保存位置，留空时会使用系统默认下载目录

3. **发现或查找作品**<br />
   在「发现」页浏览推荐、排行榜与年度专题，或在「找书」页按分类、标签、编号、书名和作者定位目标作品

4. **同步书架或选择下载方式**<br />
   可以在作品详情页加入原站书架，也可以选择整本下载、指定分卷或单独整理插图

5. **查看下载历史**  
   在「下载历史」页查看批次、版本与进度，打开下载产物或取消任务；失败、已取消和已中断的任务都可以重试

登录状态过期时，回到「配置」→「登录」，点击「刷新状态」并按窗口提示操作。实际有效期由文库网站决定

## ❓ 常见问题

遇到登录、网络、检索或下载问题时，请查看[常见问题](docs/FAQ.md)

## 🧪 开发与构建

```bash
git clone https://github.com/mj3622/Wenku8Downloader.git
cd Wenku8Downloader
npm install
npm run dev
```

项目要求 Node.js 22.12 或更高版本。提交改动前可运行：

```bash
npm test
npm run lint
npm run typecheck
npm run build
```

### 自动构建与发布

在 GitHub Actions 中选择 [Build and release desktop app](https://github.com/mj3622/Wenku8Downloader/actions/workflows/release.yml)，点击「Run workflow」并选择 `dev`。验证通过后，可在该次运行的 Artifacts 中下载 Windows 便携包和两份 macOS 镜像。手动运行不会发布版本或更新官网。

正式发布时，先将版本更新合入 `master`，再为 `master` 最新提交推送与根目录 `package.json` 版本一致的 `v主版本.次版本.修订号` 标签。工作流会检查三个安装包的 SHA-256，发布 GitHub Release，再更新官网下载链接。

构建或上传失败时，在原运行记录中重跑失败的任务。工作流会继续使用同一版本的发布草稿，已正式发布的附件会保留。

## 📄 开源许可

本项目基于 MIT License 开源，详情请查看 [LICENSE](LICENSE) 文件
