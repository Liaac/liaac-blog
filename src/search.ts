import type { Item } from './posts';

interface Hit {
  data(): Promise<{ url: string; content: string }>;
}

interface Pagefind {
  search(query: string, options: { filters?: { tag: string } }): Promise<{ results: Hit[] }>;
}

export interface SearchPage {
  rows: Item[];
  more: boolean;
}

export function keywords(query: string) {
  return query.replace(/^"(.+)"$/, '$1').toLowerCase().split(/\s+/).filter(Boolean);
}

// 标题或摘要已能解释命中时，保留原摘要。否则展示正文命中处的上下文。
function snippet(post: Item, content: string, words: string[]) {
  const intro = [post.title, post.summary, post.tag].join(' ').toLowerCase();
  const word = words.find(word => !intro.includes(word));
  if (!word) return post.summary;
  const summaryStart = content.indexOf(post.summary);
  const body = summaryStart < 0 ? content : content.slice(summaryStart + post.summary.length).trim();
  const at = body.toLowerCase().indexOf(word);
  if (at < 0) return post.summary;
  const start = Math.max(0, at - 20);
  const end = at + word.length + 36;
  return (start ? '…' : '') + body.slice(start, end) + (end < body.length ? '…' : '');
}

async function loadPagefind(): Promise<Pagefind> {
  const script = '/pagefind/pagefind.js';
  return import(/* @vite-ignore */ script);
}

// 按相关度分批加载候选片段。翻页时继续使用上次检索的结果。
export async function* searchArticles(
  posts: Item[], query: string, category: string, signal: AbortSignal, load = loadPagefind,
) {
  const pagefind = await load();
  signal.throwIfAborted();
  const options = category === '全部' ? {} : { filters: { tag: category } };
  const { results } = await pagefind.search(query, options);
  const byUrl = new Map(posts.map(post => [post.url, post]));
  const words = keywords(query);
  const rows: Item[] = [];
  const pageSize = 10;
  let displayed = 0;

  for (let i = 0; i < results.length; i += pageSize) {
    signal.throwIfAborted();
    const batch = await Promise.all(results.slice(i, i + pageSize).map(hit => hit.data()));
    signal.throwIfAborted();
    for (const { url, content } of batch) {
      // 分词可能把“下一篇”匹配到分散的“下”和“一篇”。只核对命中页，保留空格分隔的 AND 语义。
      const text = content.toLowerCase();
      if (!words.every(word => text.includes(word))) continue;
      const post = byUrl.get(url);
      if (!post) throw new Error('搜索索引与文章列表不一致。');
      rows.push({ ...post, summary: snippet(post, content, words) });
    }
    if (rows.length - displayed >= pageSize && i + pageSize < results.length) {
      displayed = rows.length;
      yield { rows: [...rows], more: true };
    }
  }
  yield { rows, more: false };
}
