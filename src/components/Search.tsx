import { useEffect, useRef, useState } from 'react';
import type { Item } from '../posts';
import { keywords, searchArticles, type SearchPage } from '../search';

function highlight(text: string, words: string[]) {
  if (!words.length) return text;
  const escaped = words.map(word => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return text.split(new RegExp('(' + escaped.join('|') + ')', 'gi'))
    .map((part, i) => i % 2 ? <mark key={i}>{part}</mark> : part);
}

export default function Search({ posts }: { posts: Item[] }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('全部');
  const composing = useRef(false);
  const [page, setPage] = useState<SearchPage | 'loading' | 'error'>('loading');
  const [busy, setBusy] = useState(false);
  const next = useRef<() => void>(null);
  const searching = !!query && posts.length > 0;

  useEffect(() => {
    if (!searching) return;
    const controller = new AbortController();
    const { signal } = controller;
    const pages = searchArticles(posts, query, category, signal);
    async function load() {
      setBusy(true);
      try {
        const { value } = await pages.next();
        if (value && !signal.aborted) setPage(value);
      } catch (error) {
        if (!signal.aborted) {
          console.error(error);
          setPage('error');
        }
      } finally {
        if (!signal.aborted) setBusy(false);
      }
    }
    next.current = load;
    setPage('loading');
    const timer = window.setTimeout(load, 180);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searching, query, category, posts]);

  const words = keywords(query);
  const result = searching ? page : {
    rows: posts.filter(post => category === '全部' || category === post.tag), more: false,
  };
  return <section>
    <input id="query" type="search" className="w-full p-3 border border-line rounded-lg text-base" aria-label="搜索文章"
      placeholder="搜索标题和正文，试试「电费」或「FRP」" autoFocus
      onCompositionStart={() => { composing.current = true; }}
      onCompositionEnd={e => { composing.current = false; setQuery(e.currentTarget.value.trim()); }}
      onChange={e => { if (!composing.current) setQuery(e.currentTarget.value.trim()); }} />
    <div className="flex items-center gap-1 mt-4 mb-3 flex-wrap">
      {['全部', ...new Set(posts.map(p => p.tag))].map(t => <button key={t} className="chip" aria-pressed={t === category}
        onClick={() => setCategory(t)}>{t}</button>)}
      <span className="ml-auto quiet text-sm" aria-live="polite">
        {result === 'loading' ? '搜索中…' : result === 'error' ? '搜索失败' :
          (result.more ? '已显示 ' : '') + result.rows.length + ' 篇'}
      </span>
    </div>
    {result === 'error' && <p className="quiet mt-10">暂时无法加载搜索数据，请刷新重试，或浏览<a href="/archives/">文章归档</a>。</p>}
    {typeof result === 'object' && <>
      {result.rows.map(p => <a href={p.url} className="postrow" key={p.url}>
        <time>{p.date.replaceAll('-', '.')}</time><div className="min-w-0 wrap-anywhere">
          <h3>{highlight(p.title, words)}</h3><p>{highlight(p.summary, words)}</p>
        </div><span className="topic">{highlight(p.tag, words)}</span>
      </a>)}
      {result.rows.length === 0 && <p className="quiet mt-10">没有匹配的文章，换个词或试试其他分类。</p>}
      {result.more && <button className="chip mt-4" disabled={busy} onClick={() => next.current?.()}>{busy ? '加载中…' : '显示更多'}</button>}
    </>}
  </section>;
}
