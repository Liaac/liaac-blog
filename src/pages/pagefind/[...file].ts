import type { APIRoute } from 'astro';
import { escapeHTML } from 'astro/runtime/server/escape.js';
import { lookup } from 'mrmime';
import { getPosts, toItem } from '../../posts';
import { checked, withIndex } from '../../search-index';

// dev 没有 dist。让 Astro 缓存本次内容的索引文件，草稿预览也只留在内存里。
export async function getStaticPaths() {
  if (!import.meta.env.DEV) return [];
  const posts = await getPosts();
  if (!posts.length) return [];
  return withIndex(async index => {
    for (const post of posts) {
      const { url, title, summary, tag } = toItem(post);
      checked(await index.addHTMLFile({
        url,
        content: `<html lang="zh-CN"><body>
          <h1 data-pagefind-body>${escapeHTML(title)}</h1>
          <div data-pagefind-body data-pagefind-index-attrs="data-tag, data-summary"
            data-pagefind-filter="tag[data-tag]" data-tag="${tag}" data-summary="${escapeHTML(summary)}">
            ${post.rendered?.html ?? ''}
          </div>
          </body></html>`,
      }));
    }
    const { files } = checked(await index.getFiles());
    return files.map(({ path, content }) => ({ params: { file: path }, props: { content } }));
  });
}

export const GET: APIRoute = ({ params, props }) => new Response(props.content, {
  headers: {
    'Content-Type': lookup(params.file!) ?? 'application/octet-stream',
    'Cache-Control': 'no-store',
  },
});
