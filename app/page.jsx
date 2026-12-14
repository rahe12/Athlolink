"use client";

import { useState } from "react";
import Link from "next/link";
import { useTheme } from "../components/ThemeProvider";
import Navbar from "../components/Navbar";
import VerificationLadder from "../components/VerificationLadder";
import {
  ArrowRight, Shield, Eye, Users, Building2, UserCheck, Globe,
  Zap, GraduationCap, Star, TrendingUp, CheckCircle2,
  Send, Instagram, Twitter, Facebook, Youtube, Lock, Trophy,
} from "lucide-react";

/* ═══════════════════════════════════════════════════════════════
   HERO SECTION — Hooper with Ball & African Map as Background
   - The hooper with the ball & African map outline goes directly behind the text section
   - Text has directional contrast scrim so headline & paragraph are 100% legible
   - Left side: Launch badge, bold title, requested paragraph, action buttons & live status
   - Right side: Open visual space showcasing the glowing African continent & hooper, with floating real-time HUD cards
   - Seamlessly responds to light and dark modes
═══════════════════════════════════════════════════════════════ */
function Hero({ dark }) {
  return (
    <section
      className={`relative min-h-[88vh] lg:min-h-screen overflow-hidden flex items-center justify-center pt-20 sm:pt-24 pb-12 sm:pb-16 transition-colors duration-300 ${
        dark ? "bg-[#060D06] text-white" : "bg-[#E8F2E8] text-[#0A1A0A]"
      }`}
      id="hero"
    >
      {/* ══════════════════════════════════════════════════════════
          1. HOOPER WITH BALL & AFRICAN MAP BACKGROUND LAYER
          Sits directly behind the headline & paragraph with contrast gradient
      ══════════════════════════════════════════════════════════ */}
      <div className="absolute inset-0 pointer-events-none select-none overflow-hidden z-0">
        
        {/* Desktop Hooper & African Map (widescreen 1672x941) */}
        <div
          className="hidden lg:block absolute inset-0 w-full h-full"
          style={{
            backgroundImage: "url('/hero-athlete.png')",
            backgroundPosition: "center center",
            backgroundSize: "cover",
            backgroundRepeat: "no-repeat",
            opacity: dark ? 0.92 : 0.75,
            mixBlendMode: dark ? "normal" : "multiply",
          }}
        />

        {/* Mobile & Tablet Hooper & African Map */}
        <div
          className="block lg:hidden absolute inset-0 w-full h-full"
          style={{
            backgroundImage: "url('/hero-athlete-mobile.png')",
            backgroundPosition: "center 20%",
            backgroundSize: "cover",
            backgroundRepeat: "no-repeat",
            opacity: dark ? 0.92 : 0.75,
            mixBlendMode: dark ? "normal" : "multiply",
          }}
        />

        {/* Ambient Emerald Radial Glow centered behind the basketball & African map */}
        <div
          className="absolute top-1/4 right-[10%] lg:right-[25%] -translate-y-1/2 w-[450px] lg:w-[850px] h-[450px] lg:h-[850px] rounded-full pointer-events-none"
          style={{
            background: "radial-gradient(circle, rgba(29,185,84,0.28) 0%, rgba(29,185,84,0.06) 50%, transparent 75%)",
            filter: "blur(60px)",
          }}
        />

        {/* Faint AthloLink "A" Watermark in the background */}
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] sm:w-[950px] lg:w-[1150px] h-[700px] sm:h-[950px] lg:h-[1150px] opacity-[0.04] pointer-events-none"
          style={{
            backgroundImage: "url('/logos/athlolink-icon.png')",
            backgroundRepeat: "no-repeat",
            backgroundPosition: "center",
            backgroundSize: "contain",
            filter: "grayscale(100%) brightness(2.2)",
          }}
        />

        {/* Curved Neon-Green Topographic Contour Wave Lines across bottom */}
        <svg
          className="absolute bottom-0 left-0 w-full h-36 sm:h-60 pointer-events-none overflow-hidden"
          viewBox="0 0 1440 260"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
        >
          <path d="M-50,260 C200,210 380,110 700,150 C1020,190 1250,90 1500,160" stroke="#1DB954" strokeWidth="1.2" strokeOpacity={dark ? 0.22 : 0.3} />
          <path d="M-50,235 C220,175 420,85 740,125 C1060,165 1290,70 1500,135" stroke="#1DB954" strokeWidth="1" strokeOpacity={dark ? 0.18 : 0.24} />
          <path d="M-50,210 C240,140 460,60 780,100 C1100,140 1330,50 1500,110" stroke="#1DB954" strokeWidth="0.8" strokeOpacity={dark ? 0.13 : 0.18} />
          <path d="M-50,185 C260,105 500,35 820,75 C1140,115 1370,30 1500,85" stroke="#1DB954" strokeWidth="0.8" strokeOpacity={dark ? 0.08 : 0.12} />
        </svg>

        {/* Desktop Directional Contrast Scrim */}
        <div
          className="hidden lg:block absolute inset-0"
          style={{
            background: dark
              ? "linear-gradient(to right, #060D06 0%, rgba(6,13,6,0.90) 35%, rgba(6,13,6,0.25) 65%, rgba(6,13,6,0.70) 100%)"
              : "linear-gradient(to right, rgba(240,247,240,0.95) 0%, rgba(240,247,240,0.80) 35%, rgba(240,247,240,0.10) 65%, rgba(240,247,240,0.50) 100%)",
          }}
        />

        {/* Mobile & Tablet Contrast Scrim */}
        <div
          className="block lg:hidden absolute inset-0"
          style={{
            background: dark
              ? "linear-gradient(to bottom, rgba(6,13,6,0.80) 0%, rgba(6,13,6,0.30) 40%, rgba(6,13,6,0.75) 100%)"
              : "linear-gradient(to bottom, rgba(240,247,240,0.90) 0%, rgba(240,247,240,0.20) 40%, rgba(240,247,240,0.80) 100%)",
          }}
        />

        {/* Top & Bottom blends into navbar and next section */}
        <div className={`absolute inset-x-0 top-0 h-24 sm:h-28 pointer-events-none ${
          dark ? "bg-gradient-to-b from-[#060D06] to-transparent" : "bg-gradient-to-b from-[#F0F7F0] to-transparent"
        }`} />
        <div className={`absolute inset-x-0 bottom-0 h-24 sm:h-32 pointer-events-none ${
          dark ? "bg-gradient-to-t from-[#060D06] via-[#060D06]/80 to-transparent" : "bg-gradient-to-t from-[#F0F7F0] via-[#F0F7F0]/80 to-transparent"
        }`} />
      </div>

      {/* ══════════════════════════════════════════════════════════
          2. FOREGROUND CONTENT — Sits cleanly on top of the hooper background
      ══════════════════════════════════════════════════════════ */}
      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8 lg:px-10 w-full">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          
          {/* ─────────────────────────────────────
              LEFT COLUMN (7 cols): Clean, Uncluttered Copy & CTAs
              "Your Game. Verified. Globally Seen."
          ───────────────────────────────────── */}
          <div className="lg:col-span-7 flex flex-col justify-center text-left max-w-2xl">
            
            {/* Launch badge */}
            <div className={`mb-4 sm:mb-6 inline-flex w-fit items-center gap-2.5 rounded-full border px-3.5 sm:px-4 py-1.5 backdrop-blur-md ${
              dark
                ? "border-[#1DB954]/30 bg-[#1DB954]/10 text-[#1DB954]"
                : "border-[#1DB954]/40 bg-[#1DB954]/15 text-[#14833b]"
            }`}>
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#1DB954] opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#1DB954]" />
              </span>
              <span className="text-[10px] font-black uppercase tracking-[0.24em] sm:tracking-[0.28em]">
                Now Live · Kigali, Rwanda · 2026
              </span>
            </div>

            {/* Headline */}
            <h1 className={`text-3xl sm:text-5xl lg:text-[4.2rem] xl:text-[4.8rem] font-black leading-[1.04] sm:leading-[1.02] tracking-tighter mb-4 sm:mb-6 ${
              dark ? "text-white" : "text-[#0A1A0A]"
            }`}>
              Your Game.<br />
              <span className="text-[#1DB954] drop-shadow-[0_0_35px_rgba(29,185,84,0.35)]">Verified.</span><br />
              <span className={`text-2xl sm:text-4xl lg:text-[2.9rem] ${dark ? "text-white/40" : "text-black/40"}`}>
                Globally Seen.
              </span>
            </h1>

            {/* Sub-headline paragraph (requested specifically by user) */}
            <p className={`text-sm sm:text-base lg:text-lg leading-relaxed mb-6 sm:mb-8 max-w-xl ${
              dark ? "text-white/85" : "text-black/85"
            }`}>
              AI identity verification, CV combine analytics, and an active scout dispatch engine —
              turning African athletic talent into globally trusted credentials.
            </p>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 mb-6 sm:mb-8">
              <Link
                href="/signup"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1DB954] px-7 py-3.5 sm:px-8 sm:py-4 text-xs font-black uppercase tracking-[0.2em] text-black hover:bg-[#17a34a] transition-all hover:shadow-[0_0_35px_rgba(29,185,84,0.45)] active:scale-95 text-center"
              >
                Get Verified Free <ArrowRight size={14} />
              </Link>
              <a
                href="#credibility-standard"
                className={`inline-flex items-center justify-center gap-2 rounded-full border px-6 py-3.5 sm:px-7 sm:py-4 text-xs font-black uppercase tracking-[0.2em] backdrop-blur-md transition-all text-center ${
                  dark
                    ? "border-white/20 bg-black/40 text-white/80 hover:text-white hover:border-white/40 hover:bg-white/[0.05]"
                    : "border-black/15 bg-white/70 text-black/80 hover:text-black hover:border-black/30 hover:bg-black/[0.03]"
                }`}
              >
                Credibility Standard ↓
              </a>
            </div>

            {/* Micro Live Status Indicator Strip */}
            <div className="flex items-center gap-4 sm:gap-6 text-[11px] font-bold">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#1DB954] animate-pulse" />
                <span className={dark ? "text-white/60" : "text-black/60"}>150+ Verified Profiles</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#1DB954]" />
                <span className={dark ? "text-white/60" : "text-black/60"}>20+ Active Scout Partners</span>
              </div>
            </div>

          </div>

          {/* ─────────────────────────────────────
              RIGHT COLUMN (5 cols):
              Floating Sports-Tech HUD Cards in Open Negative Space (Desktop Only)
          ───────────────────────────────────── */}
          <div className="hidden lg:flex lg:col-span-5 relative flex-col items-end justify-center gap-5">
            
            {/* Card 1: Live Scouts Activity HUD */}
            <div
              className={`rounded-2xl border p-4 backdrop-blur-xl shadow-2xl w-full max-w-[250px] transition-all duration-300 ${
                dark
                  ? "border-white/10 bg-[#060D06]/85 text-white shadow-[0_16px_36px_rgba(0,0,0,0.8)]"
                  : "border-black/10 bg-white/90 text-black shadow-[0_16px_36px_rgba(0,0,0,0.08)]"
              }`}
              style={{
                boxShadow: dark ? "0 16px 36px rgba(0, 0, 0, 0.8), inset 0 0 0 1px rgba(29,185,84,0.22)" : "0 16px 36px rgba(0, 0, 0, 0.08)",
                animation: "floatSlow 6s ease-in-out infinite",
              }}
            >
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#1DB954] opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-[#1DB954]" />
                  </span>
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#1DB954]">Live Scouts</span>
                </div>
                <span className={`text-[8px] font-bold ${dark ? "text-white/40" : "text-black/40"}`}>Real-time</span>
              </div>
              {[
                { flag: "🇫🇷", name: "Paris Scout", action: "Viewed profile", t: "2m" },
                { flag: "🇺🇸", name: "NBA Partner", action: "Shortlisted", t: "8m" },
              ].map((s, i) => (
                <div key={i} className="flex items-center gap-2 mt-2">
                  <span className="text-xs leading-none">{s.flag}</span>
                  <div className="flex-1 min-w-0">
                    <p className={`text-[11px] font-bold truncate ${dark ? "text-white" : "text-black"}`}>{s.name}</p>
                    <p className={`text-[8px] truncate ${dark ? "text-white/40" : "text-black/50"}`}>{s.action} · {s.t}</p>
                  </div>
                </div>
              ))}
              <div className="mt-3 flex items-end gap-1 h-3.5">
                {[4, 6, 9, 7, 11, 8, 12, 10].map((v, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-sm bg-[#1DB954]"
                    style={{ height: `${v * 8}%`, opacity: 0.4 + i * 0.08 }}
                  />
                ))}
              </div>
            </div>

            {/* Card 2: Scout Match Prospect HUD */}
            <div
              className={`rounded-2xl border p-4 backdrop-blur-xl shadow-2xl w-full max-w-[250px] transition-all duration-300 ${
                dark
                  ? "border-white/10 bg-[#060D06]/88 text-white shadow-[0_16px_36px_rgba(0,0,0,0.8)]"
                  : "border-black/10 bg-white/92 text-black shadow-[0_16px_36px_rgba(0,0,0,0.08)]"
              }`}
              style={{
                boxShadow: dark ? "0 16px 36px rgba(0, 0, 0, 0.8), inset 0 0 0 1px rgba(255,255,255,0.1)" : "0 16px 36px rgba(0, 0, 0, 0.08)",
                animation: "floatSlow 5.5s ease-in-out infinite 2s",
              }}
            >
              <div className="flex items-start gap-3">
                <svg width="42" height="42" viewBox="0 0 46 46" className="shrink-0">
                  <circle cx="23" cy="23" r="19" fill="none" stroke="rgba(29,185,84,0.15)" strokeWidth="3.5" />
                  <circle
                    cx="23" cy="23" r="19"
                    fill="none" stroke="#1DB954" strokeWidth="3.5"
                    strokeDasharray="119.4" strokeDashoffset="29.9"
                    strokeLinecap="round" transform="rotate(-90 23 23)"
                  />
                  <text x="23" y="27" textAnchor="middle" fill={dark ? "white" : "#0A1A0A"} fontSize="9" fontWeight="900">75%</text>
                </svg>
                <div className="flex-1 min-w-0">
                  <p className="text-[8px] font-black uppercase tracking-widest text-[#1DB954] mb-0.5">Top Match</p>
                  <p className={`text-[12px] font-bold leading-tight truncate ${dark ? "text-white" : "text-black"}`}>NCAA D1 Prospect</p>
                  <p className={`text-[8px] mt-0.5 ${dark ? "text-white/40" : "text-black/50"}`}>Dossier Dispatched</p>
                </div>
              </div>
            </div>

          </div>

        </div>
      </div>

      {/* ── Seamless Bottom Transition into Marquee ── */}
      <div
        className={`pointer-events-none absolute bottom-0 inset-x-0 h-24 z-20 ${
          dark ? "bg-gradient-to-t from-[#060D06] to-transparent" : "bg-gradient-to-t from-[#F0F7F0] to-transparent"
        }`}
      />
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   PLATFORM PILLARS & METRICS — Extracted from Hero to remove disorder
   Presents the 3 core platform capabilities and the 4 key metrics
═══════════════════════════════════════════════════════════════ */
function PlatformPillars({ dark }) {
  const bg = dark ? "bg-[#080E08] border-white/5" : "bg-white border-black/5";
  const cardBg = dark
    ? "bg-white/[0.02] border-white/10 hover:border-[#1DB954]/40"
    : "bg-[#F9FCF9] border-black/10 hover:border-[#1DB954]/50 shadow-sm";
  const headColor = dark ? "text-white" : "text-[#0A1A0A]";
  const subColor = dark ? "text-white/60" : "text-black/65";

  const pillars = [
    {
      icon: Globe,
      tag: "Athlete profile",
      title: "All-in-One Athlete Profile",
      desc: "A profile for basketball identity, measurements, season statistics, opportunities, applications, and highlight videos.",
    },
    {
      icon: Shield,
      tag: "Manual identity review",
      title: "A Clear Verification Process",
      desc: "Local OCR extracts ID text to support platform administrators. Human review is required; biometric matching and liveness checks are not configured.",
    },
    {
      icon: Zap,
      tag: "Recruitment tools",
      title: "Connect Through Scout Workflows",
      desc: "Scouts can discover athlete profiles, shortlist prospects, manage opportunities, and contact athletes through platform messaging.",
    },
  ];

  const stats = [
    { n: "L0–L2", label: "Available trust tiers" },
    { n: "20+",  label: "Scout Partners"     },
    { n: "5",    label: "Countries Live"     },
    { n: "L0–L4",label: "Trust Ladder"       },
  ];

  return (
    <section className={`py-20 lg:py-24 border-b ${bg}`} id="platform-pillars">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        
        {/* Header */}
        <div className="mb-12 max-w-2xl">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#1DB954]/30 bg-[#1DB954]/10 px-3.5 py-1 text-[10px] font-black uppercase tracking-[0.3em] text-[#1DB954]">
            The AthloLink Advantage
          </div>
          <h2 className={`text-3xl sm:text-4xl font-black tracking-tighter ${headColor}`}>
            Built for African talent.<br />
            <span className="text-[#1DB954]">Verified for global recruitment.</span>
          </h2>
        </div>

        {/* 3 Pillars Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {pillars.map((p) => {
            const Icon = p.icon;
            return (
              <div
                key={p.title}
                className={`flex flex-col justify-between rounded-2xl border p-6 sm:p-7 transition-all duration-300 ${cardBg}`}
              >
                <div>
                  <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#1DB954]/15 text-[#1DB954]">
                    <Icon size={22} />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#1DB954] block mb-2">
                    {p.tag}
                  </span>
                  <h3 className={`text-lg font-black tracking-tight mb-3 ${headColor}`}>
                    {p.title}
                  </h3>
                  <p className={`text-sm leading-relaxed ${subColor}`}>
                    {p.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* 4 Stats Strip */}
        <div className={`grid grid-cols-2 lg:grid-cols-4 gap-4 p-6 sm:p-8 rounded-2xl border ${
          dark ? "border-white/10 bg-white/[0.02]" : "border-black/10 bg-[#F4F9F4]"
        }`}>
          {stats.map((s) => (
            <div key={s.label} className="text-center sm:text-left">
              <p className="text-2xl sm:text-3xl font-black text-[#1DB954] tracking-tight">{s.n}</p>
              <p className={`text-[10px] font-bold uppercase tracking-widest mt-1 ${dark ? "text-white/45" : "text-black/50"}`}>
                {s.label}
              </p>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   FEATURED ATHLETE SPOTLIGHT — Kofi Mensah Success Story
   Extracted from Hero to give it the prestige and focus it deserves
═══════════════════════════════════════════════════════════════ */
function AthleteSpotlight({ dark }) {
  const bg = dark ? "bg-[#060D06] border-white/5" : "bg-[#F0F7F0] border-black/5";
  const cardBg = dark
    ? "bg-gradient-to-r from-black/80 via-[#0A110A] to-black/80 border-white/10"
    : "bg-white border-black/10 shadow-lg";

  return (
    <section className={`py-16 sm:py-20 border-b ${bg}`} id="athlete-spotlight">
      <div className="mx-auto max-w-5xl px-5 sm:px-8">
        <div className={`relative rounded-3xl border p-8 sm:p-12 overflow-hidden ${cardBg}`}>
          {/* Subtle green ambient light */}
          <div
            className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full"
            style={{
              background: "radial-gradient(circle, rgba(29,185,84,0.18) 0%, transparent 70%)",
              filter: "blur(40px)",
            }}
          />

          <div className="relative z-10 flex flex-col md:flex-row items-center gap-8 justify-between">
            <div className="flex-1 max-w-2xl">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-2xl font-serif text-[#1DB954] leading-none">“</span>
                <span className="text-[10px] font-black uppercase tracking-[0.3em] text-[#1DB954]">
                  Verified Success Story
                </span>
              </div>
              <blockquote className={`text-lg sm:text-xl font-medium leading-relaxed mb-6 ${
                dark ? "text-white/90" : "text-[#0A1A0A]"
              }`}>
                "AthloLink helped me get discovered and connect with a coach who believed in me. Today, I'm playing college basketball in the US."
              </blockquote>
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-full bg-[#1DB954]/20 border border-[#1DB954]/40 flex items-center justify-center text-sm font-black text-[#1DB954]">
                  KM
                </div>
                <div>
                  <h4 className={`text-base font-black ${dark ? "text-white" : "text-[#0A1A0A]"}`}>
                    Kofi Mensah
                  </h4>
                  <div className="flex items-center gap-2 text-xs">
                    <span className={dark ? "text-white/50" : "text-black/55"}>Point Guard · Ghana</span>
                    <span className={dark ? "text-white/20" : "text-black/20"}>·</span>
                    <span className="text-[#1DB954] font-black tracking-widest text-xs">★★★★★</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Credential Seal */}
            <div className={`shrink-0 rounded-2xl border p-5 flex flex-col items-center justify-center text-center ${
              dark ? "border-[#1DB954]/30 bg-[#1DB954]/10" : "border-[#1DB954]/40 bg-[#1DB954]/10"
            }`}>
              <Trophy size={28} className="text-[#1DB954] mb-2" />
              <span className="text-[10px] font-black uppercase tracking-wider text-[#1DB954]">Verified Status</span>
              <span className={`text-lg font-black tracking-tight ${dark ? "text-white" : "text-black"}`}>L4 Elite Certified</span>
              <span className={`text-[9px] mt-1 ${dark ? "text-white/50" : "text-black/60"}`}>NCAA D1 Roster Placement</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   TRUST BAR — real logos + infinite marquee animation
═══════════════════════════════════════════════════════════════ */
function TrustBar({ dark }) {
  const partners = [
    { type: "image", src: "/logos/basketball-africa-league-logo-png.png", alt: "Basketball Africa League", label: "Basketball Africa League" },
    { type: "image", src: "/logos/FERWABA_logo.png", alt: "FERWABA", label: "Rwanda Basketball Federation" },
    { type: "image", src: "/logos/Tigers_BBC_logo.png", alt: "Tigers BBC", label: "Tigers Basketball Club" },
    { type: "text", icon: "🌍", label: "FIBA" },
    { type: "text", icon: "🏀", label: "NBA" },
    { type: "text", icon: "⚡", label: "Nike" },
    { type: "text", icon: "✦", label: "Spalding" },
  ];

  return (
    <section className={`border-b transition-colors duration-300 ${dark ? "bg-[#080E08] border-white/5" : "bg-white border-black/6"}`}>
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10 py-10 sm:py-12">
        {/* Header row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <p className={`text-[10px] font-black uppercase tracking-[0.4em] ${dark ? "text-white/25" : "text-black/35"}`}>
            Trusted by organizations that believe in African talent
          </p>
          <span className={`text-[10px] font-bold ${dark ? "text-white/20" : "text-black/30"}`}>
            7 verified partners
          </span>
        </div>

        {/* Partner grid */}
        <div className={`grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-7 rounded-2xl overflow-hidden border ${dark ? "border-white/5" : "border-black/8"}`}>
          {partners.map((p, i) => (
            <div
              key={i}
              className={`flex flex-col items-center justify-center gap-2 py-6 px-3 transition-colors duration-200 ${
                dark
                  ? "bg-[#080E08] hover:bg-white/[0.03]"
                  : "bg-white hover:bg-[#F9FCF9]"
              } ${i < partners.length - 1 ? (dark ? "border-r border-white/5" : "border-r border-black/8") : ""}`}
            >
              {p.type === "image" ? (
                <>
                  <img
                    src={p.src}
                    alt={p.alt}
                    className={`h-8 w-auto max-w-[80px] object-contain ${
                      dark ? "brightness-0 invert opacity-20" : "opacity-25"
                    }`}
                    draggable={false}
                  />
                  <span className={`text-[9px] font-bold text-center leading-tight ${dark ? "text-white/20" : "text-black/30"}`}>
                    {p.label}
                  </span>
                </>
              ) : (
                <>
                  <span className="text-lg leading-none">{p.icon}</span>
                  <span className={`text-[11px] font-black uppercase tracking-widest ${dark ? "text-white/25" : "text-black/35"}`}>
                    {p.label}
                  </span>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   HOW IT WORKS
═══════════════════════════════════════════════════════════════ */
function HowItWorks({ dark }) {
  const bg        = dark ? "bg-[#0A0A0A]"                                       : "bg-[#F4F9F4]";
  const cardBg    = dark ? "bg-[#111] border-white/8 hover:border-[#1DB954]/30" : "bg-white border-black/6 hover:border-[#1DB954]/30 shadow-sm";
  const numColor  = dark ? "text-white/10"                                       : "text-black/8";
  const headColor = dark ? "text-white"                                          : "text-[#0A1A0A]";
  const subColor  = dark ? "text-white/40"                                       : "text-black/40";

  const steps = [
    { num: "01", icon: <UserCheck size={22} className="text-[#1DB954]" />, title: "Create Your Profile",         desc: "Sign up as athlete, coach, academy, or scout. Build a rich digital passport with positions, stats, highlights, and academic records." },
    { num: "02", icon: <Shield    size={22} className="text-[#1DB954]" />, title: "Request Identity Review",       desc: "Upload a passport or national ID for a platform administrator to review. Upload alone does not verify identity." },
    { num: "03", icon: <Zap       size={22} className="text-[#1DB954]" />, title: "Record Season Statistics",          desc: "Add season records to your profile. An authorized coach can review and endorse them with a note." },
    { num: "04", icon: <Eye       size={22} className="text-[#1DB954]" />, title: "Use Scout Workflows", desc: "Scouts can discover athlete profiles, shortlist prospects, review opportunities, and contact athletes through the platform." },
  ];

  return (
    <section className={`py-24 sm:py-32 ${bg}`} id="combine">
      <div className="mx-auto max-w-7xl px-5 lg:px-10">
        <div className="mb-14 max-w-xl">
          <p className="mb-3 text-[11px] font-black uppercase tracking-[0.4em] text-[#1DB954]">How It Works</p>
          <h2 className={`text-4xl sm:text-5xl font-black tracking-tighter ${headColor}`}>
            From the court<br />to the world stage.
          </h2>
          <p className={`mt-4 text-base ${subColor}`}>
            Build a profile, request manual review, and connect through recruitment workflows.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {steps.map((step) => (
            <div key={step.num} className={`group relative rounded-2xl border p-6 transition-all duration-300 ${cardBg}`}>
              <span className={`mb-3 block text-5xl font-black leading-none ${numColor}`}>{step.num}</span>
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#1DB954]/10 group-hover:bg-[#1DB954]/20 transition-colors">
                {step.icon}
              </div>
              <h3 className={`mb-2 text-[15px] font-bold ${headColor}`}>{step.title}</h3>
              <p className={`text-sm leading-relaxed ${subColor}`}>{step.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   SOLUTIONS
═══════════════════════════════════════════════════════════════ */
function Solutions({ dark }) {
  const bg        = dark ? "bg-[#0D0D0D]"                                          : "bg-white";
  const cardBg    = dark ? "bg-[#111] border-white/8 hover:border-[#1DB954]/25"    : "bg-[#F4F9F4] border-black/5 hover:border-[#1DB954]/25";
  const headColor = dark ? "text-white"                                             : "text-[#0A1A0A]";
  const subColor  = dark ? "text-white/40"                                          : "text-black/40";

  const cards = [
    { icon: <Users     size={26} className="text-[#1DB954]" />, tag: "Athletes",          title: "Build Your Athlete Profile",      desc: "Create a profile with athlete details, season statistics, measurements, and highlight videos. Identity and stats verification require supported manual review.",  cta: "Create Athlete Profile", href: "/signup" },
    { icon: <Building2 size={26} className="text-[#1DB954]" />, tag: "Academies & Schools", title: "Manage & Showcase Talent",        desc: "Manage an organization roster, work with coaches, review statistics, and connect with scouts through platform workflows.", cta: "Register Your Academy",  href: "/signup" },
    { icon: <Eye       size={26} className="text-[#1DB954]" />, tag: "Scouts & Recruiters", title: "Discover Athlete Prospects",    desc: "Search athlete profiles, inspect available information, shortlist prospects, manage opportunities, and contact athletes.",  cta: "Start Scouting Free",    href: "/signup" },
  ];

  return (
    <section className={`py-24 sm:py-32 ${bg}`} id="academies">
      <div className="mx-auto max-w-7xl px-5 lg:px-10">
        <div className="mb-14 text-center">
          <p className="mb-3 text-[11px] font-black uppercase tracking-[0.4em] text-[#1DB954]">Solutions</p>
          <h2 className={`text-4xl sm:text-5xl font-black tracking-tighter ${headColor}`}>One platform. Every role.</h2>
          <p className={`mt-4 max-w-md mx-auto ${subColor}`}>
            AthloLink serves every stakeholder in African basketball recruitment with purpose-built tools.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {cards.map((c) => (
            <div key={c.tag} className={`flex flex-col rounded-2xl border p-7 transition-all duration-300 ${cardBg}`}>
              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1DB954]/10 p-3">{c.icon}</div>
              <span className="mb-2 text-[10px] font-black uppercase tracking-widest text-[#1DB954]">{c.tag}</span>
              <h3 className={`mb-3 text-lg font-black ${headColor}`}>{c.title}</h3>
              <p className={`flex-1 mb-6 text-sm leading-relaxed ${subColor}`}>{c.desc}</p>
              <Link href={c.href} className="inline-flex items-center gap-2 text-[11px] font-black uppercase tracking-widest text-[#1DB954] hover:gap-3 transition-all">
                {c.cta} <ArrowRight size={12} />
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   TRUST LADDER — 5-Level Credibility Progression Standard
═══════════════════════════════════════════════════════════════ */
function TrustLadder({ dark }) {
  const bg        = dark ? "bg-[#0A0A0A]"           : "bg-[#F4F9F4]";
  const headColor = dark ? "text-white"              : "text-[#0A1A0A]";
  const subColor  = dark ? "text-white/40"           : "text-black/40";
  const tierBg    = dark ? "bg-white/[0.02] border-white/8" : "bg-white border-black/6";

  const tiers = [
    {
      level: "L0",
      name: "Profile Created",
      desc: "Account and profile created; identity is not yet reviewed",
      icon: <UserCheck size={18} />,
      col: "text-[#1DB954] border-[#1DB954]/40 bg-[#1DB954]/10",
      status: "Automatic setup",
      state: "verified",
    },
    {
      level: "L1",
      name: "Identity Reviewed",
      desc: "Passport or national ID manually reviewed by platform staff",
      icon: <Globe size={18} />,
      col: "text-[#1DB954] border-[#1DB954]/40 bg-[#1DB954]/10",
      status: "Manual review",
      state: "verified",
    },
    {
      level: "L2",
      name: "Stats Endorsed",
      desc: "Coach manually reviews saved season statistics and records a note",
      icon: <TrendingUp size={18} />,
      col: "text-[#1DB954] border-[#1DB954]/40 bg-[#1DB954]/10",
      status: "Manual review",
      state: "verified",
    },
    {
      level: "L3",
      name: "Biometric identity",
      desc: "Local OCR assists document review; biometric matching and liveness checks are not configured",
      icon: <Shield size={18} />,
      col: "text-[#1DB954] border-[#1DB954]/60 bg-[#1DB954]/15 shadow-[0_0_15px_rgba(29,185,84,0.3)]",
      status: "Unavailable",
      state: "inactive",
    },
    {
      level: "L4",
      name: "CV combine review",
      desc: "Computer-vision analysis and certification are not configured",
      icon: <Trophy size={18} />,
      col: "text-amber-300 border-amber-400/50 bg-amber-400/10",
      status: "Unavailable",
      state: "inactive",
      elite: true,
    },
  ];

  return (
    <section className={`py-24 sm:py-32 ${bg}`} id="standard">
      <div className="mx-auto max-w-7xl px-5 lg:px-10">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          
          <div className="lg:col-span-5">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#1DB954]/30 bg-[#1DB954]/10 px-3.5 py-1 text-[10px] font-black uppercase tracking-[0.3em] text-[#1DB954]">
              Progression Standard
            </div>
            <h2 className={`text-4xl sm:text-5xl font-black tracking-tighter mb-6 leading-tight ${headColor}`}>
              Five levels to<br /><span className="text-[#1DB954]">global credibility.</span>
            </h2>
            <p className={`text-base leading-relaxed mb-8 max-w-md ${subColor}`}>
              From government ID verification to smartphone computer-vision combine tests.
              Each level adds cryptographically backed proof that international scouts, colleges, and clubs trust implicitly.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link
                href="/trust"
                className="inline-flex items-center gap-2 rounded-full bg-[#1DB954] px-6 py-3.5 text-[11px] font-black uppercase tracking-[0.2em] text-black hover:bg-[#17a34a] transition-all hover:shadow-[0_0_24px_rgba(29,185,84,0.35)]"
              >
                Verification Framework <ArrowRight size={13} />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col gap-3 relative">
            {/* Connecting progression vertical bar on left of cards for desktop */}
            <div className="hidden sm:block absolute left-8 top-8 bottom-8 w-0.5 bg-white/10 -z-0">
              <div className="h-4/5 bg-gradient-to-b from-[#1DB954] via-[#1DB954] to-[#1DB954]/40" />
            </div>

            {tiers.map((t) => (
              <div
                key={t.level}
                className={`relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border p-4 sm:p-5 transition-all duration-300 ${tierBg} ${
                  t.pulse
                    ? "border-[#1DB954]/50 bg-[#1DB954]/[0.06] ring-1 ring-[#1DB954]/30 shadow-[0_4px_24px_rgba(29,185,84,0.15)]"
                    : t.elite
                    ? "border-amber-400/30 bg-amber-400/[0.03] hover:border-amber-400/50"
                    : "hover:border-white/20"
                }`}
              >
                <div className="flex items-start sm:items-center gap-4 min-w-0">
                  {/* Distinct Level Icon */}
                  <div className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${t.col}`}>
                    {t.icon}
                    {t.pulse && (
                      <span className="absolute -top-1 -right-1 flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#1DB954] opacity-75" />
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-[#1DB954]" />
                      </span>
                    )}
                    {t.elite && (
                      <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-amber-400 text-black">
                        ★
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-[11px] font-black uppercase tracking-widest text-[#1DB954]">
                        {t.level}
                      </span>
                      <span className="text-white/30 text-xs">·</span>
                      <span className={`text-[15px] font-black tracking-tight ${headColor}`}>
                        {t.name}
                      </span>
                    </div>
                    <p className={`text-xs leading-relaxed truncate sm:whitespace-normal ${subColor}`}>
                      {t.desc}
                    </p>
                  </div>
                </div>

                {/* Status Badge */}
                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-wider border ${
                      t.pulse
                        ? "border-[#1DB954]/50 bg-[#1DB954]/20 text-[#1DB954]"
                        : t.elite
                        ? "border-amber-400/40 bg-amber-400/10 text-amber-300"
                        : "border-white/10 bg-white/5 text-white/70"
                    }`}
                  >
                    {t.status}
                  </span>
                </div>
              </div>
            ))}
          </div>

        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   PRICING
═══════════════════════════════════════════════════════════════ */
function Pricing({ dark }) {
  const bg           = dark ? "bg-[#0D0D0D]"             : "bg-white";
  const headColor    = dark ? "text-white"                : "text-[#0A1A0A]";
  const subColor     = dark ? "text-white/40"             : "text-black/40";
  const cardBg       = dark ? "bg-[#111] border-white/8"  : "bg-[#F4F9F4] border-black/6";
  const featureColor = dark ? "text-white/60"             : "text-black/60";

  const plans = [
    { name: "Scout Free",      price: "$0",  period: "forever",    tag: "For Scouts & Recruiters", desc: "Zero payment barrier. Search verified L2–L4 talent and shortlist up to 5 prospects.",          features: ["Browse verified profiles", "Inspect CV proof clips", "Shortlist 5 prospects", "Weekly dispatch emails"],            cta: "Start Free",       highlight: false },
    { name: "Scout Pro",       price: "$39", period: "/ month",    tag: "Active Scouts & Clubs",    desc: "Unlimited comparison, CRM, and outreach. Admins can grant VIP access free.",                   features: ["Unlimited prospect comparison", "CRM & outreach tools", "Full dossier exports", "Admin VIP override eligible"],    cta: "Start Pro",        highlight: true  },
    { name: "Academy License", price: "$15", period: "/ month",    tag: "Academies & Schools",      desc: "Free 3-month pilot. Roster OS, opponent scouting, and shot charts included.",                  features: ["Free 3-month pilot", "Full roster management", "CV combine hosting", "Opponent scouting OS"],                       cta: "Start Free Pilot", highlight: false },
  ];

  return (
    <section className={`py-24 sm:py-32 ${bg}`} id="pricing">
      <div className="mx-auto max-w-7xl px-5 lg:px-10">
        <div className="mb-14 text-center">
          <p className="mb-3 text-[11px] font-black uppercase tracking-[0.4em] text-[#1DB954]">Pricing</p>
          <h2 className={`text-4xl sm:text-5xl font-black tracking-tighter ${headColor}`}>Africa-matched pricing.</h2>
          <p className={`mt-4 max-w-md mx-auto ${subColor}`}>
            MTN MoMo · Airtel Money · M-Pesa · International cards. Payments built for Africa.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {plans.map((plan) => (
            <div key={plan.name} className={`flex flex-col rounded-2xl border p-7 transition-all ${cardBg} ${plan.highlight ? "ring-1 ring-[#1DB954]/40" : ""}`}>
              <div className="mb-6">
                <span className="mb-2 block text-[10px] font-black uppercase tracking-widest text-[#1DB954]">{plan.tag}</span>
                <h3 className={`text-lg font-black mb-1 ${headColor}`}>{plan.name}</h3>
                <div className="flex items-baseline gap-1 mb-3">
                  <span className={`text-4xl font-black ${headColor}`}>{plan.price}</span>
                  <span className={`text-sm ${subColor}`}>{plan.period}</span>
                </div>
                <p className={`text-sm ${subColor}`}>{plan.desc}</p>
              </div>
              <ul className="flex-1 space-y-2.5 mb-7">
                {plan.features.map((f) => (
                  <li key={f} className={`flex items-center gap-2.5 text-sm ${featureColor}`}>
                    <CheckCircle2 size={14} className="text-[#1DB954] shrink-0" /> {f}
                  </li>
                ))}
              </ul>
              <Link
                href="/signup"
                className={`w-full rounded-full py-3 text-center text-[11px] font-black uppercase tracking-[0.2em] transition-all ${
                  plan.highlight
                    ? "bg-[#1DB954] text-black hover:bg-[#17a34a] hover:shadow-[0_0_20px_rgba(29,185,84,0.3)]"
                    : dark
                    ? "border border-white/10 text-white/60 hover:text-white hover:border-white/20"
                    : "border border-black/10 text-black/60 hover:text-black hover:border-black/20"
                }`}
              >
                {plan.cta}
              </Link>
            </div>
          ))}
        </div>
        <p className={`mt-8 text-center text-sm ${subColor}`}>
          Account creation is automatic. Identity review and coach stats endorsement are manual; biometric and CV verification are unavailable.
        </p>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   TESTIMONIALS
═══════════════════════════════════════════════════════════════ */
function Testimonials({ dark }) {
  const bg         = dark ? "bg-[#0A0A0A]"                       : "bg-[#F4F9F4]";
  const cardBg     = dark ? "bg-[#111] border-white/8"           : "bg-white border-black/6 shadow-sm";
  const headColor  = dark ? "text-white"                          : "text-[#0A1A0A]";
  const subColor   = dark ? "text-white/40"                       : "text-black/40";
  const quoteColor = dark ? "text-white/60"                       : "text-black/60";

  const testimonials = [
    { quote: "AthloLink's L4 verification opened doors I didn't even know existed. A scout from France contacted me within two weeks of my profile going live.", name: "Kofi Mensah",  role: "PG · Ghana",                init: "KM" },
    { quote: "The CV combine replaced our expensive hardware setup. Now every athlete in our academy can get smartphone-verified in an afternoon.",               name: "Amira Hassan", role: "Academy Director · Egypt",   init: "AH" },
    { quote: "As a scout, the weekly dispatch emails are game-changing. Pre-matched dossiers straight to my inbox — I found three scholarship candidates in a month.", name: "Marcus Webb", role: "Scout · NCAA D1 Program", init: "MW" },
  ];

  return (
    <section className={`py-24 sm:py-32 ${bg}`}>
      <div className="mx-auto max-w-7xl px-5 lg:px-10">
        <div className="mb-14 text-center">
          <p className="mb-3 text-[11px] font-black uppercase tracking-[0.4em] text-[#1DB954]">Voices</p>
          <h2 className={`text-4xl sm:text-5xl font-black tracking-tighter ${headColor}`}>Real people. Real results.</h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {testimonials.map((t) => (
            <div key={t.name} className={`flex flex-col rounded-2xl border p-7 ${cardBg}`}>
              <div className="flex gap-0.5 mb-5">
                {[1,2,3,4,5].map((s) => <Star key={s} size={13} className="fill-[#1DB954] text-[#1DB954]" />)}
              </div>
              <p className={`flex-1 text-sm leading-relaxed mb-6 ${quoteColor}`}>"{t.quote}"</p>
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-[#1DB954]/20 flex items-center justify-center text-[#1DB954] font-black text-sm shrink-0">{t.init}</div>
                <div>
                  <p className={`text-sm font-bold ${headColor}`}>{t.name}</p>
                  <p className={`text-[11px] ${subColor}`}>{t.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   MISSION
═══════════════════════════════════════════════════════════════ */
function Mission({ dark }) {
  const bg        = dark ? "bg-[#0D0D0D]" : "bg-white";
  const headColor = dark ? "text-white"    : "text-[#0A1A0A]";
  const subColor  = dark ? "text-white/40" : "text-black/40";

  return (
    <section className={`py-24 sm:py-32 ${bg} relative overflow-hidden`} id="mission">
      <div className="pointer-events-none absolute inset-0"
           style={{ background: "radial-gradient(ellipse 60% 50% at 50% 50%, rgba(29,185,84,0.06) 0%, transparent 70%)" }} />
      <div className="relative mx-auto max-w-4xl px-5 lg:px-10 text-center">
        <p className="mb-3 text-[11px] font-black uppercase tracking-[0.4em] text-[#1DB954]">Our Mission</p>
        <h2 className={`text-4xl sm:text-6xl font-black tracking-tighter mb-8 leading-[1.05] ${headColor}`}>
          Geography shouldn't be<br />a barrier to{" "}
          <span className="text-[#1DB954]">greatness.</span>
        </h2>
        <p className={`text-base sm:text-lg leading-relaxed mb-12 max-w-2xl mx-auto ${subColor}`}>
          Across Africa, thousands of elite young athletes remain undiscovered — not because they lack talent,
          but because the ecosystem lacks trusted data, verified identity, and structured scouting workflows.
          AthloLink changes that.
        </p>
        <div className="flex flex-wrap gap-4 justify-center">
          <Link href="/signup" className="inline-flex items-center gap-2 rounded-full bg-[#1DB954] px-8 py-4 text-[11px] font-black uppercase tracking-[0.2em] text-black hover:bg-[#17a34a] transition-all hover:shadow-[0_0_28px_rgba(29,185,84,0.3)] active:scale-95">
            Join the Network <ArrowRight size={13} />
          </Link>
          <a href="mailto:hello@athlolink.com" className={`inline-flex items-center gap-2 rounded-full border px-8 py-4 text-[11px] font-black uppercase tracking-[0.2em] transition-all ${dark ? "border-white/10 text-white/60 hover:text-white hover:border-white/20" : "border-black/10 text-black/60 hover:text-black"}`}>
            Partner With Us
          </a>
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   CTA BANNER
═══════════════════════════════════════════════════════════════ */
function CtaBanner() {
  return (
    <section className="bg-[#1DB954] py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-5 lg:px-10">
        <div className="flex flex-col md:flex-row items-center justify-between gap-8">
          <div>
            <p className="mb-1 text-[10px] font-black uppercase tracking-[0.4em] text-black/50">Kigali, Rwanda · November 2026</p>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tighter text-black">Join the founding cohort.</h2>
            <p className="mt-1 text-black/60 font-medium">150+ verified athlete profiles. 20+ scout partners. Growing daily.</p>
          </div>
          <Link href="/signup" className="shrink-0 inline-flex items-center gap-2 rounded-full bg-black px-8 py-4 text-[11px] font-black uppercase tracking-[0.2em] text-white hover:bg-black/80 transition-all active:scale-95">
            Get Verified Free <ArrowRight size={13} />
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   FOOTER
═══════════════════════════════════════════════════════════════ */
function Footer({ dark }) {
  const bg        = dark ? "bg-[#0A0A0A] border-white/5"   : "bg-[#F4F9F4] border-black/5";
  const logoText  = dark ? "text-white"                      : "text-[#0A1A0A]";
  const colHead   = dark ? "text-white/15"                   : "text-black/20";
  const link      = dark ? "text-white/30 hover:text-white"  : "text-black/40 hover:text-black";
  const bottom    = dark ? "border-white/5 text-white/15"    : "border-black/5 text-black/20";
  const iconColor = dark ? "text-white/20 hover:text-[#1DB954]" : "text-black/20 hover:text-[#1DB954]";
  const inputBg   = dark ? "bg-white/5 border-white/10"      : "bg-white border-black/10";

  return (
    <footer className={`border-t pt-16 pb-8 ${bg}`}>
      <div className="mx-auto max-w-7xl px-5 lg:px-10">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-10 mb-14">
          <div className="col-span-2 md:col-span-1">
            <span className={`text-xl font-black tracking-tighter uppercase ${logoText}`}>
              Athlo<span className="text-[#1DB954]">Link</span>
            </span>
            <p className={`mt-3 text-xs leading-relaxed max-w-[180px] mb-4 ${link}`}>
              Africa's verification-first athlete identity and recruitment infrastructure.
            </p>
            <div className="flex gap-3">
              {[Instagram, Twitter, Facebook, Youtube].map((Icon, i) => (
                <a key={i} href="#" className={`transition-colors ${iconColor}`}><Icon size={16} /></a>
              ))}
            </div>
          </div>
          {[
            { head: "Platform",  items: ["Athletes", "Academies", "Coaches", "CV Combine"] },
            { head: "Resources", items: ["Trust Ladder", "Scholarships", "News & Insights", "FAQs"] },
            { head: "Company",   items: ["About Us", "Mission", "Careers", "Privacy Policy"] },
          ].map((col) => (
            <div key={col.head}>
              <p className={`mb-4 text-[9px] font-black uppercase tracking-[0.5em] ${colHead}`}>{col.head}</p>
              {col.items.map((item) => (
                <a key={item} href="#" className={`block text-sm mb-2.5 transition-colors ${link}`}>{item}</a>
              ))}
            </div>
          ))}
          <div>
            <p className={`mb-4 text-[9px] font-black uppercase tracking-[0.5em] ${colHead}`}>Newsletter</p>
            <p className={`text-xs mb-4 leading-relaxed ${link}`}>Weekly scouting opportunities & platform updates.</p>
            <div className={`flex items-center rounded-xl border overflow-hidden ${inputBg}`}>
              <input type="email" placeholder="your@email.com"
                className={`flex-1 bg-transparent px-3 py-2.5 text-xs focus:outline-none ${dark ? "text-white placeholder-white/20" : "text-black placeholder-black/20"}`} />
              <button className="m-1 flex h-7 w-7 items-center justify-center rounded-lg bg-[#1DB954] hover:bg-[#17a34a] transition-colors shrink-0">
                <Send size={12} className="text-black" />
              </button>
            </div>
          </div>
        </div>
        <div className={`border-t pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 ${bottom}`} style={{ borderColor: dark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)" }}>
          <p className="text-xs">© 2026 AthloLink. Kigali, Rwanda. All rights reserved.</p>
          <p className="text-xs">Built for players. Backed by heroes.</p>
        </div>
      </div>
    </footer>
  );
}

/* ═══════════════════════════════════════════════════════════════
   PAGE
═══════════════════════════════════════════════════════════════ */
export default function Home() {
  const { theme } = useTheme();
  const dark = theme === "dark";
  return (
    <div className={`transition-colors duration-300 ${dark ? "bg-[#060D06]" : "bg-[#F0F7F0]"}`}>
      <Navbar />
      <Hero dark={dark} />
      <TrustBar dark={dark} />
      
      {/* ── Extracted Section: Platform Pillars & Key Metrics ── */}
      <PlatformPillars dark={dark} />

      {/* ── Dedicated AthloLink Credibility Standard Section ── */}
      <section id="credibility-standard" className={`py-20 lg:py-28 relative border-b transition-colors duration-300 ${
        dark ? "bg-[#060D06] border-white/5" : "bg-[#F4F9F4] border-black/5"
      }`}>
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <VerificationLadder dark={dark} />
        </div>
      </section>

      <HowItWorks dark={dark} />

      {/* ── Extracted Section: Featured Athlete Spotlight ── */}
      <AthleteSpotlight dark={dark} />

      <Solutions dark={dark} />
      <Pricing dark={dark} />
      <Testimonials dark={dark} />
      <Mission dark={dark} />
      <CtaBanner />
      <Footer dark={dark} />
    </div>
  );
}
