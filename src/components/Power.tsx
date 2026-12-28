import {useState} from 'react';

export default function Power() {
  const [watts,setWatts]=useState(50);
  const [hours,setHours]=useState(24);
  const [price,setPrice]=useState(0.6);
  const energy=watts*hours*30/1000;
  return <section className="calc my-8 rounded-xl p-5 sm:p-7" aria-label="每月电费估算">
    <h2 className="font-semibold text-lg mb-1">每月电费估算</h2>
    <p className="quiet text-sm">按 30 天、固定电价计算，默认数值仅作演示。</p>
    <label>平均功耗 <b>{watts} W</b>
      <input type="range" min="5" max="300" step="5" value={watts} onChange={e=>setWatts(+e.target.value)} />
    </label>
    <label>每天运行 <b>{hours} 小时</b>
      <input type="range" min="1" max="24" value={hours} onChange={e=>setHours(+e.target.value)} />
    </label>
    <label>每度电价 <b>{price.toFixed(2)} 元</b>
      <input type="range" min="0.2" max="1.8" step="0.01" value={price} onChange={e=>setPrice(+e.target.value)}/>
    </label>
    <output className="mt-5 pt-4 border-t border-line flex flex-wrap gap-3 items-baseline justify-between" aria-live="polite">
      <span>{energy.toFixed(1)} 度 / 月</span><strong className="text-2xl">¥ {Number(energy*price).toFixed(2)} / 月</strong>
    </output>
  </section>;
}
