import { lstatSync, readdirSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { glob, type Loader } from 'astro/loaders';

export const postLoader: Loader = {
  name: 'liaac-posts',
  async load(context) {
    const { store, meta, watcher } = context;
    const dir = import.meta.env.LIAAC_CONTENT_DIR?.trim();
    const root = dir ? resolve(dir) : undefined;
    // 只有 astro dev 提供 watcher，构建和类型检查永远不读草稿。
    const preview = !!root && !!watcher && import.meta.env.LIAAC_PREVIEW_DRAFTS === 'true';

    // Astro 会跨次构建缓存同一集合，切换来源时必须丢弃旧条目。
    const source = JSON.stringify([root, preview]);
    if (meta.get('source') !== source) {
      store.clear();
      meta.set('source', source);
    }
    if (!root) {
      return glob({ base: './src/content/posts', pattern: '*.md' }).load(context);
    }

    const folders = preview ? ['posts', 'drafts'] : ['posts'];
    const entries = new Map<string, string>();
    for (const folder of folders) {
      const path = join(root, folder);
      if (!lstatSync(path, { throwIfNoEntry: false })?.isDirectory()) {
        throw new Error(`请检查 LIAAC_CONTENT_DIR，缺少文章目录 ${path}`);
      }
      for (const file of readdirSync(path, { withFileTypes: true })) {
        if (!file.name.endsWith('.md') || file.name.startsWith('.')) continue;
        const id = basename(file.name, '.md');
        if (!file.isFile() || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
          throw new Error(`请使用小写英文、数字和短横线命名 Markdown 文件：${folder}/${file.name}`);
        }
        if (entries.has(id)) throw new Error(`定稿与草稿的文章 ID 重复：${id}`);
        entries.set(id, `${folder}/${file.name}`);
      }
    }

    // 空目录下 glob 会提前返回。显式清理，避免删掉最后一篇时仍显示缓存。
    if (!entries.size) {
      store.clear();
      return;
    }
    for (const [id, cached] of store.entries()) {
      // 草稿移入 posts/ 后正文可能没变，不能继续沿用旧文件路径。
      if (!cached.filePath?.endsWith('/' + entries.get(id))) store.delete(id);
    }
    const loader = glob({
      base: pathToFileURL(root),
      pattern: [...entries.values()],
      generateId: ({ entry }) => basename(entry, '.md'),
    });
    // 外部目录由开发服务器统一监听，涵盖从空仓库新增第一篇的情况。
    await loader.load({ ...context, watcher: undefined });
    for (const [id, entry] of entries) {
      const rendered = store.get(id)?.rendered;
      if (!rendered) throw new Error(`未能读取或渲染文章：${entry}`);
      if (rendered.metadata?.imagePaths?.some(path => !URL.canParse(path))) {
        throw new Error(`${entry} 的本地配图请使用 ../assets/${id}/ 下的文件。`);
      }
    }
  },
};
