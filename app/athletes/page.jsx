"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import PageShell from "../../components/PageShell";
import { useTheme } from "../../components/ThemeProvider";
import {
  Search,
  SlidersHorizontal,
  Shield,
  Zap,
  ArrowRight,
  Star,
  ChevronDown,
  X,
  Loader2,
  Users,
  Globe,
  RefreshCw,
  UserRound,
  FileCheck2,
  Activity,
  Video,
  GraduationCap,
} from "lucide-react";

const TIER_CONFIG = {
  L4: { label: "Unavailable tier", color: "text-amber-300 border-amber-400/30 bg-amber-400/5", dot: "bg-amber-400" },
  L3: { label: "Unavailable tier", color: "text-amber-300 border-amber-400/30 bg-amber-400/5", dot: "bg-amber-400" },
  L2: { label: "Stats endorsed", color: "text-sky-400 border-sky-400/40 bg-sky-400/10", dot: "bg-sky-400" },
  L1: { label: "Identity reviewed", color: "text-purple-400 border-purple-400/40 bg-purple-400/10", dot: "bg-purple-400" },
  L0: { label: "Profile created", color: "text-white/40 border-white/15 bg-white/5", dot: "bg-white/30" },
};

const POSITIONS = ["All", "PG", "SG", "SF", "PF", "C"];
const TIERS = ["All", "L4", "L3", "L2", "L1", "L0"];
const COUNTRY_NAMES = typeof Intl !== 'undefined' && Intl.DisplayNames ? new Intl.DisplayNames(['en'], { type: 'region' }) : null;

function TierBadge({ tier }) {
  const cfg = TIER_CONFIG[tier] || TIER_CONFIG["L0"];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-black uppercase tracking-widest ${cfg.color}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {tier} · {cfg.label}
    </span>
  );
}

function StatPill({ label, value, dark }) {
  return (
    <div className="text-center">
      <p className={`text-[13px] font-black ${dark ? 'text-white' : 'text-[#0A1A0A]'}`}>{value ?? "—"}</p>
      <p className={`text-[9px] font-bold uppercase tracking-widest ${dark ? 'text-white/40' : 'text-black/45'}`}>{label}</p>
    </div>
  );
}

function AthleteAvatar({ athlete }) {
  const [imageFailed, setImageFailed] = useState(false);
  return (
    <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#1DB954]/25 bg-[#10251D] text-[#1DB954] shadow-inner" role="img" aria-label={`${athlete.full_name || 'Athlete'} profile image`}>
      {athlete.avatar_url && !imageFailed ? (
        <img
          src={athlete.avatar_url}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImageFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <svg aria-hidden="true" viewBox="0 0 48 48" className="h-full w-full p-1.5">
          <circle cx="24" cy="24" r="23" fill="rgba(19,201,120,.08)" />
          <circle cx="24" cy="17" r="8" fill="currentColor" opacity=".82" />
          <path d="M9 41c1.5-9 6.8-13.5 15-13.5S37.5 32 39 41" fill="currentColor" opacity=".82" />
        </svg>
      )}
      {athlete.has_valid_passport && (
        <span className="absolute bottom-0 right-0 flex h-4 w-4 items-center justify-center rounded-full border-2 border-[#0F110F] bg-[#13C978] text-[#07111F]" aria-label="Valid passport recorded">
          <Shield size={8} />
        </span>
      )}
    </div>
  );
}

function AthleteCard({ athlete, dark }) {
  const cardBg = dark
    ? "bg-[#0F110F] border-white/8 hover:border-[#1DB954]/30"
    : "bg-white border-black/6 shadow-sm hover:border-[#1DB954]/30";
  const headColor = dark ? "text-white" : "text-[#0A1A0A]";
  const subColor = dark ? "text-white/40" : "text-black/40";
  const divider = dark ? "border-white/5" : "border-black/5";
  const statBg = dark ? "bg-white/[0.03]" : "bg-black/[0.03]";

  const ppg = athlete.season_ppg ? parseFloat(athlete.season_ppg).toFixed(1) : null;
  const rpg = athlete.season_rpg ? parseFloat(athlete.season_rpg).toFixed(1) : null;
  const apg = athlete.season_apg ? parseFloat(athlete.season_apg).toFixed(1) : null;
  const totalInches = athlete.height_cm ? Math.round(Number(athlete.height_cm) / 2.54) : null;
  const heightFt = totalInches ? `${Math.floor(totalInches / 12)}'${totalInches % 12}"` : null;

  return (
    <Link href={`/athletes/${athlete.public_slug || athlete.athlete_id}`} className="block group">
      <div className={`rounded-2xl border p-5 transition-all duration-300 group-hover:translate-y-[-2px] group-hover:shadow-[0_8px_32px_rgba(29,185,84,0.1)] ${cardBg}`}>
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <AthleteAvatar athlete={athlete} />
            <div>
              <p className={`text-[13px] font-black leading-tight ${headColor}`}>{athlete.full_name}</p>
              <p className={`text-[11px] mt-0.5 ${subColor}`}>
                {athlete.primary_position}{athlete.secondary_position ? ` / ${athlete.secondary_position}` : ""} ·{" "}
                {COUNTRY_NAMES?.of(athlete.nationality_code) || athlete.nationality_code}
                {athlete.organization_city ? ` · ${athlete.organization_city}` : ""}
              </p>
            </div>
          </div>
          <TierBadge tier={athlete.current_trust_tier} />
        </div>

        {/* Headline */}
        {athlete.headline && (
          <p className={`text-xs leading-relaxed mb-4 line-clamp-2 ${subColor}`}>{athlete.headline}</p>
        )}

        {/* Stats strip */}
        {(ppg || rpg || apg || heightFt || athlete.wingspan_cm || athlete.weight_kg) && (
          <div className={`flex items-center justify-around rounded-xl border py-3 mb-4 ${statBg} ${divider}`}>
            {ppg && <StatPill dark={dark} label="PPG" value={ppg} />}
            {rpg && <StatPill dark={dark} label="RPG" value={rpg} />}
            {apg && <StatPill dark={dark} label="APG" value={apg} />}
            {heightFt && <StatPill dark={dark} label="Height" value={heightFt} />}
            {athlete.wingspan_cm && <StatPill dark={dark} label="Wingspan" value={`${athlete.wingspan_cm} cm`} />}
            {athlete.weight_kg && <StatPill dark={dark} label="Weight" value={`${athlete.weight_kg} kg`} />}
          </div>
        )}

        {/* Bottom row */}
        <div className="flex items-center justify-between">
          <span className={`text-[10px] ${subColor}`}>
            {athlete.organization_name || "Independent"}
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#1DB954] group-hover:gap-2 transition-all">
            View Dossier <ArrowRight size={11} />
          </span>
        </div>
      </div>
    </Link>
  );
}

export default function AthletesPage() {
  const { theme } = useTheme();
  const dark = theme === "dark";

  const [athletes, setAthletes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [total, setTotal] = useState(0);
  const [directoryStats, setDirectoryStats] = useState({ total: 0, verified: 0, combine_tested: 0, countries: 0 });
  const [countries, setCountries] = useState([]);

  // Filters
  const [search, setSearch] = useState("");
  const [position, setPosition] = useState("All");
  const [tier, setTier] = useState("All");
  const [country, setCountry] = useState("");
  const [minHeight, setMinHeight] = useState("");
  const [maxHeight, setMaxHeight] = useState("");
  const [hasPassport, setHasPassport] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(0);

  const cardBg = dark ? "bg-[#0F110F] border-white/8" : "bg-white border-black/6 shadow-sm";
  const headColor = dark ? "text-white" : "text-[#0A1A0A]";
  const subColor = dark ? "text-white/50" : "text-black/50";
  const inputBg = dark ? "bg-white/5 border-white/10 text-white placeholder-white/25" : "bg-white border-black/10 text-black placeholder-black/25";
  const selectBg = dark ? "bg-white/5 border-white/10 text-white" : "bg-white border-black/10 text-black";

  const fetchAthletes = useCallback(async (pageNumber = 0, append = false) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("q", search.trim());
      if (position !== "All") params.set("position", position);
      if (tier !== "All") params.set("tier", tier);
      if (country) params.set("country", country);
      if (minHeight) params.set("minHeight", minHeight);
      if (maxHeight) params.set("maxHeight", maxHeight);
      if (hasPassport) params.set("hasPassport", hasPassport);
      params.set("limit", "24");
      params.set("offset", String(pageNumber * 24));

      const res = await fetch(`/api/athletes?${params.toString()}`);
      if (!res.ok) {
        const payload = await res.json();
        throw new Error(payload.error || "Failed to load athletes");
      }
      const data = await res.json();
      setAthletes((current) => append ? [...current, ...(data.athletes || [])] : (data.athletes || []));
      setTotal(data.count || 0);
      setDirectoryStats(data.stats || { total: 0, verified: 0, combine_tested: 0, countries: 0 });
      setCountries(data.countries || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [position, tier, country, minHeight, maxHeight, hasPassport, search]);

  useEffect(() => {
    setPage(0);
    const timer = window.setTimeout(() => fetchAthletes(0, false), search ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [fetchAthletes]);

  const filtered = athletes;

  const resetFilters = () => {
    setSearch("");
    setPosition("All");
    setTier("All");
    setCountry("");
    setMinHeight("");
    setMaxHeight("");
    setHasPassport("");
    setPage(0);
  };

  const hasActiveFilters = position !== "All" || tier !== "All" || country !== "" || minHeight !== "" || maxHeight !== "" || hasPassport !== "" || search.trim() !== "";

  const athleteFeatures = [
    { icon: UserRound, title: "Build your athlete profile", desc: "Share your playing details, story, school, and goals in one recruiter-ready profile.", href: "/dashboard", action: "Manage profile" },
    { icon: Shield, title: "Earn verification", desc: "Progress through the Trust Ladder and show recruiters what has been verified.", href: "/trust", action: "Explore verification" },
    { icon: FileCheck2, title: "Verify your identity", desc: "Submit identity documents through the protected verification flow.", href: "/kyc", action: "Open identity vault" },
    { icon: Activity, title: "Prove your athletic ability", desc: "Record CV Combine drills and add measurable performance evidence to your dossier.", href: "/combine", action: "Explore CV Combine" },
    { icon: Video, title: "Showcase your game", desc: "Add intro and highlight videos so scouts can review your film with your profile.", href: "/dashboard", action: "Add highlights" },
    { icon: GraduationCap, title: "Find scholarships and trials", desc: "Browse opportunities and check the verification level each one requires.", href: "/scholarships", action: "View opportunities" },
  ];

  return (
    <PageShell
      badge="Public athlete directory"
      title={<>Find your next<br /><span className="text-[#1DB954]">basketball prospect.</span></>}
      subtitle="Explore public athlete profiles across the platform. Verification tiers, physical measurements, and performance records appear when they are available."
    >
      {/* Stats bar */}
      <section className={`border-y py-6 ${dark ? "bg-[#0A0A0A] border-white/5" : "bg-white border-black/5"}`}>
        <div className="mx-auto max-w-7xl px-5 lg:px-10">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { icon: Users, label: "Public profiles", value: directoryStats.total },
              { icon: Globe, label: "Countries represented", value: directoryStats.countries },
              { icon: Shield, label: "Profiles at L2+", value: directoryStats.verified },
              { icon: Zap, label: "With combine records", value: directoryStats.combine_tested },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className={`flex items-center gap-3 rounded-xl border p-4 ${dark ? 'border-white/8 bg-white/[0.025]' : 'border-black/8 bg-black/[0.015]'}`}>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1DB954]/10"><Icon size={17} className="text-[#1DB954]" /></div>
                <div><p className={`text-xl font-black ${headColor}`}>{loading && !directoryStats.total ? '—' : Number(value || 0).toLocaleString()}</p><p className={`text-[11px] ${subColor}`}>{label}</p></div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <label className="relative flex-1"><Search size={16} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${subColor}`} /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search athlete, academy, city, or playing style" aria-label="Search athlete directory" className={`w-full rounded-xl border py-3 pl-10 pr-4 text-sm outline-none focus:border-[#1DB954] ${inputBg}`} /></label>
            <button type="button" onClick={() => setShowFilters(v => !v)} aria-expanded={showFilters} className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors ${showFilters ? "border-[#1DB954]/40 bg-[#1DB954]/10 text-[#1DB954]" : dark ? "border-white/15 text-white/65 hover:text-white" : "border-black/15 text-black/65 hover:text-black"}`}><SlidersHorizontal size={16} /> Filters {hasActiveFilters && <span className="rounded-full bg-[#1DB954] px-1.5 py-0.5 text-[10px] font-black text-black">ON</span>}</button>
          </div>
        </div>
      </section>

      {/* Filter panel */}
      {showFilters && (
        <section className={`border-b py-6 ${dark ? "bg-[#0C0C0C] border-white/5" : "bg-[#F4F9F4] border-black/5"}`}>
          <div className="mx-auto max-w-7xl px-5 lg:px-10">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">

              {/* Position */}
              <div className="relative">
                <select
                  value={position}
                  onChange={e => { setPosition(e.target.value); setPage(0); }}
                  className={`w-full appearance-none rounded-xl border px-4 py-2.5 text-sm focus:outline-none focus:border-[#1DB954]/40 transition-colors ${selectBg}`}
                >
                  {POSITIONS.map(p => (
                    <option key={p} value={p}>{p === "All" ? "All Positions" : p}</option>
                  ))}
                </select>
                <ChevronDown size={13} className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 ${subColor}`} />
              </div>

              {/* Trust Tier */}
              <div className="relative">
                <select
                  value={tier}
                  onChange={e => { setTier(e.target.value); setPage(0); }}
                  className={`w-full appearance-none rounded-xl border px-4 py-2.5 text-sm focus:outline-none focus:border-[#1DB954]/40 transition-colors ${selectBg}`}
                >
                  {TIERS.map(t => (
                    <option key={t} value={t}>{t === "All" ? "All Trust Tiers" : `${t} — ${TIER_CONFIG[t]?.label}`}</option>
                  ))}
                </select>
                <ChevronDown size={13} className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 ${subColor}`} />
              </div>

              {/* Country */}
              <div className="relative">
                <select
                  value={country}
                  onChange={e => { setCountry(e.target.value); setPage(0); }}
                  className={`w-full appearance-none rounded-xl border px-4 py-2.5 text-sm focus:outline-none focus:border-[#1DB954]/40 transition-colors ${selectBg}`}
                >
                  <option value="">All countries</option>
                  {countries.map(code => (
                    <option key={code} value={code}>{COUNTRY_NAMES?.of(code) || code}</option>
                  ))}
                </select>
                <ChevronDown size={13} className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 ${subColor}`} />
              </div>

              <label className={`rounded-xl border px-3 py-2 ${dark ? 'border-white/10 bg-white/5' : 'border-black/10 bg-white'}`}><span className={`mb-1 block text-[10px] font-semibold uppercase tracking-wider ${subColor}`}>Height range · cm</span><span className="flex items-center gap-2"><input type="number" min="100" max="250" value={minHeight} onChange={(event) => { setMinHeight(event.target.value); setPage(0); }} aria-label="Minimum height in centimeters" placeholder="Min" className={`w-full bg-transparent text-sm outline-none ${headColor}`} /><span className={subColor}>to</span><input type="number" min="100" max="250" value={maxHeight} onChange={(event) => { setMaxHeight(event.target.value); setPage(0); }} aria-label="Maximum height in centimeters" placeholder="Max" className={`w-full bg-transparent text-sm outline-none ${headColor}`} /></span></label>

              <div className="relative"><select value={hasPassport} onChange={(event) => { setHasPassport(event.target.value); setPage(0); }} aria-label="Filter by passport status" className={`w-full appearance-none rounded-xl border px-4 py-2.5 text-sm focus:outline-none focus:border-[#1DB954]/40 ${selectBg}`}><option value="">Any passport status</option><option value="true">Valid passport recorded</option><option value="false">No valid passport recorded</option></select><ChevronDown size={13} className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 ${subColor}`} /></div>
            </div>

            {hasActiveFilters && (
              <div className="mt-4 flex items-center gap-3">
                <span className={`text-xs ${subColor}`}>{total} matching profile{total !== 1 ? "s" : ""}</span>
                <button onClick={resetFilters} className="inline-flex items-center gap-1 text-xs text-[#1DB954] hover:underline">
                  <X size={11} /> Clear all filters
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Athlete Grid */}
      <section className={`py-14 ${dark ? "bg-[#0A0A0A]" : "bg-[#F4F9F4]"}`}>
        <div className="mx-auto max-w-7xl px-5 lg:px-10">
          {/* Header row */}
          <div className="mb-8 flex items-center justify-between">
            <div>
              <p className="mb-1 text-[11px] font-black uppercase tracking-[0.4em] text-[#1DB954]">Athlete Roster</p>
              <h2 className={`text-2xl font-black tracking-tight ${headColor}`}>
                {loading && !athletes.length ? "Loading profiles…" : `${total.toLocaleString()} athlete${total === 1 ? '' : 's'} found`}
              </h2>
            </div>
            <button
              onClick={() => { setPage(0); fetchAthletes(0, false); }}
              disabled={loading}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition-all ${dark ? "border-white/15 text-white/50 hover:text-white" : "border-black/15 text-black/50 hover:text-black"} disabled:opacity-50`}
            >
              <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>

          {/* Error */}
          {error && (
            <div className={`mb-6 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400`}>
              {error} — <button onClick={fetchAthletes} className="underline">Retry</button>
            </div>
          )}

          {/* Loading skeleton */}
          {loading && !athletes.length && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className={`rounded-2xl border p-5 animate-pulse ${dark ? "bg-[#0F110F] border-white/8" : "bg-white border-black/6"}`}>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="h-11 w-11 rounded-full bg-white/5" />
                    <div className="flex-1">
                      <div className="h-3.5 w-24 rounded bg-white/5 mb-1.5" />
                      <div className="h-2.5 w-16 rounded bg-white/5" />
                    </div>
                  </div>
                  <div className="h-10 rounded-xl bg-white/5 mb-4" />
                  <div className="h-3 w-20 rounded bg-white/5" />
                </div>
              ))}
            </div>
          )}

          {/* Athletes grid */}
          {filtered.length > 0 && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filtered.map(athlete => (
                <AthleteCard key={athlete.athlete_id} athlete={athlete} dark={dark} />
              ))}
            </div>
          )}

          {/* Empty state */}
          {!loading && filtered.length === 0 && !error && (
            <div className="py-20 text-center">
              <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-[#1DB954]/10">
                <Users size={28} className="text-[#1DB954]/50" />
              </div>
              <p className={`text-base font-bold ${headColor}`}>No athletes match your filters</p>
              <p className={`text-sm mt-1 ${subColor}`}>Try broadening your search criteria</p>
              <button onClick={resetFilters} className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#1DB954] px-6 py-2.5 text-xs font-black uppercase tracking-widest text-black hover:bg-[#17a34a] transition-all">
                Clear Filters
              </button>
            </div>
          )}

          {/* Load more */}
          {filtered.length < total && filtered.length > 0 && (
            <div className="mt-10 text-center">
              <button
                onClick={() => { const nextPage = page + 1; setPage(nextPage); fetchAthletes(nextPage, true); }}
                disabled={loading}
                className={`inline-flex items-center gap-2 rounded-xl border px-6 py-3 text-xs font-bold transition-all disabled:opacity-50 ${dark ? "border-white/15 text-white/65 hover:text-white hover:border-white/30" : "border-black/15 text-black/65 hover:text-black"}`}
              >
                {loading ? <><Loader2 size={14} className="animate-spin" /> Loading…</> : <>Load more profiles <ChevronDown size={13} /></>}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* CTA for athletes to sign up */}
      <section className={`py-20 border-t ${dark ? "bg-[#0C0C0C] border-white/5" : "bg-white border-black/5"}`}>
        <div className="mx-auto max-w-7xl px-5 lg:px-10">
          <div className="mx-auto mb-12 max-w-3xl text-center">
            <p className="mb-3 text-[11px] font-black uppercase tracking-[0.4em] text-[#1DB954]">AthloLink for athletes</p>
            <h2 className={`mb-4 text-3xl sm:text-4xl font-black tracking-tighter ${headColor}`}>
              More than a player listing.
            </h2>
            <p className={`text-base leading-relaxed ${subColor}`}>
              Build a trusted profile, add performance proof, share film, and discover opportunities from one athlete account.
            </p>
          </div>
          <div className="mb-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {athleteFeatures.map(({ icon: Icon, title, desc, href, action }) => (
              <Link key={title} href={href} className={`group rounded-2xl border p-6 transition-all hover:-translate-y-1 hover:border-[#1DB954]/35 hover:shadow-[0_8px_32px_rgba(29,185,84,0.08)] ${cardBg}`}>
                <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-[#1DB954]/10 text-[#1DB954]">
                  <Icon size={19} />
                </div>
                <h3 className={`mb-2 text-base font-black ${headColor}`}>{title}</h3>
                <p className={`min-h-[3rem] text-sm leading-relaxed ${subColor}`}>{desc}</p>
                <span className="mt-5 inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-[#1DB954] transition-all group-hover:gap-3">
                  {action} <ArrowRight size={12} />
                </span>
              </Link>
            ))}
          </div>

          <div className="mx-auto max-w-4xl px-5 text-center">
          <div className="mb-6 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1DB954]/15">
            <Star size={24} className="text-[#1DB954]" />
          </div>
          <p className="mb-3 text-[11px] font-black uppercase tracking-[0.4em] text-[#1DB954]">For athletes</p>
          <h2 className={`mb-4 text-3xl sm:text-4xl font-black tracking-tighter ${headColor}`}>
            Put your game on the map.
          </h2>
          <p className={`mb-8 text-base leading-relaxed max-w-xl mx-auto ${subColor}`}>
            Build an athlete profile with your basketball details, performance records, and film so recruiters can review what you choose to share.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link href="/signup" className="inline-flex items-center gap-2 rounded-full bg-[#1DB954] px-8 py-4 text-[11px] font-black uppercase tracking-[0.2em] text-black hover:bg-[#17a34a] transition-all hover:shadow-[0_0_28px_rgba(29,185,84,0.3)]">
              Create Free Profile <ArrowRight size={13} />
            </Link>
            <Link href="/trust" className={`inline-flex items-center gap-2 rounded-full border px-8 py-4 text-[11px] font-black uppercase tracking-[0.2em] transition-all ${dark ? "border-white/15 text-white/60 hover:text-white" : "border-black/15 text-black/60 hover:text-black"}`}>
              View Trust Ladder
            </Link>
          </div>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
