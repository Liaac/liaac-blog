import {useState} from 'react';
import type {Item} from '../posts';

export default function Search({posts}: {posts:Item[]}) {
  const [query,setQuery]=useState('');
  const [category,setCategory]=useState('全部');
  const words=query.trim().toLowerCase().split(/\s+/);
  const matches=posts.filter(p=>{
    const text=[p.title,p.summary,p.text,p.tag].join(' ').toLowerCase();
    return (category==='全部'||category===p.tag) && words.every(w=>text.includes(w));
  });
  return <section>
    <input id="query" type="search" className="w-full p-3 border border-line rounded-lg text-base" aria-label="搜索文章"
      placeholder="搜索标题和正文，试试「电费」或「FRP」" autoFocus value={query} onChange={e=>setQuery(e.target.value)} />
    <div className="flex items-center gap-1 mt-4 mb-3 flex-wrap">
      {['全部',...new Set(posts.map(p=>p.tag))].map(t=><button key={t} className="chip" aria-pressed={t===category}
        onClick={()=>setCategory(t)}>{t}</button>)}
      <span className="ml-auto quiet text-sm" aria-live="polite">{matches.length} 篇</span>
    </div>
    {matches.map(p=><a href={'/posts/'+p.id+'/'} className="postrow" key={p.id}>
      <time>{p.date.replaceAll('-','.')}</time><div><h3>{p.title}</h3><p>{p.summary}</p></div><span className="topic">{p.tag}</span>
    </a>)}
    {matches.length===0 && <p className="quiet mt-10">没有匹配的文章，换个词或试试其他分类。</p>}
  </section>;
}
