# 记录的地平线 · LIAAC

*Life is all about choice.*

一个写后端技术、个人项目和生活随笔的中文博客。布局借鉴 [Astro Theme Pure](https://astro-pure.js.org/)，在这个仓库里独立实现。首页以窄栏、山海插画和最近文章为主，归档按年份浏览。

**当前状态**　可在本地独立开发和构建。[文章目录](src/content/posts/)中的六篇文章及日期均为演示数据。

如果你打算用它搭建自己的博客，请先替换示例文章，检查站名、域名、关于页和页脚信息。

## 本地开发

在仓库根目录执行命令。推荐 Node.js 24 和 npm。使用 nvm 时可先运行 `nvm use` 读取 [.nvmrc](.nvmrc)，本机未安装该版本时运行 `nvm install`。

```sh
npm ci
npm run dev
```

默认访问 [localhost:4321](http://localhost:4321/)。端口被占用时，以终端输出为准。编辑 `src/` 后浏览器会自动刷新，按 `Ctrl+C` 停止服务。

| 命令 | 用途 |
| --- | --- |
| `npm ci` | 首次启动或锁文件变化时，按 `package-lock.json` 重装依赖 |
| `npm run dev` | 启动本地开发服务 |
| `npm run check` | 检查 Astro 模板、内容类型和 TypeScript |
| `npm run test:content` | 用演示文章验证搜索索引和检索结果 |
| `npm run build` | 在 `dist/` 中生成全站静态文件及 Pagefind 搜索索引 |
| `npm run preview` | 本地预览上一次构建的结果 |

## 写第一篇文章

在 `src/content/posts/` 新建 `spring-ai-notes.md`，写入以下内容。

```markdown
---
title: "第一次用 Spring AI 做检索"
date: 2026-12-28
tag: 技术
summary: "从一条检索请求出发，记录索引和查询的过程。"
---

## 为什么做这个实验

先准备几篇公开的文章，看看能不能找回其中的一段话。

## 我观察到的结果

在这里补上实验结果。
```

保存后打开 [本地文章预览](http://localhost:4321/posts/spring-ai-notes/)。这个地址会在创建文件后生效。

- **路径**　文章直接放在该目录下，用小写英文、数字、短横线命名。文件名决定 `/posts/<id>/`，已发布的文章改名时要保留原链接或配置跳转。
- **必填字段**　`title`、`date`、`tag`、`summary`。日期用 `YYYY-MM-DD`，分类单选 `技术`、`项目` 或 `随笔`。标记为 `项目` 会自动出现在项目页。
- **阅读体验**　两处及以上二级标题会生成可展开的目录。代码块支持语法高亮和复制。可选的 `wattageDemo: true` 会在文末加入电费计算器，参见[示例](src/content/posts/electricity.md)。
- **发布范围**　当前没有草稿过滤或定时发布。未来日期的文章也会生成页面。搜索页只接收文章列表所需的字段，Pagefind 的公开索引仍可包含已发布文章的完整文本。未公开的笔记、凭据和个人信息请放在项目之外。

## 站内搜索

按 `⌘ K` 或 `Ctrl K` 进入搜索。未输入时按日期倒序列出文章，可直接按分类筛选。输入后，浏览器加载 Pagefind，按相关度显示结果。空格分开的关键词须全部命中。中文分词有边界，找不到长句时可试几个独立的关键词。

- **开发**　`npm run dev` 首次搜索时从当前文章的渲染结果在内存中生成索引。无需提前构建。
- **构建**　`npm run build` 在生成文章 HTML 后自动索引标题、摘要、分类和正文，代码块权重较低。索引写入 `dist/pagefind/`，没有文章时跳过。部署或回滚时与页面一起更新。
- **验证**　运行 `npm run preview`，在演示站搜索“平均功耗”“FRP 端口”和“域名”，再试分类筛选。“FRP 功耗”应显示无结果。

## 修改界面和功能

| 想改什么 | 从哪里开始 |
| --- | --- |
| 站点标题、导航、主题切换、搜索快捷键 | [Shell.astro](src/layouts/Shell.astro) |
| 首页、插画、文章列表 | [index.astro](src/pages/index.astro) · [Seascape.astro](src/components/Seascape.astro) · [Row.astro](src/components/Row.astro) |
| 字体、配色、间距、窄屏适配 | [site.css](src/styles/site.css)，配合组件里的 Tailwind CSS 工具类 |
| 文章字段、排序、阅读时长 | [content.config.ts](src/content.config.ts) · [posts.ts](src/posts.ts) |
| 文章详情、目录、下一篇 | [文章模板](src/pages/posts/%5Bid%5D.astro) |
| 年份归档、项目列表、个人介绍 | [归档](src/pages/archives.astro) · [项目](src/pages/projects.astro) · [关于](src/pages/about.astro) |
| 搜索界面和查询 | [Search.tsx](src/components/Search.tsx) · [search.ts](src/search.ts) |
| Pagefind 索引生成 | [静态构建](src/search-index.ts) · [本地开发](src/pages/pagefind/%5B...file%5D.ts) |
| 文章内的交互工具 | [Power.tsx](src/components/Power.tsx) |
| 构建方式和框架集成 | [astro.config.mjs](astro.config.mjs) · [package.json](package.json) |

Astro 在构建时把 Markdown 和模板生成 HTML。TypeScript 提供类型检查，Tailwind CSS 和普通 CSS 负责布局。React 只在搜索页加载时和电费计算器进入视口时接管对应组件。

## 验证和部署

```sh
npm run check
npm run build
npm run preview
```

预览时从首页进入一篇文章，检查目录、代码复制、深浅色和手机布局。再试试归档、项目页、中文搜索和分类筛选。当前以类型检查、生产构建与手动验收为主。

生产环境按域名根路径部署，只将 `dist/` **里面的文件和目录**放入 1Panel 管理的 OpenResty 静态站点目录。无需常驻 Node 进程。正式切换前先在独立目录验证旧链接和静态资源，并保留上一版可回滚的产物。开发服务器和预览服务器只用于本地调试。

## 许可证

本项目采用 [MIT 许可证](LICENSE)。
