import { readFile, realpath } from 'node:fs/promises';
import { join } from 'node:path';
import type { APIRoute } from 'astro';
import { lookup } from 'mrmime';
import { getPosts } from '../../posts';

// 静态路由只为当前文章引用的文件生成，不向开发服务器开放整个私有仓库。
export async function getStaticPaths() {
  const dir = import.meta.env.LIAAC_CONTENT_DIR?.trim();
  if (!dir) return [];
  const root = await realpath(dir);
  const paths = [];
  for (const post of await getPosts()) {
    const metadata = post.rendered?.metadata?.frontmatter as { articleAssets: string[] };
    const references = metadata.articleAssets;
    for (const path of new Set(references.map(decodeURIComponent))) {
      const parts = path.split('/');
      if (parts[0] !== post.id || parts.length < 2 || /[\\\0]|\.md$/i.test(path)
        || parts.some(part => !part || part.startsWith('.'))) {
        throw new Error(`文章资源须位于 assets/${post.id}/ 下：${path}`);
      }
      paths.push({ params: { path }, props: { file: join(root, 'assets', path) } });
    }
  }
  return paths;
}

export const GET: APIRoute = async ({ props }) => {
  const file: string = props.file;
  if (await realpath(file) !== file) throw new Error(`文章资源不能是符号链接：${file}`);
  return new Response(await readFile(file), {
    headers: { 'Content-Type': lookup(file) ?? 'application/octet-stream' },
  });
};
