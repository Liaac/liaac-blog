import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';
import { createIndex, type PagefindIndex } from 'pagefind';

export function checked<T extends { errors: string[] }>(response: T): T {
  if (response.errors.length) throw new Error(response.errors.join('\n'));
  return response;
}

export async function withIndex<T>(build: (index: PagefindIndex) => Promise<T>) {
  const { index } = checked(await createIndex());
  if (!index) throw new Error('Pagefind 未能创建索引。');
  try {
    return await build(index);
  } finally {
    await index.deleteIndex();
  }
}

export const searchIndex: AstroIntegration = {
  name: 'liaac-pagefind',
  hooks: {
    async 'astro:build:done'({ dir, pages, logger }) {
      const articles = pages.filter(page => /^\/?posts\/[^/]+\/?$/.test(page.pathname));
      if (!articles.length) return;

      await withIndex(async index => {
        const { page_count } = checked(await index.addDirectory({
          path: fileURLToPath(dir),
          glob: 'posts/*/index.html',
        }));
        if (page_count !== articles.length) {
          throw new Error(`生成了 ${articles.length} 篇文章，Pagefind 只读取了 ${page_count} 篇。`);
        }
        checked(await index.writeFiles({ outputPath: fileURLToPath(new URL('pagefind/', dir)) }));
        logger.info(`已为 ${page_count} 篇文章生成搜索索引。`);
      });
    },
  },
};
