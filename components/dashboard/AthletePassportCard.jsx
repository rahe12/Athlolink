"use client";

import { useRef, useState } from "react";
import { Download, Printer, ShieldCheck, QrCode, X, Sparkles, Check } from "lucide-react";

export default function AthletePassportCard({ profile, stats, isOpen, onClose }) {
  const cardRef = useRef(null);
  const [downloading, setDownloading] = useState(false);

  if (!isOpen || !profile) return null;

  const fullName = profile.full_name || stats?.user?.fullName || "Athlete";
  const position = profile.primary_position || "Position not set";
  const height = profile.height_cm ? `${profile.height_cm} cm` : "Not set";
  const wingspan = profile.wingspan_cm ? `${profile.wingspan_cm} cm` : "Not set";
  const ape = profile.wingspan_cm && profile.height_cm ? (parseFloat(profile.wingspan_cm) - parseFloat(profile.height_cm)).toFixed(1) : "—";
  const tier = profile.current_trust_tier || "L0";
  const tierLabel = ({ L0: "Profile created", L1: "Identity reviewed", L2: "Stats endorsed", L3: "Unavailable tier", L4: "Unavailable tier" })[tier] || "Profile status";
  const org = profile.organization_name || "No academy linked";
  const slug = profile.public_slug;
  const qrUrl = slug && typeof window !== "undefined" ? `${window.location.origin}/athletes/${slug}` : "";

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="max-w-xl w-full bg-[#0F110F] border border-white/15 rounded-3xl p-6 sm:p-8 relative shadow-2xl space-y-6">
        {/* Header Controls */}
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-[#1DB954]/20 text-[#1DB954]">
              <ShieldCheck size={18} />
            </span>
            <div>
              <h3 className="text-base font-black text-white">AthloLink athlete profile card</h3>
              <p className="text-[11px] text-white/50">Verification is shown by the tier status below.</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Printable Card Area */}
        <div
          ref={cardRef}
          id="passport-print-card"
          className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#121A12] via-[#0A0D0A] to-[#050605] border-2 border-[#1DB954]/40 p-6 sm:p-7 shadow-2xl text-white"
        >
          {/* Subtle Basketball Court Watermark */}
          <div className="absolute -right-12 -bottom-12 w-64 h-64 border-4 border-white/5 rounded-full pointer-events-none" />
          <div className="absolute right-16 bottom-16 w-32 h-32 border-2 border-white/5 rounded-full pointer-events-none" />

          {/* Top Brand Bar */}
          <div className="flex items-center justify-between pb-4 border-b border-white/10 relative z-10">
            <div className="flex items-center gap-2">
              <span className="h-6 w-6 rounded-lg bg-[#1DB954] text-black font-black flex items-center justify-center text-xs">
                A
              </span>
              <span className="font-black text-sm tracking-widest uppercase">AthloLink</span>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-white/10 text-white/70">
                Athlete Profile
              </span>
            </div>

            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1DB954]/20 border border-[#1DB954]/40 text-[#1DB954] text-[10px] font-black uppercase tracking-wider">
              <ShieldCheck size={12} /> {tier} · {tierLabel}
            </div>
          </div>

          {/* Core Athlete Identification */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 my-6 items-center relative z-10">
            <div className="sm:col-span-1 flex flex-col items-center sm:items-start text-center sm:text-left">
              <div className="h-24 w-24 rounded-2xl bg-gradient-to-br from-[#1DB954]/30 to-black border-2 border-[#1DB954] flex items-center justify-center text-3xl font-black text-[#1DB954] shadow-lg shadow-[#1DB954]/20">
                {stats?.user?.avatarUrl ? <img src={stats.user.avatarUrl} alt={`${fullName} profile`} className="h-full w-full rounded-2xl object-cover" /> : fullName[0]}
              </div>
              <span className="mt-2 text-[10px] font-bold text-white/40 uppercase tracking-widest">
                ID: {profile.fiba_or_fifa_id || `RW-AL-${profile.athlete_id?.slice(0, 6)}`}
              </span>
            </div>

            <div className="sm:col-span-2 space-y-1.5 text-center sm:text-left">
              <span className="text-[10px] font-black uppercase tracking-wider text-[#1DB954]">
                {profile.graduation_year ? `Class of ${profile.graduation_year} • ` : ""}{position}
              </span>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight">{fullName}</h2>
              <p className="text-xs text-white/60 font-medium">{org}</p>
              <p className="text-[11px] text-white/40 italic">
                {profile.headline || "Add a headline to complete your profile."}
              </p>
            </div>
          </div>

          {/* Biometrics & Combine Metric Strip */}
          <div className="grid grid-cols-4 gap-2 pt-4 border-t border-white/10 text-center relative z-10">
            <div className="p-2 rounded-xl bg-white/[0.04] border border-white/5">
              <span className="text-[9px] font-bold uppercase text-white/40 block">Height</span>
              <span className="text-sm font-black text-white">{height}</span>
            </div>
            <div className="p-2 rounded-xl bg-white/[0.04] border border-white/5">
              <span className="text-[9px] font-bold uppercase text-white/40 block">Wingspan</span>
              <span className="text-sm font-black text-white">{wingspan}</span>
            </div>
            <div className="p-2 rounded-xl bg-white/[0.04] border border-white/5">
              <span className="text-[9px] font-bold uppercase text-white/40 block">Ape Index</span>
              <span className="text-sm font-black text-[#1DB954]">+{ape} cm</span>
            </div>
            <div className="p-2 rounded-xl bg-white/[0.04] border border-white/5">
              <span className="text-[9px] font-bold uppercase text-white/40 block">Vertical</span>
              <span className="text-sm font-black text-white">—</span>
            </div>
          </div>

          {/* Public profile link */}
          <div className="flex items-center justify-between pt-5 mt-5 border-t border-white/10 relative z-10">
            <div className="space-y-0.5">
              <span className="text-[9px] font-mono text-white/40 block">PUBLIC PROFILE</span>
              <span className="text-[10px] text-white/70 font-semibold block">Share your athlete passport</span>
            </div>
            {qrUrl ? <a href={qrUrl} target="_blank" rel="noreferrer" className="h-14 rounded-xl bg-[#1DB954] px-4 flex items-center gap-2 text-xs font-bold text-black"><QrCode size={17} /> Open profile</a> : <span className="text-xs text-white/50">Profile link not set</span>}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-white/10 hover:bg-white/5 text-xs font-bold text-white transition-all"
          >
            Close
          </button>
          <button
            onClick={handlePrint}
            className="px-5 py-2.5 rounded-xl bg-[#1DB954] text-black text-xs font-black uppercase tracking-wider hover:brightness-110 active:scale-95 transition-all flex items-center gap-2 shadow-lg shadow-[#1DB954]/25"
          >
            <Printer size={15} />
            Print / Save as PDF
          </button>
        </div>
      </div>
    </div>
  );
}
