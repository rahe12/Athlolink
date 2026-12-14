"use client";

import Navbar from "./Navbar";
import Link from "next/link";
import { useTheme } from "./ThemeProvider";
import { ArrowRight, Instagram, Twitter, Facebook, Youtube, Send } from "lucide-react";

function Footer({ dark }) {
  const bg       = dark ? "bg-[#0A0A0A] border-white/5"  : "bg-[#F4F9F4] border-black/5";
  const colHead  = dark ? "text-white/15"                 : "text-black/20";
  const link     = dark ? "text-white/30 hover:text-white": "text-black/40 hover:text-black";
  const bottom   = dark ? "text-white/15"                 : "text-black/20";
  const inputBg  = dark ? "bg-white/5 border-white/10"   : "bg-white border-black/10";
  const iconColor= dark ? "text-white/20 hover:text-[#1DB954]":"text-black/20 hover:text-[#1DB954]";

  return (
    <footer className={`border-t pt-16 pb-8 ${bg}`}>
      <div className="mx-auto max-w-7xl px-5 lg:px-10">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-10 mb-14">
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className={`text-xl font-black tracking-tighter uppercase ${dark ? "text-white" : "text-[#0A1A0A]"}`}>
              Athlo<span className="text-[#1DB954]">Link</span>
            </Link>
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
            { head: "Platform",  items: [["Athletes","/athletes"],["Academies","/academies"],["Scouts","/scouts"],["CV Combine","/combine"]] },
            { head: "Resources", items: [["Trust Ladder","/trust"],["Scholarships","/scholarships"],["News & Insights","/news"],["FAQs","#"]] },
            { head: "Company",   items: [["About Us","/about"],["Mission","/mission"],["Careers","/careers"],["Privacy Policy","/privacy"]] },
          ].map((col) => (
            <div key={col.head}>
              <p className={`mb-4 text-[9px] font-black uppercase tracking-[0.5em] ${colHead}`}>{col.head}</p>
              {col.items.map(([label, href]) => (
                <Link key={label} href={href} className={`block text-sm mb-2.5 transition-colors ${link}`}>{label}</Link>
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
        <div className={`border-t pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs ${bottom}`}
             style={{ borderColor: dark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)" }}>
          <p>© 2026 AthloLink. Kigali, Rwanda. All rights reserved.</p>
          <p>Built for players. Backed by heroes.</p>
        </div>
      </div>
    </footer>
  );
}

export default function PageShell({ children, title, subtitle, badge, dashboardMode = false }) {
  const { theme } = useTheme();
  const dark = theme === "dark";
  const bg   = dark ? "bg-[#060D06]" : "bg-[#F0F7F0]";

  if (dashboardMode) {
    return <div className={`${bg} min-h-screen`}>{children}</div>;
  }

  return (
    <div className={bg}>
      <Navbar />

      {/* Page hero banner */}
      <div className="relative pt-32 pb-20 overflow-hidden">
        {/* Neon glow */}
        <div className="pointer-events-none absolute inset-0"
          style={{ background: "radial-gradient(ellipse 50% 60% at 50% 0%, rgba(29,185,84,0.10) 0%, transparent 65%)" }} />
        {/* Dot grid */}
        <div className="pointer-events-none absolute inset-0"
          style={{ backgroundImage: "radial-gradient(circle, rgba(29,185,84,0.06) 1px, transparent 1px)", backgroundSize: "36px 36px" }} />
        {/* Bottom fade */}
        <div className="pointer-events-none absolute bottom-0 inset-x-0 h-20"
          style={{ background: dark ? "linear-gradient(to top, #060D06, transparent)" : "linear-gradient(to top, #F0F7F0, transparent)" }} />

        <div className="relative mx-auto max-w-4xl px-5 lg:px-10 text-center">
          {badge && (
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#1DB954]/30 bg-[#1DB954]/10 px-4 py-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#1DB954] animate-pulse" />
              <span className="text-[9px] font-black uppercase tracking-[0.35em] text-[#1DB954]">{badge}</span>
            </div>
          )}
          <h1 className={`text-4xl sm:text-5xl lg:text-6xl font-black tracking-tighter leading-[1.0] mb-5 ${dark ? "text-white" : "text-[#0A1A0A]"}`}>
            {title}
          </h1>
          {subtitle && (
            <p className={`text-base sm:text-lg leading-relaxed max-w-2xl mx-auto ${dark ? "text-white/50" : "text-black/50"}`}>
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {/* Page content */}
      <div className="relative">
        {children}
      </div>

      {/* CTA Banner */}
      <section className="bg-[#1DB954] py-16">
        <div className="mx-auto max-w-7xl px-5 lg:px-10 flex flex-col md:flex-row items-center justify-between gap-8">
          <div>
            <p className="mb-1 text-[10px] font-black uppercase tracking-[0.4em] text-black/50">Kigali, Rwanda · 2026</p>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tighter text-black">Join the founding cohort.</h2>
            <p className="mt-1 text-black/60 font-medium">150+ verified athlete profiles. 20+ scout partners.</p>
          </div>
          <Link href="/signup" className="shrink-0 inline-flex items-center gap-2 rounded-full bg-black px-8 py-4 text-[11px] font-black uppercase tracking-[0.2em] text-white hover:bg-black/80 transition-all active:scale-95">
            Get Verified Free <ArrowRight size={13} />
          </Link>
        </div>
      </section>

      <Footer dark={dark} />
    </div>
  );
}
