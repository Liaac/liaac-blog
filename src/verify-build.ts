import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';
import { XMLParser } from 'fast-xml-parser';
import { fromHtml } from 'hast-util-from-html';
import { visit } from 'unist-util-visit';
import { site } from './site';

// 始终按列表读取，兼容只有一篇定稿或一个站点地图分片的情况。
const xml = new XMLParser({ isArray: name => ['item', 'sitemap', 'url'].includes(name) });
const origin = new URL(site.url).origin;
const absolute = (path: string) => new URL(path, origin).href;

// 放在 Pagefind 和 Sitemap 后执行。只核对本次构建目录，不向外部网站发送请求。
export const verifyBuild: AstroIntegration = {
  name: 'liaac-verify',
  hooks: {
    'astro:build:done'({ dir, pages, logger }) {
      const root = fileURLToPath(dir);
      const files = new Set(readdirSync(root, { recursive: true, withFileTypes: true })
        .filter(entry => entry.isFile())
        .map(entry => '/' + relative(root, join(entry.parentPath, entry.name)).split(sep).join('/')));
      const read = (path: string) => readFileSync(join(root, path), 'utf8');
      for (const path of files) assert(!/\.md$/i.test(path), '产物包含 Markdown 源文件：' + path);
      const posts = pages.map(page => '/' + page.pathname.replace(/^\//, ''))
        .filter(path => /^\/posts\/[^/]+\/?$/.test(path))
        .map(path => path.replace(/\/?$/, '/'));
      const routes = [...files].filter(path => path.endsWith('/index.html') && !path.startsWith('/assets/'))
        .map(path => path.slice(0, -'index.html'.length));
      const published = routes.filter(path => path !== '/search/');
      assert.deepEqual(routes.filter(path => path.startsWith('/posts/')).sort(), posts.sort(), '文章页面与路由不一致');
      for (const path of ['/', '/archives/', '/projects/', '/about/', '/search/']) {
        assert(routes.includes(path), '缺少页面：' + path);
      }
      const ids = new Map<string, Set<string>>();
      const links: { from: string; url: URL }[] = [];
      for (const path of [...routes, '/404.html']) {
        const file = path.endsWith('/') ? path + 'index.html' : path;
        assert(files.has(file), '缺少页面：' + file);
        const anchors = new Set<string>();
        ids.set(file, anchors);
        visit(fromHtml(read(file)), 'element', ({ properties }) => {
          if (typeof properties.id === 'string') anchors.add(properties.id);
          for (const key of ['href', 'src', 'poster', 'component-url', 'renderer-url']) {
            const value = properties[key];
            if (typeof value !== 'string') continue;
            const url = new URL(value, absolute(path));
            if (url.origin === origin) links.push({ from: path, url });
          }
        });
      }

      // 所有页面收集完再查锚点，允许文章链接到另一篇的章节。
      for (const { from, url } of links) {
        const path = decodeURIComponent(url.pathname);
        const file = files.has(path) ? path : path.replace(/\/?$/, '/index.html');
        assert(files.has(file), `站内链接或资源不存在：${from} → ${path}`);
        const anchors = ids.get(file);
        if (url.hash && anchors && url.hash.toLowerCase() !== '#top') {
          const id = decodeURIComponent(url.hash.slice(1));
          assert(anchors.has(id), `锚点不存在：${from} → ${path}#${id}`);
        }
      }

      const feed = xml.parse(read('/rss.xml')).rss.channel;
      const entries: { link: string }[] = feed.item ?? [];
      assert.deepEqual(entries.map(item => item.link).sort(), posts.map(absolute).sort(), 'RSS 与文章列表不一致');
      const index = xml.parse(read('/sitemap-index.xml')).sitemapindex;
      const locations: string[] = [];
      for (const { loc } of index.sitemap) {
        const url = new URL(loc);
        assert(url.origin === origin && files.has(url.pathname), '站点地图文件不存在：' + loc);
        const { urlset } = xml.parse(read(url.pathname));
        for (const entry of urlset.url) locations.push(entry.loc);
      }
      assert.deepEqual(locations.sort(), published.map(absolute).sort(), '站点地图与公开页面不一致');
      for (const path of ['/robots.txt', '/share.png', ...(posts.length ? ['/pagefind/pagefind.js'] : [])]) {
        assert(files.has(path), '缺少静态文件：' + path);
      }
      logger.info(`已核对 ${posts.length} 篇文章、订阅源、站点地图及 ${links.length} 条站内引用。`);
    },
  },
};
