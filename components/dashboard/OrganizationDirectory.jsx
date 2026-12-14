"use client";

import { useEffect, useState } from 'react';
import { Building2, CheckCircle2, Loader2, Search } from 'lucide-react';

export default function OrganizationDirectory({ kind, theme }) {
  const dark = theme === 'dark';
  const [term, setTerm] = useState('');
  const [country, setCountry] = useState('');
  const [organizations, setOrganizations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true); setError('');
      try {
        const params = new URLSearchParams({ kind });
        if (term.trim()) params.set('q', term.trim());
        if (country.trim()) params.set('country', country.trim());
        const response = await fetch(`/api/discover/organizations?${params}`);
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Could not load organizations.');
        if (active) setOrganizations(data.organizations || []);
      } catch (err) { if (active) setError(err.message); }
      finally { if (active) setLoading(false); }
    }, 180);
    return () => { active = false; window.clearTimeout(timer); };
  }, [kind, term, country]);

  const title = kind === 'scouts' ? 'Scouting organizations' : 'Basketball academies and clubs';
  const card = dark ? 'border-white/10 bg-white/[0.03]' : 'border-black/10 bg-white';
  return <section className={`rounded-2xl border p-5 sm:p-7 ${dark ? 'border-white/10 bg-[#0B1725]' : 'border-black/10 bg-white'}`}>
    <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div><h2 className="text-lg font-bold text-white">{title}</h2><p className="mt-1 text-sm text-white/50">Browse real organizations listed on AthloLink.</p></div>
      <div className="flex flex-wrap gap-2">
        <label className="relative"><Search size={15} className="absolute left-3 top-3 text-white/35" /><input value={term} onChange={(event) => setTerm(event.target.value)} placeholder="Name or city" aria-label="Search organization name or city" className="w-48 rounded-lg border border-white/10 bg-white/5 py-2.5 pl-9 pr-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-[#13C978]" /></label>
        <input value={country} onChange={(event) => setCountry(event.target.value.toUpperCase().slice(0, 2))} placeholder="Country" aria-label="Filter by two-letter country code" maxLength={2} className="w-24 rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-sm uppercase text-white outline-none placeholder:text-white/35 focus:border-[#13C978]" />
      </div>
    </header>
    {error && <p role="alert" className="rounded-lg bg-red-400/10 p-3 text-sm text-red-300">{error}</p>}
    {loading ? <div className="flex items-center justify-center gap-2 py-12 text-sm text-white/45"><Loader2 size={17} className="animate-spin" /> Searching organizations…</div>
      : organizations.length === 0 ? <div className="rounded-xl border border-dashed border-white/10 py-12 text-center text-sm text-white/45">No {kind === 'scouts' ? 'scouting organizations' : 'academies or clubs'} match those filters.</div>
        : <div className="grid gap-3 md:grid-cols-2">{organizations.map((org) => <article key={org.org_id} className={`flex gap-4 rounded-xl border p-4 ${card}`}>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#13C978]/10 text-[#13C978]">{org.logo_url ? <img src={org.logo_url} alt="" className="h-full w-full object-cover" /> : <Building2 size={21} />}</div>
          <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="truncate text-sm font-semibold text-white">{org.name}</h3>{org.is_accredited && <CheckCircle2 size={14} className="text-[#13C978]" aria-label="Accredited" />}</div><p className="mt-1 text-xs text-white/50">{[org.city, org.country_code, org.org_type.replaceAll('_', ' ')].filter(Boolean).join(' · ')}</p><div className="mt-3 flex gap-4 text-[11px] text-white/55"><span>Trust score {Number(org.trust_score).toFixed(0)}</span>{kind === 'scouts' ? <span>{org.scout_count} listed scout members</span> : <span>{org.athlete_count} roster athletes</span>}</div></div>
        </article>)}</div>}
  </section>;
}
