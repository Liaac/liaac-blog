# 记录的地平线 · LIAAC

*Life is all about choice.*

一个写后端技术、个人项目和生活随笔的中文博客。布局借鉴 [Astro Theme Pure](https://astro-pure.js.org/)，在这个仓库里独立实现。首页以窄栏、山海插画和最近文章为主，归档按年份浏览。

**当前状态**　默认使用[文章目录](src/content/posts/)中的六篇演示文章，可独立开发和构建。也可以通过本地配置读取单独的文章仓库。

如果你打算用它搭建自己的博客，请先选择文章来源，在 [site.ts](src/site.ts) 修改站点地址、站名、署名和介绍，并检查关于页、页脚、图标和分享图。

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
| `npm run test:content` | 用演示和临时文章验证内容隔离、附件、搜索、订阅、站点地图与断链检查 |
| `npm run build` | 在 `dist/` 生成静态站点、搜索索引与订阅文件，自动检查构建产物 |
| `npm run preview` | 本地预览上一次构建的结果 |

## 选择文章来源

**演示模式**　不设置 `LIAAC_CONTENT_DIR`，直接运行 `npm run dev`。Astro 只读取前端的 `src/content/posts/`。

**个人模式**　在前端根目录新建或编辑 `.env.local`。下面假设文章仓库 `liaac-content` 和前端仓库位于同一级目录。路径也可以写成绝对路径。

```dotenv
LIAAC_CONTENT_DIR=../liaac-content
LIAAC_PREVIEW_DRAFTS=false
```

| 文章仓库内的路径 | 用途 |
| --- | --- |
| `posts/<id>.md` | 定稿，参与开发预览和静态构建 |
| `drafts/<id>.md` | 草稿，仅在本机显式开启草稿预览时读取 |
| `assets/<id>/` | 该文章的配图、附件。构建时只输出定稿实际引用的文件 |

改完配置后重启 `npm run dev`。两种模式各自读取一套文章。个人模式下，空的 `posts/` 会让 Astro 在终端提示集合为空，页面显示“暂无文章”。目录不存在则报错。注释掉 `LIAAC_CONTENT_DIR` 并重启即可回到演示模式。`.env.local` 已被 Git 忽略。

**草稿预览**　把 `LIAAC_PREVIEW_DRAFTS` 改为 `true` 后重启开发服务器，仅在本机查看。此时草稿会出现在列表和搜索中，不能用 `--host` 向局域网开放。定稿和草稿不能重名。确认发布时，将文件从 `drafts/` 移到 `posts/`，保留文件名和配图路径。

**静态构建**　`npm run build` 始终排除 `drafts/`，即使本地开启了草稿预览。切换来源后需要重新构建，`npm run preview` 只展示上次生成的文件。发布前请核对内容来源和构建结果。

## 写第一篇文章

在演示目录或外部文章仓库的 `posts/` 中新建 `spring-ai-notes.md`。下面使用虚构的示例内容。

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
- **阅读体验**　两处及以上二级标题会生成可展开的目录。长代码可横向滚动，复制受限时会自动选中代码。点击不带链接的图片可查看原始尺寸，按 Esc 关闭。可选的 `wattageDemo: true` 会在文末加入电费计算器，参见[示例](src/content/posts/electricity.md)。
- **配图与附件**　个人模式可写 `![流程图](../assets/spring-ai-notes/flow.png)` 或 `[下载附件](/assets/spring-ai-notes/sample.pdf)`。使用 Markdown 图片和链接语法，文件放在与文章 ID 同名的目录内。保存文章和更新资源后，开发预览会自动刷新。缺少引用文件时构建会失败。
- **发布范围**　日期只用于展示和排序。未来日期的文章也会生成页面。搜索页只接收文章列表所需的字段，Pagefind 的公开索引仍可包含已发布文章的完整文本。请在私有仓库的 `drafts/` 保存草稿，文章中不要写入凭据或不打算公开的个人信息。

## 订阅、分享和收录

[站点配置](src/site.ts)默认使用 `https://liaac.cn`，按域名根路径部署。页面的规范链接（canonical）、分享地址、RSS 文章链接和站点地图都使用这个地址。本地预览时，可直接在本机网址后加上下列路径查看产物。

- **订阅**　页脚和关于页提供 `/rss.xml`。订阅源按日期倒序列出标题、摘要、分类、日期和文章链接。演示模式有独立标记，开启本机草稿预览也不会把草稿加入订阅。
- **分享**　文章页使用文章标题和摘要，整站共用 [1200 × 630 的山海分享图](public/share.png)。图中包含站名、域名和介绍，修改品牌信息时请一并替换。
- **收录**　`/robots.txt` 指向 `/sitemap-index.xml`。站点地图由构建生成，收录常规页面及文章。搜索页和 404 页标记为 `noindex`。

## 站内搜索

按 `⌘ K` 或 `Ctrl K` 进入搜索。未输入时按日期倒序列出文章，可直接按分类筛选。输入后，浏览器加载 Pagefind，按相关度显示结果。空格分开的关键词须全部命中。中文分词有边界，找不到长句时可试几个独立的关键词。

- **开发**　`npm run dev` 首次搜索时从当前文章的渲染结果在内存中生成索引。无需提前构建。开启草稿预览时，草稿也可在本机搜到。
- **构建**　`npm run build` 在生成文章 HTML 后自动索引标题、摘要、分类和正文，代码块权重较低。索引写入 `dist/pagefind/`，没有文章时跳过。部署或回滚时与页面一起更新。
- **验证**　运行 `npm run preview`，在演示站搜索“平均功耗”“FRP 端口”和“域名”，再试分类筛选。“FRP 功耗”应显示无结果。

## 修改界面和功能

| 想改什么 | 从哪里开始 |
| --- | --- |
| 站点信息、导航、主题切换、搜索快捷键 | [site.ts](src/site.ts) · [Shell.astro](src/layouts/Shell.astro) · [图标](public/sun.svg) |
| 订阅与收录、404、构建检查 | [RSS](src/pages/rss.xml.ts) · [robots.txt](src/pages/robots.txt.ts) · [404](src/pages/404.astro) · [verify-build.ts](src/verify-build.ts) |
| 首页、插画、文章列表 | [index.astro](src/pages/index.astro) · [Seascape.astro](src/components/Seascape.astro) · [Row.astro](src/components/Row.astro) |
| 字体、配色、间距、窄屏适配 | [site.css](src/styles/site.css)，配合组件里的 Tailwind CSS 工具类 |
| 演示与个人模式、开发监听、文章资源 | [post-loader.ts](src/post-loader.ts) · [content-integration.ts](src/content-integration.ts) · [资源路由](src/pages/assets/%5B...path%5D.ts) |
| 文章字段、排序、阅读时长 | [content.config.ts](src/content.config.ts) · [posts.ts](src/posts.ts) |
| 文章详情、目录、下一篇、图片查看 | [文章模板](src/pages/posts/%5Bid%5D.astro) · [ImageViewer.astro](src/components/ImageViewer.astro) |
| 年份归档、项目列表、个人介绍 | [归档](src/pages/archives.astro) · [项目](src/pages/projects.astro) · [关于](src/pages/about.astro) |
| 搜索界面和查询 | [Search.tsx](src/components/Search.tsx) · [search.ts](src/search.ts) |
| Pagefind 索引生成 | [静态构建](src/search-index.ts) · [本地开发](src/pages/pagefind/%5B...file%5D.ts) |
| 文章内的交互工具 | [Power.tsx](src/components/Power.tsx) |
| 构建方式和框架集成 | [astro.config.mjs](astro.config.mjs) · [package.json](package.json) |

Astro 在构建时把 Markdown 和模板生成 HTML。TypeScript 提供类型检查，Tailwind CSS 和普通 CSS 负责布局。React 只在搜索页加载时和电费计算器进入视口时接管对应组件。

## 验证和部署

```sh
npm run check
npm run test:content
npm run build
npm run preview
```

构建期间，`@astrojs/rss` 和 `@astrojs/sitemap` 生成订阅源和站点地图。随后使用 `hast-util-from-html` 解析页面、`fast-xml-parser` 读取 XML，核对文章路由、主要页面、站内链接、章节锚点和引用的静态资源。断链会让构建失败，外部链接不联网检查。

预览时从首页进入一篇文章，检查目录、代码复制、图片、深浅色和手机布局。再试试归档、项目页、中文搜索和分类筛选，访问不存在的地址检查 404。

生产环境按域名根路径部署，只将 `dist/` **里面的文件和目录**放入 1Panel 管理的 OpenResty 静态站点目录。无需常驻 Node 进程。让服务器对不存在的地址返回 `/404.html` 并保留 HTTP 404 状态。正式切换前先在独立目录验证站内链接和静态资源，并保留上一版可回滚的产物。开发服务器和预览服务器只用于本地调试。

## 许可证

本项目采用 [MIT 许可证](LICENSE)。
