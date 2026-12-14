"use client";

import { useMemo, useState } from 'react';
import { Activity, HeartPulse, Link2, Plus, TrendingUp } from 'lucide-react';

export default function AthleteGrowthPanel({ entries = [], injuries = [], resources = [], theme = 'dark', onRefresh }) {
  const [kind, setKind] = useState('progress');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const dark = theme === 'dark';
  const card = dark ? 'bg-[#0F110F] border-white/10' : 'bg-white border-black/10 shadow-sm';
  const ink = dark ? 'text-white' : 'text-[#0A1A0A]';
  const muted = dark ? 'text-white/50' : 'text-black/50';
  const input = `w-full rounded-xl border px-3 py-2.5 text-sm outline-none focus:border-[#1DB954] ${dark ? 'bg-black/30 border-white/10 text-white' : 'bg-white border-black/10 text-black'}`;
  const [metric, setMetric] = useState('Points per game');
  const [value, setValue] = useState('');
  const [unit, setUnit] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [bodyArea, setBodyArea] = useState('');
  const [severity, setSeverity] = useState('mild');
  const [details, setDetails] = useState('');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [resourceType, setResourceType] = useState('stats');
  const metrics = useMemo(() => [...new Set(entries.map((item) => item.metric_name))], [entries]);
  const chosenMetric = metrics.includes(metric) ? metric : (metrics[0] || metric);
  const points = entries.filter((item) => item.metric_name === chosenMetric).slice().sort((a,b) => new Date(a.recorded_on)-new Date(b.recorded_on));
  const width = 640, height = 190, pad = 28;
  const values = points.map((item) => Number(item.metric_value));
  const min = Math.min(...values, 0), max = Math.max(...values, 1), range = max-min || 1;
  const polyline = points.map((item,index) => `${pad + (points.length < 2 ? 0 : index*(width-2*pad)/(points.length-1))},${height-pad-((Number(item.metric_value)-min)/range)*(height-2*pad)}`).join(' ');

  async function submit(event) {
    event.preventDefault(); setBusy(true); setMessage('');
    let payload = { type: kind };
    if (kind === 'progress') payload = { ...payload, metricName: metric.trim(), metricValue: Number(value), unit, recordedOn: date };
    if (kind === 'injury') payload = { ...payload, bodyArea, severity, details, occurredOn: date };
    if (kind === 'resource') payload = { ...payload, title, url, resourceType };
    try {
      const response = await fetch('/api/athlete/development', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Could not save entry.');
      setMessage(kind === 'injury' ? 'Injury report sent. Your coach can review it.' : 'Added to your athlete CV.');
      if (kind === 'progress') setValue(''); if (kind === 'injury') { setBodyArea(''); setDetails(''); } if (kind === 'resource') { setTitle(''); setUrl(''); }
      onRefresh?.();
    } catch (error) { setMessage(error.message); } finally { setBusy(false); }
  }

  return <div className="space-y-5">
    <section className={`rounded-3xl border p-5 sm:p-7 ${card}`}>
      <div className="flex flex-wrap items-start justify-between gap-3 mb-5"><div><div className="flex items-center gap-2"><TrendingUp size={18} className="text-[#1DB954]"/><h3 className={`text-lg font-black ${ink}`}>Your improvement over time</h3></div><p className={`mt-1 text-xs ${muted}`}>Track repeatable measures to show scouts how your game is developing.</p></div>
        {metrics.length > 0 && <select aria-label="Graph metric" className={`${input} w-auto`} value={chosenMetric} onChange={(e)=>setMetric(e.target.value)}>{metrics.map(m=><option key={m}>{m}</option>)}</select>}
      </div>
      {points.length > 0 ? <div className="overflow-hidden rounded-2xl border border-white/10 bg-black/10 p-3">
        <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${chosenMetric} progress graph`} className="w-full h-48">
          {[0,1,2,3].map(i=><line key={i} x1={pad} x2={width-pad} y1={pad+i*(height-2*pad)/3} y2={pad+i*(height-2*pad)/3} stroke="currentColor" className="text-white/10" strokeDasharray="4 6"/>)}
          {points.length>1 && <polyline points={polyline} fill="none" stroke="#1DB954" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>}
          {points.map((item,i)=>{const x=pad+(points.length<2?0:i*(width-2*pad)/(points.length-1));const y=height-pad-((Number(item.metric_value)-min)/range)*(height-2*pad);return <g key={item.progress_id}><circle cx={x} cy={y} r="6" fill="#1DB954" stroke="#071007" strokeWidth="3"/><text x={x} y={height-5} textAnchor="middle" fill="currentColor" className="text-white/50" fontSize="10">{new Date(item.recorded_on).toLocaleDateString(undefined,{month:'short',year:'2-digit'})}</text></g>})}
        </svg><p className={`text-xs ${muted}`}>{chosenMetric} · {points.at(-1)?.metric_value} {points.at(-1)?.unit}</p>
      </div> : <div className={`rounded-2xl border border-dashed border-white/15 p-7 text-center ${muted}`}><Activity size={22} className="mx-auto mb-2 text-[#1DB954]"/>Add dated measurements or performance stats to build your graph.</div>}
    </section>

    <section className={`rounded-3xl border p-5 sm:p-7 ${card}`}>
      <div className="flex flex-wrap gap-2 mb-5">{[['progress','Improvement'],['injury','Report an injury'],['resource','Add CV link']].map(([id,label])=><button type="button" key={id} onClick={()=>setKind(id)} className={`rounded-xl px-4 py-2 text-xs font-bold ${kind===id?'bg-[#1DB954] text-black':`border border-white/10 ${muted}`}`}>{label}</button>)}</div>
      <form onSubmit={submit} className="grid sm:grid-cols-2 gap-3">
        {kind==='progress' && <><label className={`text-xs ${muted}`}>Metric name<input required className={`${input} mt-1`} value={metric} onChange={e=>setMetric(e.target.value)} placeholder="e.g. 3-point percentage" list="progress-metrics"/><datalist id="progress-metrics">{['Points per game','Rebounds per game','Assists per game','3-point percentage','Vertical jump','Sprint time','Strength','Other'].map(x=><option key={x}/>)}</datalist></label><label className={`text-xs ${muted}`}>Value<input required type="number" step="0.01" className={`${input} mt-1`} value={value} onChange={e=>setValue(e.target.value)}/></label><label className={`text-xs ${muted}`}>Unit (optional)<input className={`${input} mt-1`} value={unit} onChange={e=>setUnit(e.target.value)} placeholder="cm, %, sec"/></label><label className={`text-xs ${muted}`}>Date<input required type="date" className={`${input} mt-1`} value={date} onChange={e=>setDate(e.target.value)}/></label></>}
        {kind==='injury' && <><label className={`text-xs ${muted}`}>Injured area<input required className={`${input} mt-1`} value={bodyArea} onChange={e=>setBodyArea(e.target.value)} placeholder="e.g. left ankle"/></label><label className={`text-xs ${muted}`}>Severity<select className={`${input} mt-1`} value={severity} onChange={e=>setSeverity(e.target.value)}><option value="mild">Mild</option><option value="moderate">Moderate</option><option value="serious">Serious</option></select></label><label className={`text-xs ${muted}`}>Date<input type="date" className={`${input} mt-1`} value={date} onChange={e=>setDate(e.target.value)}/></label><label className={`text-xs ${muted} sm:col-span-2`}>What happened / support needed<textarea className={`${input} mt-1`} rows="3" value={details} onChange={e=>setDetails(e.target.value)} placeholder="Share what your coach or medical staff should know."/></label></>}
        {kind==='resource' && <><label className={`text-xs ${muted}`}>Link title<input required className={`${input} mt-1`} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Season stats or game film"/></label><label className={`text-xs ${muted}`}>Type<select className={`${input} mt-1`} value={resourceType} onChange={e=>setResourceType(e.target.value)}><option value="stats">Statistics</option><option value="video">Video / Highlights</option><option value="article">Article</option><option value="other">Other</option></select></label><label className={`text-xs ${muted} sm:col-span-2`}>URL<input required type="url" className={`${input} mt-1`} value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://…"/></label></>}
        <div className="sm:col-span-2 flex items-center justify-between gap-3"><p aria-live="polite" className={`text-xs ${muted}`}>{message}{kind==='injury'&&' Injury details are private to you and your care team.'}</p><button disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-[#1DB954] px-4 py-2.5 text-xs font-black text-black disabled:opacity-50"><Plus size={14}/>{busy?'Saving…':kind==='injury'?'Send injury report':'Save to CV'}</button></div>
      </form>
    </section>

    {injuries.length>0&&<section className={`rounded-3xl border p-5 sm:p-7 ${card}`}><h3 className={`mb-4 flex items-center gap-2 text-sm font-black ${ink}`}><HeartPulse size={17} className="text-rose-400"/>Injury reports · private</h3><div className="grid gap-3 sm:grid-cols-2">{injuries.map(item=><article key={item.injury_id} className="rounded-2xl border border-white/10 p-4"><div className="flex justify-between gap-3"><strong className={`text-sm capitalize ${ink}`}>{item.body_area}</strong><span className="text-xs capitalize text-amber-300">{item.status?.replace('_',' ')}</span></div><p className={`mt-1 text-xs capitalize ${muted}`}>{item.severity} · {new Date(item.occurred_on).toLocaleDateString()}</p>{item.details&&<p className={`mt-2 text-xs ${muted}`}>{item.details}</p>}</article>)}</div></section>}

    {resources.length>0&&<section className={`rounded-3xl border p-5 sm:p-7 ${card}`}><h3 className={`mb-4 flex items-center gap-2 text-sm font-black ${ink}`}><Link2 size={17} className="text-[#1DB954]"/>CV links</h3><div className="flex flex-wrap gap-2">{resources.map(item=><a key={item.resource_id} href={item.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-[#1DB954]">{item.title}</a>)}</div></section>}
  </div>;
}
