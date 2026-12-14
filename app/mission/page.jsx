"use client";
import PageShell from "../../components/PageShell";
import Link from "next/link";
import { useTheme } from "../../components/ThemeProvider";
import { Globe, Shield, Zap, Users, ArrowRight } from "lucide-react";

export default function MissionPage() {
  const { theme } = useTheme();
  const dark = theme === "dark";
  const head = dark ? "text-white" : "text-[#0A1A0A]";
  const sub  = dark ? "text-white/45" : "text-black/45";
  const cardBg = dark ? "bg-[#0F0F0F] border-white/8" : "bg-white border-black/6 shadow-sm";

  const values = [
    { icon: Shield, title: "Verification First",    desc: "We believe trust is infrastructure. Every feature we build is grounded in cryptographically-backed proof that cannot be faked." },
    { icon: Globe,  title: "Africa First",           desc: "We build for African realities — mobile money payments, low-bandwidth optimization, and local language support. Not an afterthought; the foundation." },
    { icon: Zap,    title: "Athlete Sovereignty",    desc: "Athletes own their data. Their verified credentials are portable and cannot be claimed by any academy, club, or platform. Identity belongs to the individual." },
    { icon: Users,  title: "Ecosystem Thinking",    desc: "We serve athletes, academies, scouts, and federations equally. Verification only works when the whole ecosystem trusts it." },
  ];

  const team = [
    { name: "AthloLink Founding Team", role: "Kigali, Rwanda", init: "AF" },
    { name: "Advisory Board",          role: "Basketball & Technology",  init: "AB" },
    { name: "Scout Network",           role: "20+ partner organizations", init: "SN" },
  ];

  return (
    <PageShell
      badge="Our Mission"
      title={<>Geography shouldn't be<br />a barrier to <span className="text-[#1DB954]">greatness.</span></>}
      subtitle="Across Africa, thousands of elite young athletes remain undiscovered — not because they lack talent, but because the ecosystem lacks trusted data, verified identity, and structured scouting workflows."
    >
      {/* Mission statement */}
      <section className={`py-24 ${dark ? "bg-[#0A0A0A]" : "bg-[#F4F9F4]"}`}>
        <div className="mx-auto max-w-4xl px-5 lg:px-10">
          <div className="relative rounded-3xl border border-[#1DB954]/20 bg-[#1DB954]/5 p-10 lg:p-14 text-center overflow-hidden">
            <div className="pointer-events-none absolute inset-0"
              style={{ background: "radial-gradient(ellipse 60% 60% at 50% 50%, rgba(29,185,84,0.08) 0%, transparent 70%)" }} />
            <p className={`relative text-xl sm:text-2xl lg:text-3xl font-bold leading-relaxed ${head}`}>
              "AthloLink is Africa's first{" "}
              <span className="text-[#1DB954]">verification-first athlete identity</span> and recruitment infrastructure —
              built to close the structural gap between African talent and global opportunity."
            </p>
            <p className={`relative mt-6 text-sm font-bold uppercase tracking-widest ${sub}`}>— AthloLink Founding Principle</p>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className={`py-24 ${dark ? "bg-[#0D0D0D]" : "bg-white"}`}>
        <div className="mx-auto max-w-7xl px-5 lg:px-10">
          <div className="mb-14 text-center">
            <p className="mb-3 text-[11px] font-black uppercase tracking-[0.4em] text-[#1DB954]">Our Values</p>
            <h2 className={`text-4xl sm:text-5xl font-black tracking-tighter ${head}`}>What we stand for.</h2>
          </div>
          <div className="grid sm:grid-cols-2 gap-5">
            {values.map((v) => (
              <div key={v.title} className={`rounded-2xl border p-7 hover:border-[#1DB954]/25 transition-all ${cardBg}`}>
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1DB954]/10">
                  <v.icon size={24} className="text-[#1DB954]" />
                </div>
                <h3 className={`text-xl font-black mb-3 ${head}`}>{v.title}</h3>
                <p className={`text-sm leading-relaxed ${sub}`}>{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className={`py-16 border-y ${dark ? "bg-[#060D06] border-white/5" : "bg-white border-black/5"}`}>
        <div className="mx-auto max-w-7xl px-5 lg:px-10">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
            {[
              { n: "54",    label: "Countries in Africa",         sub2: "one continent, one network" },
              { n: "150+",  label: "Athletes verified",           sub2: "and growing daily"          },
              { n: "2026",  label: "Founded in Kigali",           sub2: "Rwanda, East Africa"        },
              { n: "L0–L4", label: "Trust tiers",                 sub2: "cryptographically backed"   },
            ].map((s) => (
              <div key={s.label}>
                <p className={`text-3xl sm:text-4xl font-black mb-1 ${head}`}>{s.n}</p>
                <p className={`text-[10px] font-bold uppercase tracking-widest mb-1 ${sub}`}>{s.label}</p>
                <p className={`text-[9px] ${sub} opacity-60`}>{s.sub2}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Partner CTA */}
      <section className={`py-24 ${dark ? "bg-[#0A0A0A]" : "bg-[#F4F9F4]"}`}>
        <div className="mx-auto max-w-2xl px-5 text-center">
          <p className="mb-3 text-[11px] font-black uppercase tracking-[0.4em] text-[#1DB954]">Partner With Us</p>
          <h2 className={`text-4xl font-black tracking-tighter mb-5 ${head}`}>Build Africa's basketball future.</h2>
          <p className={`text-base leading-relaxed mb-8 ${sub}`}>
            We partner with federations, academies, clubs, and technology organizations who share our belief that
            geography should never limit greatness.
          </p>
          <div className="flex flex-wrap gap-4 justify-center">
            <Link href="/signup" className="inline-flex items-center gap-2 rounded-full bg-[#1DB954] px-7 py-3.5 text-[11px] font-black uppercase tracking-[0.2em] text-black hover:bg-[#17a34a] transition-all">
              Join the Network <ArrowRight size={13} />
            </Link>
            <a href="mailto:hello@athlolink.com" className={`inline-flex items-center gap-2 rounded-full border px-7 py-3.5 text-[11px] font-black uppercase tracking-[0.2em] transition-all ${dark ? "border-white/15 text-white/60 hover:text-white" : "border-black/15 text-black/60 hover:text-black"}`}>
              Contact Us
            </a>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
