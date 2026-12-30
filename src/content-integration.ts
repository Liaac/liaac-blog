import { dirname, join, resolve, sep } from 'node:path';
import { unified } from '@astrojs/markdown-remark';
import type { AstroIntegration } from 'astro';
import { visit } from 'unist-util-visit';
import { loadEnv } from 'vite';

// 在 Markdown 编辑器中可相对引用配图，生成网页时统一使用站点路径。
export const articleMarkdown = unified({
  remarkPlugins: [() => (tree) => {
    visit(tree, (node) => {
      if (node.type !== 'image' && node.type !== 'link' && node.type !== 'definition') return;
      if (node.url.startsWith('../assets/')) node.url = node.url.slice(2);
    });
  }],
  rehypePlugins: [() => (tree, file) => {
    // 从实际渲染的链接和图片收集资源，忽略代码示例和未使用的引用定义。
    const assets: string[] = [];
    visit(tree, 'element', ({ tagName, properties }) => {
      if (tagName === 'pre') properties.dataPagefindWeight = '0.5';
      const url = tagName === 'img' ? properties.src : tagName === 'a' ? properties.href : null;
      if (typeof url === 'string' && url.startsWith('/assets/')) {
        assets.push(url.split(/[?#]/, 1)[0].slice('/assets/'.length));
      }
    });
    file.data.astro ??= {};
    file.data.astro.frontmatter = { ...file.data.astro.frontmatter, articleAssets: assets };
  }],
});

export const externalContent: AstroIntegration = {
  name: 'liaac-external-content',
  hooks: {
    'astro:server:setup'({ server, refreshContent, logger }) {
      const env = loadEnv(server.config.mode, server.config.envDir, 'LIAAC_');
      const dir = env.LIAAC_CONTENT_DIR?.trim();
      if (!dir) return;
      const root = resolve(dir);
      const folders = [join(root, 'posts')];
      if (env.LIAAC_PREVIEW_DRAFTS === 'true') {
        const host = server.config.server.host;
        if (host && host !== 'localhost' && host !== '127.0.0.1' && host !== '::1') {
          throw new Error('草稿预览仅限本机，请移除 --host 或关闭 LIAAC_PREVIEW_DRAFTS。');
        }
        folders.push(join(root, 'drafts'));
        logger.info('本机草稿预览已开启，构建时会排除草稿。');
      }
      const assets = join(root, 'assets');
      server.watcher.add([...folders, assets]);
      server.watcher.on('all', async (event, path) => {
        if (event !== 'add' && event !== 'unlink' && event !== 'change') return;
        if (path.startsWith(assets + sep)) {
          server.ws.send({ type: 'full-reload', path: '*' });
        } else if (folders.includes(dirname(path)) && path.endsWith('.md')) {
          try {
            await refreshContent?.({});
          } catch (error) {
            logger.error(String(error));
          }
        }
      });
    },
  },
};
