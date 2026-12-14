"use client";

import { useTheme } from "./ThemeProvider";
import { UserCheck, Globe, Activity, Shield, Trophy, CheckCircle2, CircleSlash2 } from "lucide-react";

const LEVELS = [
  { level: "L0", title: "Profile created", method: "Automatic account setup", description: "A profile exists. No identity document or performance record is verified.", available: true, icon: UserCheck },
  { level: "L1", title: "Identity reviewed", method: "Manual · platform administrator", description: "A reviewer inspects a passport or national ID and records a decision.", available: true, icon: Globe },
  { level: "L2", title: "Stats endorsed", method: "Manual · coach or academy", description: "A coach reviews saved season records and records an endorsement with notes.", available: true, icon: Activity },
  { level: "L3", title: "Biometric verification", method: "Unavailable · provider not connected", description: "Local OCR assists document review; biometric liveness checks are not configured.", available: false, icon: Shield },
  { level: "L4", title: "Combine certification", method: "Unavailable · CV analysis not connected", description: "Automated combine scoring, anti-splice analysis, and auditor approval are not configured.", available: false, icon: Trophy },
];

export default function VerificationLadder({ className = "", dark: darkProp }) {
  const { theme } = useTheme();
  const dark = darkProp !== undefined ? darkProp : theme === "dark";
  const text = dark ? "text-white" : "text-[#0A1A0A]";
  const muted = dark ? "text-white/55" : "text-black/55";
  return <section className={`w-full ${className}`} aria-labelledby="verification-capabilities-title">
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <span className="mb-3 inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.35em] text-[#1DB954]">AthloLink Credibility Standard</span>
        <h2 id="verification-capabilities-title" className={`text-2xl font-black tracking-tight sm:text-3xl ${text}`}>Verification capabilities</h2>
        <p className={`mt-2 max-w-2xl text-sm leading-relaxed ${muted}`}>L1 and L2 require a human review. Local OCR assists document review; liveness and CV combine verification are not connected.</p>
      </div>
      <span className="inline-flex shrink-0 items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/5 px-3 py-2 text-[10px] font-bold text-amber-300"><CircleSlash2 size={13} />L3–L4 unavailable</span>
    </div>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {LEVELS.map((item) => {
        const Icon = item.icon;
        return <article key={item.level} className={`rounded-2xl border p-4 ${item.available ? dark ? "border-[#1DB954]/20 bg-[#1DB954]/[0.035]" : "border-[#1DB954]/20 bg-[#1DB954]/[0.025]" : dark ? "border-white/8 bg-white/[0.02]" : "border-black/8 bg-black/[0.015]"}`}>
          <div className="mb-4 flex items-center justify-between">
            <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${item.available ? "bg-[#1DB954]/15 text-[#1DB954]" : "bg-white/5 text-white/35"}`}><Icon size={17} /></span>
            <span className={`text-[10px] font-black tracking-widest ${item.available ? "text-[#1DB954]" : "text-white/35"}`}>{item.level}</span>
          </div>
          <h3 className={`text-sm font-black ${text}`}>{item.title}</h3>
          <p className={`mt-1.5 text-[10px] font-bold ${item.available ? "text-[#1DB954]" : "text-amber-300/80"}`}>{item.method}</p>
          <p className={`mt-3 text-[11px] leading-relaxed ${muted}`}>{item.description}</p>
          {item.available && <CheckCircle2 aria-label="Available" size={14} className="mt-4 text-[#1DB954]" />}
        </article>;
      })}
    </div>
  </section>;
}
