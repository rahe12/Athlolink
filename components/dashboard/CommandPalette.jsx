"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Building2, GraduationCap, Loader2, Search, User, X } from 'lucide-react';

const ICONS = { athlete: User, academy: Building2, 'scout organization': User, opportunity: GraduationCap };

export default function CommandPalette({ isOpen, onClose, onNavigate }) {
  const router = useRouter();
  const [term, setTerm] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    const value = term.trim();
    if (value.length < 2) { setResults([]); setError(''); setLoading(false); return; }
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true); setError('');
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(value)}`);
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Search failed.');
        if (active) setResults(data.results || []);
      } catch (err) { if (active) { setResults([]); setError(err.message || 'Search failed.'); } }
      finally { if (active) setLoading(false); }
    }, 220);
    return () => { active = false; window.clearTimeout(timer); };
  }, [isOpen, term]);

  useEffect(() => { setSelectedIndex(0); }, [term, results]);
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowDown') { event.preventDefault(); setSelectedIndex((index) => Math.min(index + 1, results.length - 1)); }
      if (event.key === 'ArrowUp') { event.preventDefault(); setSelectedIndex((index) => Math.max(0, index - 1)); }
      if (event.key === 'Enter' && results[selectedIndex]) {
        event.preventDefault();
        const item = results[selectedIndex];
        if (item.section) { onNavigate?.(item.section); router.push(item.href); } else router.push(item.href);
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, onNavigate, results, router, selectedIndex]);

  useEffect(() => { if (!isOpen) setTerm(''); }, [isOpen]);
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-4 pt-20 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-label="Global search" className="flex w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0D1A29] shadow-2xl">
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
          <Search className="text-[#13C978]" size={19} />
          <input autoFocus value={term} onChange={(event) => setTerm(event.target.value)} placeholder="Search athletes, organizations, and opportunities…" className="w-full bg-transparent text-sm font-medium text-white outline-none placeholder:text-white/35" />
          {loading && <Loader2 className="animate-spin text-white/50" size={16} />}
          <button type="button" onClick={onClose} aria-label="Close search" className="rounded p-1 text-white/45 hover:text-white"><X size={17} /></button>
        </div>
        <div className="max-h-96 min-h-24 overflow-y-auto p-2">
          {term.trim().length < 2 ? <p className="p-6 text-center text-xs text-white/45">Enter at least two characters to search live records.</p>
            : error ? <p role="alert" className="p-6 text-center text-xs text-rose-300">{error}</p>
              : !loading && results.length === 0 ? <p className="p-6 text-center text-xs text-white/45">No matching records found.</p>
                : results.map((item, index) => {
                  const Icon = ICONS[item.type] || Search;
                  return <button key={`${item.type}-${item.title}-${index}`} type="button" onMouseEnter={() => setSelectedIndex(index)} onClick={() => { if (item.section) onNavigate?.(item.section); router.push(item.href); onClose(); }} className={`flex w-full items-center justify-between rounded-xl p-3 text-left ${selectedIndex === index ? 'bg-white/10' : 'hover:bg-white/5'}`}>
                    <span className="flex min-w-0 items-center gap-3"><span className="rounded-lg bg-[#13C978]/10 p-2 text-[#13C978]"><Icon size={16} /></span><span className="min-w-0"><span className="block truncate text-xs font-semibold text-white">{item.title}</span><span className="block truncate text-[11px] capitalize text-white/50">{item.type} · {item.subtitle}</span></span></span><ArrowRight size={14} className="ml-3 shrink-0 text-white/40" />
                  </button>;
                })}
        </div>
        <div className="border-t border-white/10 px-5 py-2.5 text-[10px] text-white/40">Live database search · ↑ ↓ navigate · Enter open</div>
      </section>
    </div>
  );
}
