"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Loader2, Search, UserRound } from 'lucide-react';

export default function AthleteDirectory({ theme }) {
  const [term, setTerm] = useState('');
  const [country, setCountry] = useState('');
  const [position, setPosition] = useState('');
  const [offset, setOffset] = useState(0);
  const [athletes, setAthletes] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true); setError('');
      try {
        const params = new URLSearchParams({ limit: '24', offset: String(offset) });
        if (term.trim()) params.set('q', term.trim());
        if (country.trim()) params.set('country', country.trim().toUpperCase());
        if (position) params.set('position', position);
        const response = await fetch(`/api/scout/discover?${params}`);
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Could not load athletes.');
        if (active) { setAthletes(data.athletes || []); setTotal(data.total || 0); }
      } catch (err) { if (active) setError(err.message); }
      finally { if (active) setLoading(false); }
    }, 180);
    return () => { active = false; window.clearTimeout(timer); };
  }, [term, country, position, offset]);
  const dark = theme === 'dark';
  return <section className={`rounded-2xl border p-5 sm:p-7 ${dark ? 'border-white/10 bg-[#0B1725]' : 'border-black/10 bg-white'}`}>
    <header className="mb-5 flex flex-wrap items-end justify-between gap-4"><div><h2 className="text-lg font-bold text-white">Discover athletes</h2><p className="mt-1 text-sm text-white/50">Search athletes who have a discoverable profile.</p></div>
      <div className="flex flex-wrap gap-2"><label className="relative"><Search size={15} className="absolute left-3 top-3 text-white/35" /><input value={term} onChange={(event) => { setOffset(0); setTerm(event.target.value); }} placeholder="Name, club, or headline" aria-label="Search athletes" className="w-52 rounded-lg border border-white/10 bg-white/5 py-2.5 pl-9 pr-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-[#13C978]" /></label>
        <input value={country} onChange={(event) => { setOffset(0); setCountry(event.target.value.slice(0, 2)); }} placeholder="Country" aria-label="Filter country code" maxLength={2} className="w-24 rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-sm uppercase text-white outline-none placeholder:text-white/35 focus:border-[#13C978]" />
        <select value={position} onChange={(event) => { setOffset(0); setPosition(event.target.value); }} aria-label="Filter position" className="rounded-lg border border-white/10 bg-[#0B1725] px-3 py-2.5 text-sm text-white"><option value="">All positions</option>{['PG','SG','SF','PF','C'].map((item) => <option key={item}>{item}</option>)}</select></div>
    </header>
    {error && <p role="alert" className="rounded-lg bg-red-400/10 p-3 text-sm text-red-300">{error}</p>}
    {loading ? <div className="flex items-center justify-center gap-2 py-12 text-sm text-white/45"><Loader2 size={17} className="animate-spin" /> Loading discoverable profiles…</div>
      : athletes.length === 0 ? <div className="rounded-xl border border-dashed border-white/10 py-12 text-center text-sm text-white/45">No discoverable athletes match those filters.</div>
        : <><div className="grid gap-3 md:grid-cols-2">{athletes.map((athlete) => <article key={athlete.athlete_id} className="flex gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/10 text-white/50">{athlete.avatar_url ? <img src={athlete.avatar_url} alt="" className="h-full w-full object-cover" /> : <UserRound size={20} />}</span>
          <div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-2"><Link href={`/athletes/${athlete.public_slug}`} className="truncate text-sm font-semibold text-white hover:text-[#13C978]">{athlete.full_name}</Link><span className="shrink-0 rounded-full bg-[#13C978]/10 px-2 py-0.5 text-[10px] font-bold text-[#13C978]">{athlete.current_trust_tier}</span></div><p className="mt-1 truncate text-xs text-white/50">{[athlete.primary_position, athlete.secondary_position, athlete.organization_name, athlete.nationality_code].filter(Boolean).join(' · ')}</p><div className="mt-2 flex flex-wrap gap-x-3 text-[10px] text-white/55"><span>{athlete.height_cm ? `${athlete.height_cm} cm` : 'Height not listed'}</span><span>Profile {athlete.profile_completion}%</span>{athlete.vertical_jump_value && <span>Vertical {athlete.vertical_jump_value} {athlete.vertical_jump_unit}</span>}</div></div>
        </article>)}</div><footer className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-xs text-white/50"><span>{offset + 1}–{Math.min(offset + athletes.length, total)} of {total}</span><div className="flex gap-2"><button type="button" onClick={() => setOffset(Math.max(0, offset - 24))} disabled={offset === 0} className="rounded-lg border border-white/10 p-2 disabled:opacity-30" aria-label="Previous page"><ChevronLeft size={15} /></button><button type="button" onClick={() => setOffset(offset + 24)} disabled={offset + 24 >= total} className="rounded-lg border border-white/10 p-2 disabled:opacity-30" aria-label="Next page"><ChevronRight size={15} /></button></div></footer></>}
  </section>;
}
