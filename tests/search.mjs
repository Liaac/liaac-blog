import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { searchArticles } from '../src/search.ts';

// 使用构建出的 Pagefind JS 和 WASM。模拟页面语言，直接从测试目录读取索引，无需启动服务器。
export async function checkSearch(out, ids, cases) {
  const entry = pathToFileURL(join(out, 'pagefind/pagefind.js'));
  const pagefind = await import(entry.href + '?site=' + ids.length);
  const fetch = globalThis.fetch;
  globalThis.document = { querySelector: () => ({ getAttribute: () => 'zh-CN' }) };
  globalThis.fetch = async url => new Response(readFileSync(new URL(url)));
  try {
    await pagefind.options({ baseUrl: '/' });
    const { results } = await pagefind.search(null);
    const pages = await Promise.all(results.map(hit => hit.data()));
    const urls = list => list.map(id => '/posts/' + id + '/').sort();
    assert.deepEqual(pages.map(page => page.url).sort(), urls(ids));
    for (const { content } of pages) {
      assert.doesNotMatch(content, /草稿标记|下一篇|文章目录|全部文章|## 先看本机|\[配图\]\(/);
    }
    const posts = pages.map(({ url, meta, filters }) => ({
      url, title: meta.title, tag: filters.tag[0], summary: '',
    }));
    for (const [query, expected, category = '全部'] of cases) {
      const { signal } = new AbortController();
      const matches = searchArticles(posts, query, category, signal, async () => pagefind);
      const { value: { rows, more } } = await matches.next();
      assert.equal(more, false);
      assert.deepEqual(rows.map(row => row.url).sort(), urls(expected), `${category} · ${query}`);
    }
  } finally {
    await pagefind.destroy();
    globalThis.fetch = fetch;
    delete globalThis.document;
  }
}
