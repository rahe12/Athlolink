"use client";
import { useState, useEffect } from "react";
import {
  Shield, CheckCircle2, Eye, Zap, GraduationCap,
  Fingerprint, Clock, TrendingUp, ArrowUpRight,
} from "lucide-react";

/* ── Circular progress ring ── */
function RingProgress({ pct = 87, size = 48, stroke = 4, color = "#1DB954" }) {
  const r   = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const off  = circ - (pct / 100) * circ;
  return (
    <svg width={size} height={size} className="rotate-[-90deg]">
      <circle cx={size / 2} cy={size / 2} r={r} stroke="currentColor" strokeWidth={stroke} fill="none" className="opacity-10" />
      <circle
        cx={size / 2} cy={size / 2} r={r}
        stroke={color} strokeWidth={stroke} fill="none"
        strokeDasharray={circ} strokeDashoffset={off}
        strokeLinecap="round"
        style={{ transition: "stroke-dashoffset 1s ease" }}
      />
    </svg>
  );
}

/* ── Sparkline chart ── */
function Sparkline({ data, width = 120, height = 32, color = "#1DB954" }) {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const pts = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * width;
      const y = height - ((v - min) / range) * height;
      return `${x},${y}`;
    })
    .join(" ");
  const area = `0,${height} ${pts} ${width},${height}`;
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <defs>
        <linearGradient id="sparkFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor={color} stopOpacity="0.25" />
          <stop offset="100%" stopColor={color} stopOpacity="0"    />
        </linearGradient>
      </defs>
      <polygon points={area} fill="url(#sparkFill)" />
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      {/* Last point dot */}
      {(() => {
        const last = data[data.length - 1];
        const lx = width;
        const ly = height - ((last - min) / range) * height;
        return <circle cx={lx} cy={ly} r="2.5" fill={color} />;
      })()}
    </svg>
  );
}

/* ═══════════════════════════════════════════════════════
   CARD 1: Athlete Verification Dossier
═══════════════════════════════════════════════════════ */
export function VerificationCard({ dark }) {
  const [step, setStep] = useState(0);
  const [gpaAnim, setGpaAnim] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setStep(4), 600);
    const g = setTimeout(() => setGpaAnim(3.9), 400);
    return () => { clearTimeout(t); clearTimeout(g); };
  }, []);

  const bg     = dark ? "bg-[#0E1A0E]/90 border-white/10"  : "bg-white/95 border-black/8";
  const hd     = dark ? "text-white"                        : "text-[#0A1A0A]";
  const sub    = dark ? "text-white/40"                     : "text-black/40";
  const metric = dark ? "bg-white/5"                        : "bg-black/4";
  const mVal   = dark ? "text-white"                        : "text-[#0A1A0A]";
  const verRow = dark ? "bg-white/4 border-white/5"         : "bg-black/3 border-black/4";

  const tiers = [
    { l: "L0", label: "ID"       },
    { l: "L1", label: "Profile"  },
    { l: "L2", label: "Stats"    },
    { l: "L3", label: "Passport" },
    { l: "L4", label: "Elite"    },
  ];

  const verItems = [
    { icon: <Fingerprint size={12} />, label: "Biometric Match",      val: "98.4%",     ok: true  },
    { icon: <Shield       size={12} />, label: "Passport OCR",         val: "Verified",  ok: true  },
    { icon: <GraduationCap size={12}/>, label: "Academic Transcript",  val: "GPA 3.9",   ok: true  },
    { icon: <Zap          size={12} />, label: "CV Combine Complete",  val: "L4 Proof",  ok: true  },
  ];

  return (
    <div className={`w-[300px] rounded-2xl border backdrop-blur-md p-5 shadow-2xl ${bg}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Zap size={13} className="text-[#1DB954]" />
          <span className={`text-[9px] font-black uppercase tracking-[0.3em] ${sub}`}>Athlete Passport</span>
        </div>
        <div className="flex items-center gap-1.5 rounded-full bg-[#1DB954]/15 border border-[#1DB954]/30 px-2.5 py-1">
          <span className="h-1.5 w-1.5 rounded-full bg-[#1DB954] animate-pulse" />
          <span className="text-[9px] font-black text-[#1DB954] uppercase tracking-widest">L4 Elite</span>
        </div>
      </div>

      {/* Athlete identity */}
      <div className="flex items-center gap-3 mb-4">
        <div className="relative">
          <div className="h-12 w-12 rounded-full bg-gradient-to-br from-[#1DB954]/30 to-[#0a5f2a]/30 border border-[#1DB954]/30 flex items-center justify-center">
            <span className="text-[#1DB954] font-black text-sm">KM</span>
          </div>
          <div className="absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full bg-[#1DB954] flex items-center justify-center">
            <CheckCircle2 size={9} className="text-black" />
          </div>
        </div>
        <div>
          <p className={`text-[14px] font-black leading-tight ${hd}`}>Kofi Mensah</p>
          <p className={`text-[11px] mt-0.5 ${sub}`}>PG · Ghana 🇬🇭 · Age 19</p>
        </div>
      </div>

      {/* Key metrics */}
      <div className="grid grid-cols-3 gap-2 mb-4">
        {[
          { v: "6'3\"", l: "Height"   },
          { v: "4.08s", l: "Sprint"   },
          { v: "32\"",  l: "Vertical" },
        ].map(({ v, l }) => (
          <div key={l} className={`rounded-xl p-2.5 text-center ${metric}`}>
            <p className={`text-[13px] font-black ${mVal}`}>{v}</p>
            <p className={`text-[9px] mt-0.5 ${sub}`}>{l}</p>
          </div>
        ))}
      </div>

      {/* Trust ladder */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-1.5">
          <span className={`text-[9px] font-bold uppercase tracking-widest ${sub}`}>Trust Ladder</span>
          <span className="text-[9px] font-black text-[#1DB954]">100%</span>
        </div>
        <div className="flex gap-1 mb-2">
          {tiers.map((t, i) => (
            <div
              key={t.l}
              className="flex-1 flex flex-col items-center gap-1"
            >
              <div
                className={`w-full h-1.5 rounded-full transition-all duration-700 ${
                  i <= step ? "bg-[#1DB954]" : dark ? "bg-white/10" : "bg-black/10"
                }`}
                style={{ transitionDelay: `${i * 120}ms` }}
              />
              <span className={`text-[7px] font-bold ${i <= step ? "text-[#1DB954]" : sub}`}>{t.l}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Verification breakdown */}
      <div className="space-y-1.5">
        {verItems.map((item) => (
          <div key={item.label} className={`flex items-center gap-2.5 rounded-lg border px-2.5 py-2 ${verRow}`}>
            <span className="text-[#1DB954]">{item.icon}</span>
            <span className={`flex-1 text-[10px] font-medium ${sub}`}>{item.label}</span>
            <span className="text-[10px] font-black text-[#1DB954]">{item.val}</span>
            <CheckCircle2 size={10} className="text-[#1DB954] shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   CARD 2: Live Scout Activity Feed
═══════════════════════════════════════════════════════ */
export function ScoutActivityCard({ dark }) {
  const bg   = dark ? "bg-[#0E1A0E]/90 border-white/10" : "bg-white/95 border-black/8";
  const hd   = dark ? "text-white"                       : "text-[#0A1A0A]";
  const sub  = dark ? "text-white/40"                    : "text-black/40";
  const row  = dark ? "hover:bg-white/5"                 : "hover:bg-black/3";
  const divC = dark ? "border-white/5"                   : "border-black/5";

  const activity = [
    { flag: "🇫🇷", org: "Marseille FC",     action: "viewed your profile",    time: "2m",  color: "bg-blue-400"   },
    { flag: "🇺🇸", org: "Memphis Univ.",    action: "shortlisted your dossier", time: "5m",  color: "bg-red-400"    },
    { flag: "🇩🇪", org: "Bayern Scouts",    action: "downloaded CV report",    time: "12m", color: "bg-yellow-400" },
    { flag: "🇦🇺", org: "NBL Australia",    action: "added to watchlist",      time: "1h",  color: "bg-green-400"  },
  ];

  const weeklyData = [3, 5, 4, 8, 7, 12, 10, 16, 14, 19, 17, 22];

  return (
    <div className={`w-[260px] rounded-2xl border backdrop-blur-md p-4 shadow-xl ${bg}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Eye size={13} className="text-[#1DB954]" />
          <span className={`text-[9px] font-black uppercase tracking-[0.25em] ${sub}`}>Scout Activity</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#1DB954] animate-pulse" />
          <span className="text-[9px] font-black text-[#1DB954]">LIVE</span>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-2 mb-3">
        {[
          { n: "22",  l: "Views/wk"  },
          { n: "4",   l: "Countries" },
          { n: "87%", l: "Match rate"},
        ].map(({ n, l }) => (
          <div key={l} className="text-center">
            <p className={`text-[15px] font-black ${hd}`}>{n}</p>
            <p className={`text-[8px] ${sub}`}>{l}</p>
          </div>
        ))}
      </div>

      {/* Sparkline */}
      <div className="mb-3 pb-3 border-b flex flex-col gap-1" style={{ borderColor: dark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)" }}>
        <div className="flex items-center justify-between">
          <span className={`text-[8px] font-bold uppercase tracking-widest ${sub}`}>This week</span>
          <span className="flex items-center gap-1 text-[9px] font-black text-[#1DB954]">
            <TrendingUp size={9} /> +34%
          </span>
        </div>
        <Sparkline data={weeklyData} width={228} height={28} />
      </div>

      {/* Activity feed */}
      <div className="space-y-1">
        {activity.map((item, i) => (
          <div key={i} className={`flex items-start gap-2.5 rounded-lg px-2 py-1.5 transition-colors cursor-default ${row}`}>
            <span className="text-[14px] leading-none mt-0.5">{item.flag}</span>
            <div className="flex-1 min-w-0">
              <p className={`text-[10px] font-bold leading-tight ${hd} truncate`}>{item.org}</p>
              <p className={`text-[9px] leading-snug ${sub} truncate`}>{item.action}</p>
            </div>
            <span className={`text-[8px] font-bold shrink-0 mt-0.5 ${sub}`}>{item.time}</span>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className={`mt-3 pt-3 border-t flex items-center justify-between ${divC}`} style={{ borderColor: dark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)" }}>
        <span className={`text-[9px] ${sub}`}>Weekly AI dispatch: <span className="text-[#1DB954] font-bold">Active</span></span>
        <ArrowUpRight size={12} className="text-[#1DB954]" />
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   CARD 3: Opportunity Match
═══════════════════════════════════════════════════════ */
export function OpportunityCard({ dark }) {
  const bg  = dark ? "bg-[#0E1A0E]/90 border-[#1DB954]/20" : "bg-white/95 border-[#1DB954]/25";
  const hd  = dark ? "text-white"                           : "text-[#0A1A0A]";
  const sub = dark ? "text-white/40"                        : "text-black/40";
  const tag = dark ? "bg-white/5"                           : "bg-black/4";

  /* Countdown state */
  const [hrs, setHrs] = useState(71);
  const [min, setMin] = useState(42);
  useEffect(() => {
    const t = setInterval(() => {
      setMin((m) => {
        if (m === 0) { setHrs((h) => (h > 0 ? h - 1 : 0)); return 59; }
        return m - 1;
      });
    }, 60000);
    return () => clearInterval(t);
  }, []);

  const matchPct = 87;

  return (
    <div className={`w-[240px] rounded-2xl border backdrop-blur-md p-4 shadow-xl ${bg}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-1.5">
          <GraduationCap size={13} className="text-[#1DB954]" />
          <span className={`text-[9px] font-black uppercase tracking-[0.25em] ${sub}`}>New Match</span>
        </div>
        <span className="rounded-full bg-[#1DB954]/15 border border-[#1DB954]/30 px-2 py-0.5 text-[8px] font-black text-[#1DB954]">
          ELIGIBILITY ✓
        </span>
      </div>

      {/* Match ring + details */}
      <div className="flex items-center gap-3 mb-4">
        <div className="relative shrink-0">
          <RingProgress pct={matchPct} size={52} stroke={4} />
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-[11px] font-black text-[#1DB954]">{matchPct}%</span>
          </div>
        </div>
        <div>
          <p className={`text-[12px] font-black leading-tight ${hd}`}>NCAA D1 Scholarship</p>
          <p className={`text-[10px] mt-0.5 ${sub}`}>University of Memphis</p>
          <p className="text-[11px] font-black text-[#1DB954] mt-1">$64,000 / yr</p>
        </div>
      </div>

      {/* Tags */}
      <div className="flex flex-wrap gap-1.5 mb-3">
        {["Basketball", "Full Ride", "USA 🇺🇸", "Div I"].map((t) => (
          <span key={t} className={`rounded-full px-2 py-0.5 text-[8px] font-bold ${tag} ${sub}`}>{t}</span>
        ))}
      </div>

      {/* Requirements bar */}
      <div className="space-y-1.5 mb-3">
        {[
          { label: "Academic",   pct: 97, ok: true  },
          { label: "Athletic",   pct: 92, ok: true  },
          { label: "Trust Level",pct: 100, ok: true },
        ].map(({ label, pct, ok }) => (
          <div key={label} className="flex items-center gap-2">
            <span className={`w-16 text-[8px] font-bold shrink-0 ${sub}`}>{label}</span>
            <div className={`flex-1 h-1 rounded-full ${dark ? "bg-white/8" : "bg-black/8"}`}>
              <div
                className="h-1 rounded-full bg-[#1DB954] transition-all duration-1000"
                style={{ width: `${pct}%` }}
              />
            </div>
            <CheckCircle2 size={9} className="text-[#1DB954] shrink-0" />
          </div>
        ))}
      </div>

      {/* Countdown */}
      <div className={`flex items-center justify-between rounded-xl px-3 py-2 ${dark ? "bg-white/5" : "bg-black/4"}`}>
        <div className="flex items-center gap-1.5">
          <Clock size={11} className="text-[#1DB954]" />
          <span className={`text-[9px] font-bold ${sub}`}>Deadline</span>
        </div>
        <span className="text-[11px] font-black text-[#1DB954] tabular-nums">
          {String(hrs).padStart(2,"0")}h {String(min).padStart(2,"0")}m
        </span>
      </div>

      {/* CTA */}
      <button className="mt-3 w-full rounded-full bg-[#1DB954] py-2.5 text-[9px] font-black uppercase tracking-[0.2em] text-black hover:bg-[#17a34a] transition-colors active:scale-95">
        Apply via AthloLink
      </button>
    </div>
  );
}
