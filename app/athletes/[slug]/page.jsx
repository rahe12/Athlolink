"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Navbar from "../../../components/Navbar";
import { useTheme } from "../../../components/ThemeProvider";
import { useAuth } from "../../../components/AuthProvider";
import {
  ShieldCheck,
  Shield,
  Ruler,
  Weight,
  ArrowRight,
  ExternalLink,
  Copy,
  Check,
  Trophy,
  Video,
  Activity,
  Star,
  MapPin,
  Calendar,
  BookOpen,
  Zap,
  TrendingUp,
  Users,
  Globe,
  Eye,
  Download,
  Bookmark,
  Play,
  AlertCircle,
  Loader2,
  CheckCircle2,
  QrCode,
  FileBadge,
  FileCheck2,
  Gauge,
} from "lucide-react";

// ─── Trust Tier configuration ──────────────────────────────────────────────
const TIER_CONFIG = {
  L4: {
    label: "Unavailable tier",
    color: "text-amber-300 border-amber-400/30 bg-amber-400/5",
    dot: "bg-amber-400",
    glow: "rgba(251,191,36,0.15)",
    desc: "This tier is not available; automated combine and biometric verification are not configured.",
  },
  L3: {
    label: "Unavailable tier",
    color: "text-amber-300 border-amber-400/30 bg-amber-400/5",
    dot: "bg-[#1DB954]",
    glow: "rgba(29,185,84,0.15)",
    desc: "This tier is not available; local OCR assists review while biometric verification is not configured.",
  },
  L2: {
    label: "Stats endorsed",
    color: "text-sky-400 border-sky-400/40 bg-sky-400/10",
    dot: "bg-sky-400",
    glow: "rgba(56,189,248,0.12)",
    desc: "Academy coach verified performance statistics",
  },
  L1: {
    label: "Identity reviewed",
    color: "text-purple-400 border-purple-400/40 bg-purple-400/10",
    dot: "bg-purple-400",
    glow: "rgba(167,139,250,0.12)",
    desc: "A platform administrator has manually reviewed a passport or national ID.",
  },
  L0: {
    label: "Profile created",
    color: "text-white/50 border-white/15 bg-white/5",
    dot: "bg-white/40",
    glow: "rgba(255,255,255,0.05)",
    desc: "Athlete account and profile exist. Identity documents have not been reviewed.",
  },
};

const DRILL_LABELS = {
  standing_vertical: "Standing Vertical",
  max_approach_vertical: "Max Approach Vertical",
  three_quarter_sprint: "¾-Court Sprint",
  lane_agility: "Lane Agility",
  spot_up_shooting: "Spot-Up Shooting",
};

// ─── Sub-components ─────────────────────────────────────────────────────────

function TierBadge({ tier, size = "md" }) {
  const cfg = TIER_CONFIG[tier] || TIER_CONFIG["L0"];
  const cls =
    size === "lg"
      ? "px-4 py-2 text-sm gap-2"
      : "px-2.5 py-1 text-[10px] gap-1.5";
  return (
    <span
      className={`inline-flex items-center rounded-full border font-black uppercase tracking-widest ${cfg.color} ${cls}`}
    >
      <span className={`rounded-full ${cfg.dot} ${size === "lg" ? "h-2 w-2" : "h-1.5 w-1.5"}`} />
      {tier} · {cfg.label}
    </span>
  );
}

function StatCard({ label, value, unit, icon: Icon, dark }) {
  return (
    <div
      className={`rounded-2xl border p-4 text-center ${
        dark ? "bg-white/[0.03] border-white/8" : "bg-black/[0.02] border-black/8"
      }`}
    >
      {Icon && (
        <div className="mb-2 flex justify-center">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1DB954]/10">
            <Icon size={16} className="text-[#1DB954]" />
          </div>
        </div>
      )}
      <p className={`text-xl font-black ${dark ? "text-white" : "text-[#0A1A0A]"}`}>
        {value ?? "—"}
        {unit && <span className={`ml-1 text-xs font-bold ${dark ? "text-white/40" : "text-black/40"}`}>{unit}</span>}
      </p>
      <p className={`mt-0.5 text-[10px] font-bold uppercase tracking-widest ${dark ? "text-white/35" : "text-black/35"}`}>
        {label}
      </p>
    </div>
  );
}

function SectionHeading({ label, title, dark }) {
  return (
    <div className="mb-7">
      <p className="mb-1.5 text-[10px] font-black uppercase tracking-[0.4em] text-[#1DB954]">{label}</p>
      <h2 className={`text-2xl font-black tracking-tight ${dark ? "text-white" : "text-[#0A1A0A]"}`}>{title}</h2>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function AthleteProfilePage() {
  const { slug } = useParams();
  const { theme } = useTheme();
  const { user } = useAuth();
  const dark = theme === "dark";

  const [athlete, setAthlete] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [avatarFailed, setAvatarFailed] = useState(false);

  // Styling tokens
  const bg = dark ? "bg-[#0A0A0A]" : "bg-[#F4F9F4]";
  const cardBg = dark ? "bg-[#0F110F] border-white/8" : "bg-white border-black/6 shadow-sm";
  const innerCard = dark ? "bg-white/[0.03] border-white/8" : "bg-black/[0.02] border-black/8";
  const headColor = dark ? "text-white" : "text-[#0A1A0A]";
  const subColor = dark ? "text-white/50" : "text-black/50";
  const divider = dark ? "border-white/5" : "border-black/5";

  useEffect(() => {
    if (!slug) return;
    setAvatarFailed(false);
    setLoading(true);
    fetch(`/api/athletes/${slug}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.error) throw new Error(data.error);
        setAthlete(data.athlete);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleCopy = () => {
    navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  if (loading) {
    return (
      <div className={`min-h-screen ${dark ? "bg-[#060D06]" : "bg-[#F0F7F0]"}`}>
        <Navbar />
        <div className="py-28 text-center">
          <Loader2 className="animate-spin mx-auto text-[#1DB954] mb-3" size={36} />
          <p className={`text-xs ${subColor}`}>Fetching verified athlete data...</p>
        </div>
      </div>
    );
  }

  if (error || !athlete) {
    return (
      <div className={`min-h-screen ${dark ? "bg-[#060D06]" : "bg-[#F0F7F0]"}`}>
        <Navbar />
        <div className="py-28 text-center">
          <AlertCircle className="mx-auto mb-4 text-red-400" size={36} />
          <p className={`text-base font-bold ${headColor}`}>Athlete profile not found</p>
          <p className={`text-sm mt-1 mb-6 ${subColor}`}>{error || "This profile may not exist or has been removed."}</p>
          <Link
            href="/athletes"
            className="inline-flex items-center gap-2 rounded-full bg-[#1DB954] px-6 py-3 text-xs font-black uppercase tracking-widest text-black hover:bg-[#17a34a] transition-all"
          >
            Browse All Athletes
          </Link>
        </div>
      </div>
    );
  }

  const tier = athlete.current_trust_tier || "L0";
  const tierCfg = TIER_CONFIG[tier] || TIER_CONFIG["L0"];
  const hasPassport = athlete.has_valid_passport;
  const isScoutOrAdmin = user && ["scout", "platform_admin", "academy_admin", "coach"].includes(user.role);
  const isHighTier = tier === "L2";

  // Computed physicals
  const heightFt = athlete.height_cm
    ? `${Math.floor(athlete.height_cm / 30.48)}'${Math.round((athlete.height_cm % 30.48) / 2.54)}"`
    : null;
  const apeIndex =
    athlete.height_cm && athlete.wingspan_cm
      ? (parseFloat(athlete.wingspan_cm) - parseFloat(athlete.height_cm)).toFixed(1)
      : null;

  const tabs = [
    { id: "overview", label: "Overview", icon: Eye },
    { id: "stats", label: "Season Stats", icon: TrendingUp },
    { id: "combine", label: "CV Combine", icon: Zap },
    { id: "video", label: "Highlights", icon: Video },
    { id: "evidence", label: "Evidence", icon: FileCheck2 },
  ];

  const provenanceLabel = (source) => ({
    self_reported: "Self-reported; no independent proof recorded",
    ai_ocr: "AI/OCR sourced; review status shown below",
    cv_verified: "CV verified",
    academy_endorsed: "Academy endorsed",
    combine_audited: "Combine audited",
  }[source] || "No field-level proof recorded");
  const dateLabel = (value) => value
    ? new Date(value).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
    : "Date not recorded";
  const proofTone = (value) => value
    ? "text-[#1DB954] border-[#1DB954]/30 bg-[#1DB954]/8"
    : dark ? "text-amber-200/80 border-amber-200/20 bg-amber-200/5" : "text-amber-800 border-amber-300 bg-amber-50";

  return (
    <div className={`min-h-screen ${bg}`}>
      <Navbar />
      {/* ── Custom hero — no PageShell wrapper so we can control the hero ── */}
      <div
        className="relative pt-24 pb-0 overflow-hidden"
        style={{ background: dark ? `radial-gradient(ellipse 60% 50% at 50% 0%, ${tierCfg.glow} 0%, transparent 70%), #060D06` : `radial-gradient(ellipse 60% 50% at 50% 0%, ${tierCfg.glow} 0%, transparent 70%), #F0F7F0` }}
      >
        {/* Grid dots */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{ backgroundImage: "radial-gradient(circle, rgba(29,185,84,0.05) 1px, transparent 1px)", backgroundSize: "36px 36px" }}
        />

        <div className="relative mx-auto max-w-7xl px-5 lg:px-10 pt-8 pb-0">
          {/* Back link */}
          <Link
            href="/athletes"
            className={`inline-flex items-center gap-1.5 mb-8 text-xs font-bold transition-all ${subColor} hover:text-[#1DB954]`}
          >
            ← Back to Athletes
          </Link>

          {/* Profile header card */}
          <div className={`rounded-3xl border p-6 sm:p-8 mb-0 ${cardBg}`}>
            <div className="flex flex-col lg:flex-row lg:items-start gap-7">
              {/* Avatar */}
              <div className="relative shrink-0">
                <div
                  className="flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center overflow-hidden rounded-2xl text-3xl font-black text-[#1DB954]"
                  style={{ background: `radial-gradient(circle at 30% 30%, ${tierCfg.glow}, rgba(29,185,84,0.08))`, border: `1px solid rgba(29,185,84,0.2)` }}
                >
                  {athlete.avatar_url && !avatarFailed ? (
                    <img
                      src={athlete.avatar_url}
                      alt={`${athlete.full_name} profile`}
                      loading="eager"
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <svg aria-hidden="true" viewBox="0 0 48 48" className="h-full w-full p-3">
                      <circle cx="24" cy="16" r="9" fill="currentColor" opacity=".85" />
                      <path d="M7 43c1.5-10 7.3-15 17-15s15.5 5 17 15" fill="currentColor" opacity=".85" />
                    </svg>
                  )}
                </div>
                {hasPassport && (
                  <div className="absolute -bottom-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#1DB954] shadow-lg shadow-[#1DB954]/30">
                    <ShieldCheck size={14} className="text-black" />
                  </div>
                )}
              </div>

              {/* Bio block */}
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-3 mb-2">
                  <TierBadge tier={tier} size="md" />
                  {hasPassport && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#1DB954]/30 bg-[#1DB954]/8 px-2.5 py-1 text-[10px] font-bold text-[#1DB954]">
                      <Shield size={9} /> Passport Verified
                    </span>
                  )}
                  {athlete.playstyle_archetype && (
                    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold ${dark ? "border-white/15 bg-white/5 text-white/80" : "border-black/10 bg-black/5 text-black/75"}`}>
                      {athlete.playstyle_archetype}
                    </span>
                  )}
                </div>

                <h1 className={`text-3xl sm:text-4xl font-black tracking-tight mb-1 ${headColor}`}>
                  {athlete.full_name}
                </h1>

                <div className={`flex flex-wrap items-center gap-3 text-sm mb-3 ${subColor}`}>
                  <span>
                    {athlete.primary_position}
                    {athlete.secondary_position ? ` / ${athlete.secondary_position}` : ""}
                  </span>
                  {athlete.organization_name && (
                    <>
                      <span className="h-1 w-1 rounded-full bg-current opacity-30" />
                      <span className="flex items-center gap-2">
                        {athlete.organization_logo_url && <img src={athlete.organization_logo_url} alt="" className="h-5 w-5 rounded object-cover" />}
                        <MapPin size={12} /> {athlete.organization_name}
                        {athlete.organization_city ? `, ${athlete.organization_city}` : ""}
                      </span>
                    </>
                  )}
                  <span className="h-1 w-1 rounded-full bg-current opacity-30" />
                  <span className="flex items-center gap-1">
                    <Globe size={12} /> {athlete.nationality_code}
                    {athlete.dual_nationality_code ? ` / ${athlete.dual_nationality_code}` : ""}
                  </span>
                  {athlete.age_bracket && (
                    <>
                      <span className="h-1 w-1 rounded-full bg-current opacity-30" />
                      <span>{athlete.age_bracket}</span>
                    </>
                  )}
                </div>

                {athlete.headline && (
                  <p className={`text-sm italic mb-4 ${subColor}`}>"{athlete.headline}"</p>
                )}

                {/* Quick physicals */}
                <div className="flex flex-wrap gap-4 text-xs">
                  {athlete.height_cm && (
                    <div className={`flex items-center gap-1.5 ${subColor}`}>
                      <Ruler size={12} className="text-[#1DB954]" />
                      <span className={`font-bold ${headColor}`}>{athlete.height_cm}cm</span>
                      {heightFt && <span>({heightFt})</span>}
                    </div>
                  )}
                  {athlete.wingspan_cm && (
                    <div className={`flex items-center gap-1.5 ${subColor}`}>
                      <span className="text-[#1DB954] font-black text-xs">↔</span>
                      <span className={`font-bold ${headColor}`}>{athlete.wingspan_cm}cm</span>
                      <span>wingspan</span>
                    </div>
                  )}
                  {apeIndex && (
                    <div className={`flex items-center gap-1.5 ${subColor}`}>
                      <Zap size={12} className="text-[#1DB954]" />
                      <span className={`font-bold ${headColor}`}>+{apeIndex}cm</span>
                      <span>ape index</span>
                    </div>
                  )}
                  {athlete.weight_kg && (
                    <div className={`flex items-center gap-1.5 ${subColor}`}>
                      <Weight size={12} className="text-[#1DB954]" />
                      <span className={`font-bold ${headColor}`}>{athlete.weight_kg}kg</span>
                    </div>
                  )}
                </div>
              </div>

              {/* CTA column */}
              <div className="flex flex-col gap-2.5 shrink-0 min-w-[160px]">
                {/* Scout CTA */}
                {isScoutOrAdmin && (
                  <button
                    onClick={() => setBookmarked((v) => !v)}
                    className={`flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-black uppercase tracking-wide transition-all ${
                      bookmarked
                        ? "bg-[#1DB954] text-black"
                        : "border border-[#1DB954]/40 text-[#1DB954] hover:bg-[#1DB954]/10"
                    }`}
                  >
                    <Bookmark size={13} fill={bookmarked ? "currentColor" : "none"} />
                    {bookmarked ? "Shortlisted" : "Add to Shortlist"}
                  </button>
                )}

                <button
                  onClick={handleCopy}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-5 py-2.5 text-xs font-bold transition-all ${
                    dark ? "border-white/15 text-white/60 hover:text-white" : "border-black/15 text-black/60 hover:text-black"
                  }`}
                >
                  {copied ? <Check size={13} className="text-[#1DB954]" /> : <Copy size={13} />}
                  {copied ? "Link Copied!" : "Copy Profile Link"}
                </button>

                {isScoutOrAdmin && isHighTier && (
                  <button className="flex items-center justify-center gap-2 rounded-xl border border-white/10 px-5 py-2.5 text-xs font-bold text-white/40 hover:text-white/70 transition-all">
                    <Download size={13} /> Export Dossier PDF
                  </button>
                )}

                {/* Public slug */}
                {athlete.public_slug && (
                  <div
                    className={`mt-1 rounded-xl border px-3 py-2 text-center ${innerCard}`}
                  >
                    <p className={`text-[9px] font-black uppercase tracking-widest mb-0.5 ${subColor}`}>
                      Public Slug
                    </p>
                    <p className="text-[10px] font-mono text-[#1DB954] truncate">
                      {athlete.public_slug}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Trust tier explanation */}
            <div className={`mt-6 flex items-center gap-2 rounded-xl border px-4 py-3 text-xs ${innerCard}`}>
              <ShieldCheck size={14} className="text-[#1DB954] shrink-0" />
              <span className={subColor}>
                <span className={`font-bold ${headColor}`}>{tier} · {tierCfg.label}:</span>{" "}
                {tierCfg.desc}
              </span>
            </div>
          </div>

          {/* Tab bar */}
          <div className={`flex overflow-x-auto border-b ${dark ? "border-white/5" : "border-black/5"}`}>
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex shrink-0 items-center gap-2 px-5 py-4 text-xs font-black uppercase tracking-widest border-b-2 transition-all ${
                  activeTab === tab.id
                    ? "border-[#1DB954] text-[#1DB954]"
                    : `border-transparent ${subColor} hover:text-[#1DB954]`
                }`}
              >
                <tab.icon size={13} />
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Tab content ─────────────────────────────────────────────────── */}
      <div className={`${bg} pb-20`}>
        <div className="mx-auto max-w-7xl px-5 lg:px-10 pt-10">

          {/* ── OVERVIEW TAB ── */}
          {activeTab === "overview" && (
            <div className="space-y-10">
              {/* Career stats strip */}
              {(athlete.season_ppg || athlete.season_rpg || athlete.season_apg) && (
                <section>
                  <SectionHeading label="Career Averages" title="Season Performance" dark={dark} />
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                    {athlete.season_ppg && (
                      <StatCard label="Points / Game" value={parseFloat(athlete.season_ppg).toFixed(1)} icon={TrendingUp} dark={dark} />
                    )}
                    {athlete.season_rpg && (
                      <StatCard label="Rebounds / Game" value={parseFloat(athlete.season_rpg).toFixed(1)} icon={Activity} dark={dark} />
                    )}
                    {athlete.season_apg && (
                      <StatCard label="Assists / Game" value={parseFloat(athlete.season_apg).toFixed(1)} icon={Users} dark={dark} />
                    )}
                    {athlete.season_fg_pct && (
                      <StatCard label="Field Goal %" value={`${parseFloat(athlete.season_fg_pct).toFixed(1)}%`} icon={Trophy} dark={dark} />
                    )}
                    {athlete.season_3p_pct && (
                      <StatCard label="3-Point %" value={`${parseFloat(athlete.season_3p_pct).toFixed(1)}%`} icon={Star} dark={dark} />
                    )}
                  </div>
                </section>
              )}

              {athlete.progress_history?.length > 0 && (() => {
                const grouped = athlete.progress_history.reduce((acc, item) => { (acc[item.metric_name] ||= []).push(item); return acc; }, {});
                const [metricName, series] = Object.entries(grouped).sort((a, b) => b[1].length - a[1].length)[0];
                const ordered = series.slice().sort((a,b) => new Date(a.recorded_on)-new Date(b.recorded_on));
                const vals = ordered.map((item) => Number(item.metric_value));
                const lo = Math.min(...vals, 0), hi = Math.max(...vals, 1), span = hi-lo || 1;
                const line = ordered.map((item,i) => `${24+(ordered.length<2?0:i*552/(ordered.length-1))},${150-((Number(item.metric_value)-lo)/span)*118}`).join(' ');
                return <section><SectionHeading label="Player Development" title="Progress Over Time" dark={dark} /><div className={`rounded-2xl border p-5 ${cardBg}`}><p className={`mb-2 text-xs font-bold ${headColor}`}>{metricName}</p><svg viewBox="0 0 600 166" role="img" aria-label={`${metricName} progression graph`} className="h-44 w-full"><line x1="24" x2="576" y1="150" y2="150" stroke="currentColor" opacity=".15"/><polyline points={line} fill="none" stroke="#1DB954" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>{ordered.map((item,i)=>{const x=24+(ordered.length<2?0:i*552/(ordered.length-1)), y=150-((Number(item.metric_value)-lo)/span)*118;return <g key={item.progress_id}><circle cx={x} cy={y} r="5" fill="#1DB954"/><text x={x} y="164" textAnchor="middle" fill="currentColor" opacity=".55" fontSize="10">{new Date(item.recorded_on).toLocaleDateString(undefined,{month:'short',year:'2-digit'})}</text></g>})}</svg><p className={`text-xs ${subColor}`}>{ordered.at(-1)?.metric_value} {ordered.at(-1)?.unit} · self-reported athlete progress</p></div></section>;
              })()}

              {athlete.profile_resources?.length > 0 && <section><SectionHeading label="Scouting Portfolio" title="Additional Stats & Film" dark={dark} /><div className="grid gap-3 sm:grid-cols-2">{athlete.profile_resources.map((resource)=><a key={resource.resource_id} href={resource.url} target="_blank" rel="noreferrer" className={`rounded-xl border p-4 font-bold text-sm transition-colors hover:border-[#1DB954]/50 ${innerCard} ${headColor}`}>{resource.title}<span className="mt-1 block text-[10px] uppercase tracking-wider text-[#1DB954]">{resource.resource_type}</span></a>)}</div></section>}

              {/* Bio story */}
              {(athlete.bio_story || athlete.playing_philosophy || athlete.career_goals) && (
                <section>
                  <SectionHeading label="Athlete Story" title="Background & Goals" dark={dark} />
                  <div className={`rounded-2xl border p-6 space-y-5 ${cardBg}`}>
                    {athlete.bio_story && (
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-[#1DB954] mb-2">Personal Story</p>
                        <p className={`text-sm leading-relaxed ${subColor}`}>{athlete.bio_story}</p>
                      </div>
                    )}
                    {athlete.playing_philosophy && (
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-[#1DB954] mb-2">Playing Philosophy</p>
                        <p className={`text-sm leading-relaxed ${subColor}`}>{athlete.playing_philosophy}</p>
                      </div>
                    )}
                    {athlete.career_goals && (
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-[#1DB954] mb-2">Career Goals</p>
                        <p className={`text-sm leading-relaxed ${subColor}`}>{athlete.career_goals}</p>
                      </div>
                    )}
                  </div>
                </section>
              )}

              {/* Coach endorsement */}
              {athlete.coach_endorsement_quote && (
                <section>
                  <SectionHeading label="Coach Assessment" title="Endorsement" dark={dark} />
                  <div className={`rounded-2xl border p-6 relative overflow-hidden ${cardBg}`}>
                    <div className="pointer-events-none absolute left-0 top-0 h-full w-1 bg-gradient-to-b from-[#1DB954] to-[#1DB954]/20 rounded-l-2xl" />
                    <blockquote className={`text-base italic leading-relaxed pl-4 ${subColor}`}>
                      "{athlete.coach_endorsement_quote}"
                    </blockquote>
                  </div>
                </section>
              )}

              {/* Academic & Recruitment readiness */}
              <section>
                <SectionHeading label="Recruitment Profile" title="Eligibility & Availability" dark={dark} />
                <div className="grid sm:grid-cols-2 gap-4">
                  {[
{ label: "Availability", value: athlete.availability_status?.replace(/_/g, " ") || "Not set", icon: Calendar },
                    { label: "School", value: athlete.school_name || "Not listed", icon: BookOpen },
                    { label: "Graduation Year", value: athlete.graduation_year || "Not listed", icon: Calendar },
                    { label: "GPA / Standing", value: athlete.gpa_or_standing || "Not listed", icon: Star },
                    { label: "Languages", value: athlete.languages?.join(", ") || "English", icon: Globe },
                    { label: "Dominant Hand", value: athlete.dominant_hand || "Right", icon: Zap },
                  ].map(({ label, value, icon: Icon }) => (
                    <div key={label} className={`flex items-center gap-3 rounded-xl border p-4 ${innerCard}`}>
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1DB954]/10">
                        <Icon size={15} className="text-[#1DB954]" />
                      </div>
                      <div>
                        <p className={`text-[10px] font-black uppercase tracking-widest ${subColor}`}>{label}</p>
                        <p className={`text-sm font-bold capitalize ${headColor}`}>{String(value)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Contact info — gated behind trust tier */}
              {isScoutOrAdmin ? (
                isHighTier ? (
                  <section>
                    <SectionHeading label="Contact" title="Verified Contact Details" dark={dark} />
                    <div className={`rounded-2xl border p-6 ${cardBg}`}>
                      <div className="flex items-center gap-3 mb-4">
                        <ShieldCheck size={16} className="text-[#1DB954]" />
                        <span className={`text-xs font-bold ${headColor}`}>Contact info visible to verified scouts only</span>
                      </div>
                    </div>
                  </section>
                ) : (
                  <div className={`rounded-2xl border border-dashed p-6 text-center ${dark ? "border-white/15" : "border-black/15"}`}>
                    <Shield size={20} className={`mx-auto mb-2 ${subColor}`} />
                    <p className={`text-sm font-bold ${headColor}`}>Contact details require L2+ Trust Tier</p>
                    <p className={`text-xs mt-1 ${subColor}`}>This athlete needs academy-verified stats before contact info is released.</p>
                  </div>
                )
              ) : null}
            </div>
          )}

          {/* ── SEASON STATS TAB ── */}
          {activeTab === "stats" && (
            <div>
              <SectionHeading label="Season History" title="Performance Progression" dark={dark} />
              {athlete.season_history?.length > 0 ? (
                <div className={`rounded-2xl border overflow-hidden ${cardBg}`}>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className={`border-b text-[10px] font-black uppercase tracking-widest ${dark ? "border-white/5 text-white/30" : "border-black/5 text-black/30"}`}>
                          {["Season", "Competition", "GP", "MIN", "PPG", "RPG", "APG", "SPG", "BPG", "FG%", "3P%", "FT%"].map((h) => (
                            <th key={h} className="px-4 py-3 text-left whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {athlete.season_history.map((row, i) => (
                          <tr
                            key={row.stat_id}
                            className={`border-b transition-colors ${
                              dark
                                ? `border-white/5 ${i % 2 === 0 ? "" : "bg-white/[0.015]"} hover:bg-white/[0.03]`
                                : `border-black/5 ${i % 2 === 0 ? "" : "bg-black/[0.015]"} hover:bg-black/[0.02]`
                            }`}
                          >
                            <td className={`px-4 py-3 font-bold whitespace-nowrap ${headColor}`}>{row.season_year}</td>
                            <td className={`px-4 py-3 whitespace-nowrap ${subColor}`}>{row.competition_name}</td>
                            <td className={`px-4 py-3 font-bold ${headColor}`}>{row.games_played}</td>
                            <td className={`px-4 py-3 ${subColor}`}>{row.minutes_per_game ?? "—"}</td>
                            {["ppg", "rpg", "apg", "spg", "bpg"].map((k) => (
                              <td key={k} className={`px-4 py-3 font-bold ${headColor}`}>{row[k] ?? "—"}</td>
                            ))}
                            {["fg_pct", "three_p_pct", "ft_pct"].map((k) => (
                              <td key={k} className={`px-4 py-3 ${subColor}`}>{row[k] ? `${row[k]}%` : "—"}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className={`rounded-2xl border border-dashed py-16 text-center ${dark ? "border-white/10" : "border-black/10"}`}>
                  <TrendingUp size={24} className={`mx-auto mb-3 ${subColor}`} />
                  <p className={`font-bold ${headColor}`}>No season stats recorded yet</p>
                  <p className={`text-xs mt-1 ${subColor}`}>Stats will appear here once an academy coach endorses them.</p>
                </div>
              )}
            </div>
          )}

          {/* ── CV COMBINE TAB ── */}
          {activeTab === "combine" && (
            <div>
              <SectionHeading label="Combine Tests" title="Submitted Combine Records" dark={dark} />
              {athlete.combine_tests?.length > 0 ? (
                <div className="space-y-4">
                  {athlete.combine_tests.map((drill) => (
                    <div key={drill.test_id} className={`rounded-2xl border p-5 ${cardBg}`}>
                      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                        {/* Drill identity */}
                        <div className="flex-1">
                          <div className="flex flex-wrap items-center gap-2 mb-2">
                            <span className={`text-[13px] font-black ${headColor}`}>
                              {DRILL_LABELS[drill.drill] || drill.drill.replace(/_/g, " ")}
                            </span>
                            <span className="inline-flex items-center rounded-full border border-amber-500/30 bg-amber-500/8 px-2 py-0.5 text-[9px] font-black uppercase tracking-widest text-amber-400">Not independently verified</span>
                          </div>
                          <p className={`text-xs ${subColor}`}>
                            Captured: {new Date(drill.captured_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                            {" · "}No automated CV analysis is configured
                          </p>
                        </div>

                        {/* Primary metric */}
                        <div className="text-right sm:text-center shrink-0">
                          <p className={`text-3xl font-black ${headColor}`}>
                            {parseFloat(drill.primary_metric_value).toFixed(
                              drill.primary_metric_unit === "pct" ? 1 : 1
                            )}
                            <span className={`ml-1 text-sm font-bold ${subColor}`}>
                              {drill.primary_metric_unit === "pct" ? "%" : drill.primary_metric_unit}
                            </span>
                          </p>
                          <span className="text-[10px] text-amber-400">Submission only</span>
                        </div>
                      </div>

                      {/* Secondary metrics */}
                      {drill.secondary_metrics_json && Object.keys(drill.secondary_metrics_json).length > 0 && (
                        <div className={`mt-4 flex flex-wrap gap-3 pt-4 border-t ${divider}`}>
                          {Object.entries(drill.secondary_metrics_json).map(([key, val]) => (
                            <div key={key} className={`text-xs rounded-lg border px-3 py-1.5 ${innerCard}`}>
                              <span className={subColor}>{key.replace(/_/g, " ")}: </span>
                              <span className={`font-bold ${headColor}`}>{String(val)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className={`rounded-2xl border border-dashed py-16 text-center ${dark ? "border-white/10" : "border-black/10"}`}>
                  <Zap size={24} className={`mx-auto mb-3 ${subColor}`} />
                  <p className={`font-bold ${headColor}`}>No combine tests recorded yet</p>
                  <p className={`text-xs mt-1 ${subColor}`}>Computer-vision analysis is not configured; combine values are not automatically verified.</p>
                </div>
              )}
            </div>
          )}

          {/* ── VIDEO TAB ── */}
          {activeTab === "video" && (
            <div>
              <SectionHeading label="Highlights" title="Intro & Story Videos" dark={dark} />
              {athlete.videos?.length > 0 ? (
                <div className="grid sm:grid-cols-2 gap-5">
                  {athlete.videos.map((v) => (
                    <div key={v.intro_video_id} className={`rounded-2xl border overflow-hidden ${cardBg}`}>
                      {/* Thumbnail / placeholder */}
                      <div
                        className="relative flex h-44 items-center justify-center cursor-pointer group"
                        style={{ background: "radial-gradient(circle, rgba(29,185,84,0.08), rgba(0,0,0,0.6))" }}
                        onClick={() => window.open(v.video_url_hls, "_blank")}
                      >
                        {v.thumbnail_url && v.thumbnail_url !== "https://cdn.athlolink.com/thumbnails/elvis-intro.jpg" ? (
                          <img src={v.thumbnail_url} alt={v.title} className="absolute inset-0 h-full w-full object-cover opacity-60" />
                        ) : (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="h-12 w-12 rounded-full bg-[#1DB954]/20 flex items-center justify-center group-hover:bg-[#1DB954]/30 transition-all">
                              <Play size={22} className="text-[#1DB954] ml-1" />
                            </div>
                          </div>
                        )}
                        <div className="absolute top-3 right-3 flex gap-2">
                          {v.is_featured && (
                            <span className="rounded-full bg-[#1DB954] px-2.5 py-1 text-[9px] font-black uppercase tracking-widest text-black">
                              Featured
                            </span>
                          )}
                          {v.is_biometric_verified && (
                            <span className="rounded-full bg-black/60 border border-[#1DB954]/40 px-2.5 py-1 text-[9px] font-black uppercase tracking-widest text-[#1DB954] flex items-center gap-1">
                              <ShieldCheck size={8} /> Biometric Verified
                            </span>
                          )}
                        </div>
                        {v.duration_seconds && (
                          <span className="absolute bottom-3 right-3 rounded bg-black/70 px-2 py-0.5 text-[10px] font-bold text-white">
                            {Math.floor(v.duration_seconds / 60)}:{String(v.duration_seconds % 60).padStart(2, "0")}
                          </span>
                        )}
                      </div>
                      <div className="p-4">
                        <p className={`text-sm font-bold ${headColor}`}>{v.title}</p>
                        <p className={`text-xs mt-0.5 ${subColor}`}>
                          {v.language_spoken} · {v.duration_seconds}s
                        </p>
                        {v.auto_transcript && (
                          <p className={`text-xs mt-2 italic line-clamp-2 ${subColor}`}>"{v.auto_transcript}"</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className={`rounded-2xl border border-dashed py-16 text-center ${dark ? "border-white/10" : "border-black/10"}`}>
                  <Video size={24} className={`mx-auto mb-3 ${subColor}`} />
                  <p className={`font-bold ${headColor}`}>No videos uploaded yet</p>
                  <p className={`text-xs mt-1 ${subColor}`}>The athlete has not uploaded an intro or highlight reel yet.</p>
                </div>
              )}
            </div>
          )}

          {/* ── EVIDENCE TAB ── */}
          {activeTab === "evidence" && (
            <div className="space-y-10">
              <section>
                <SectionHeading label="Proof & provenance" title="What supports this profile" dark={dark} />
                <div className={`rounded-2xl border p-5 ${cardBg}`}>
                  <p className={`text-sm leading-relaxed ${subColor}`}>
                    This page lists evidence records currently stored for this athlete. A verification badge or profile value does not prove every other field. Private identity files, selfie media, face scores, and biometric identifiers are never shown here.
                  </p>
                  <p className={`mt-3 text-xs ${subColor}`}>
                    Trust tier: <span className={`font-bold ${headColor}`}>{tier} · {tierCfg.label}</span>
                    {athlete.tier_updated_at ? ` · Updated ${dateLabel(athlete.tier_updated_at)}` : " · Update date not recorded"}
                  </p>
                </div>
              </section>

              <section>
                <SectionHeading label="Profile claims" title="Field-level evidence" dark={dark} />
                <div className={`overflow-hidden rounded-2xl border ${cardBg}`}>
                  {[
                    ["Height", athlete.height_cm ? `${athlete.height_cm} cm` : null, athlete.height_provenance],
                    ["Wingspan", athlete.wingspan_cm ? `${athlete.wingspan_cm} cm` : null, athlete.wingspan_provenance],
                    ["Date of birth", athlete.verified_dob ? dateLabel(athlete.verified_dob) : null, athlete.dob_provenance],
                    ["Weight", athlete.weight_kg ? `${athlete.weight_kg} kg` : null, null],
                    ["Standing reach", athlete.standing_reach_cm ? `${athlete.standing_reach_cm} cm` : null, null],
                    ["Positions", [athlete.primary_position, athlete.secondary_position].filter(Boolean).join(" / "), null],
                    ["School", athlete.school_name, null],
                    ["Graduation year", athlete.graduation_year, null],
                    ["Season summary stats", [athlete.season_ppg && `PPG ${athlete.season_ppg}`, athlete.season_rpg && `RPG ${athlete.season_rpg}`, athlete.season_apg && `APG ${athlete.season_apg}`].filter(Boolean).join(" · "), null],
                  ].filter(([, value]) => value !== null && value !== undefined && value !== "").map(([label, value, provenance]) => {
                    const hasSource = provenance && provenance !== "self_reported";
                    return (
                      <div key={label} className={`flex flex-col gap-1 border-b px-5 py-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between ${divider}`}>
                        <div>
                          <p className={`text-xs font-black uppercase tracking-wider ${headColor}`}>{label}</p>
                          <p className={`mt-1 text-sm ${subColor}`}>{String(value)}</p>
                        </div>
                        <span className={`inline-flex w-fit rounded-full border px-3 py-1 text-[10px] font-bold ${proofTone(hasSource)}`}>
                          {provenanceLabel(provenance)}
                        </span>
                      </div>
                    );
                  })}
                  {athlete.coach_endorsement_quote && (
                    <div className={`border-t px-5 py-4 ${divider}`}>
                      <p className={`text-xs font-black uppercase tracking-wider ${headColor}`}>Coach endorsement</p>
                      <p className={`mt-1 text-sm ${subColor}`}>{athlete.coach_endorser_name ? `Recorded by ${athlete.coach_endorser_name}` : "Quote recorded; endorser name unavailable"}</p>
                      <p className={`mt-2 text-sm italic ${subColor}`}>“{athlete.coach_endorsement_quote}”</p>
                    </div>
                  )}
                </div>
              </section>

              <section>
                <SectionHeading label="Verification records" title="Reviews and checks" dark={dark} />
                <div className="grid gap-4 lg:grid-cols-2">
                  {(athlete.identity_reviews || []).map((record, index) => (
                    <div key={`identity-${index}`} className={`rounded-2xl border p-5 ${cardBg}`}>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className={`text-sm font-black capitalize ${headColor}`}>{String(record.doc_type).replace(/_/g, " ")}</p>
                          <p className={`mt-1 text-xs ${subColor}`}>Submitted {dateLabel(record.created_at)}</p>
                        </div>
                        <span className={`rounded-full border px-3 py-1 text-[10px] font-black uppercase ${proofTone(record.status === "verified")}`}>{record.status}</span>
                      </div>
                      <p className={`mt-3 text-xs ${subColor}`}>{record.reviewed_at ? `Reviewed ${dateLabel(record.reviewed_at)}` : "No review date recorded"}</p>
                    </div>
                  ))}
                  {(athlete.liveness_checks || []).map((record, index) => (
                    <div key={`liveness-${index}`} className={`rounded-2xl border p-5 ${cardBg}`}>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className={`text-sm font-black ${headColor}`}>Liveness check</p>
                          <p className={`mt-1 text-xs ${subColor}`}>{dateLabel(record.created_at)}</p>
                        </div>
                        <span className={`rounded-full border px-3 py-1 text-[10px] font-black uppercase ${proofTone(record.liveness_passed)}`}>{record.liveness_passed ? "Passed" : "Not passed"}</span>
                      </div>
                      <p className={`mt-3 text-xs ${subColor}`}>{record.linked_identity_document ? "Linked to an identity document" : "No linked identity document recorded"}</p>
                    </div>
                  ))}
                  {!athlete.identity_reviews?.length && !athlete.liveness_checks?.length && (
                    <div className={`rounded-2xl border border-dashed p-6 text-sm ${subColor} ${dark ? "border-white/10" : "border-black/10"}`}>
                      No identity review or liveness records are available for this profile.
                    </div>
                  )}
                </div>
              </section>

              <section>
                <SectionHeading label="Recorded results" title="Statistics and combine evidence" dark={dark} />
                <div className="grid gap-4 lg:grid-cols-2">
                  <div className={`rounded-2xl border p-5 ${cardBg}`}>
                    <p className={`text-sm font-black ${headColor}`}>Season statistics</p>
                    <p className={`mt-2 text-sm ${subColor}`}>{athlete.season_history?.length || 0} season record(s) stored.</p>
                    <p className={`mt-2 text-xs ${subColor}`}>The current stats table stores season and competition values, but has no source attachment or verification review field. These rows are records, not independently proven claims.</p>
                  </div>
                  {(athlete.combine_tests || []).map((test) => (
                    <div key={`proof-${test.test_id}`} className={`rounded-2xl border p-5 ${cardBg}`}>
                      <p className={`text-sm font-black capitalize ${headColor}`}>{String(test.drill).replace(/_/g, " ")}</p>
                      <p className={`mt-1 text-sm ${subColor}`}>{test.primary_metric_value} {test.primary_metric_unit} · captured {dateLabel(test.captured_at)}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {[["Video stored", test.has_video_evidence], ["Analysis stored", test.has_analysis_evidence], ["Anti-splice passed", test.anti_splice_passed], ["Face-match check recorded", test.face_match_checked], ["Auditor recorded", test.has_auditor_record]].map(([label, passed]) => (
                          <span key={label} className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${proofTone(passed)}`}>{label}: {passed ? "Yes" : "No"}</span>
                        ))}
                      </div>
                    </div>
                  ))}
                  {!athlete.combine_tests?.length && (
                    <div className={`rounded-2xl border border-dashed p-6 text-sm ${subColor} ${dark ? "border-white/10" : "border-black/10"}`}>
                      No combine test evidence records are available for this profile.
                    </div>
                  )}
                </div>
              </section>
            </div>
          )}

        </div>
      </div>

      {/* Footer link back */}
      <div className={`border-t py-8 text-center ${dark ? "border-white/5" : "border-black/5"}`}>
        <Link href="/athletes" className="inline-flex items-center gap-2 text-xs font-bold text-[#1DB954] hover:underline">
          ← Back to Athlete Roster
        </Link>
      </div>
    </div>
  );
}
