"use client";
import PageShell from "../../components/PageShell";
import Link from "next/link";
import { useTheme } from "../../components/ThemeProvider";
import { Building2, Users, Shield, BarChart2, Eye, CheckCircle2, ArrowRight } from "lucide-react";

export default function AcademiesPage() {
  const { theme } = useTheme();
  const dark = theme === "dark";
  const cardBg = dark ? "bg-[#0F0F0F] border-white/8" : "bg-white border-black/6 shadow-sm";
  const head   = dark ? "text-white" : "text-[#0A1A0A]";
  const sub    = dark ? "text-white/45" : "text-black/45";
  const bg1    = dark ? "bg-[#0A0A0A]" : "bg-[#F4F9F4]";
  const bg2    = dark ? "bg-[#0D0D0D]" : "bg-white";

  const features = [
    { icon: Users,    title: "Roster Management OS",   desc: "Full digital roster with player profiles, positions, stats, and verification status. Update in real-time." },
    { icon: Shield,   title: "Verification Combines",  desc: "Host on-site CV combine sessions. Athletes complete smartphone tests under your supervision." },
    { icon: Eye,      title: "Scout Attraction",        desc: "Verified athletes attract global scouts automatically. Your academy gains international credibility." },
    { icon: BarChart2,title: "Performance Analytics",  desc: "Track athlete progress over time. Shot charts, sprint data, and vertical jump trends." },
    { icon: Building2,title: "Academy Branding",       desc: "Your academy profile showcases facilities, coaching staff, alumni, and achievements." },
    { icon: CheckCircle2, title: "Free 3-Month Pilot", desc: "Start completely free for 90 days. Full access to all features with zero commitment." },
  ];

  const plans = [
    { name: "Free Pilot",      price: "$0",  period: "3 months",    highlight: false, features: ["Up to 30 athlete profiles", "Verification combine hosting", "Academy profile page", "Scout visibility", "Basic analytics"] },
    { name: "Academy License", price: "$15", period: "/ month",     highlight: true,  features: ["Unlimited athlete profiles", "Full roster management OS", "Opponent scouting tools", "Shot charts & sprint data", "Scout dispatch integration", "Priority support"] },
  ];

  return (
    <PageShell
      badge="For Academies & Schools"
      title={<>Manage & Showcase<br /><span className="text-[#1DB954]">Your Talent.</span></>}
      subtitle="Africa's first academy management platform built around verified athlete credentials. Free 3-month pilot — no commitment required."
    >
      <section className={`py-24 ${bg1}`}>
        <div className="mx-auto max-w-7xl px-5 lg:px-10">
          <div className="mb-14 text-center">
            <p className="mb-3 text-[11px] font-black uppercase tracking-[0.4em] text-[#1DB954]">Platform Features</p>
            <h2 className={`text-4xl sm:text-5xl font-black tracking-tighter ${head}`}>Built for African academies.</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f) => (
              <div key={f.title} className={`rounded-2xl border p-6 transition-all hover:border-[#1DB954]/25 ${cardBg}`}>
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#1DB954]/10">
                  <f.icon size={22} className="text-[#1DB954]" />
                </div>
                <h3 className={`mb-2 text-base font-bold ${head}`}>{f.title}</h3>
                <p className={`text-sm leading-relaxed ${sub}`}>{f.desc}</p>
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
              { n: "3 months", label: "Free pilot period"       },
              { n: "10+",      label: "Academies in pilot"      },
              { n: "150+",     label: "Athletes verified"        },
              { n: "20+",      label: "Scout partners connected" },
            ].map((s) => (
              <div key={s.label}>
                <p className={`text-3xl sm:text-4xl font-black mb-2 ${head}`}>{s.n}</p>
                <p className={`text-[10px] font-bold uppercase tracking-widest ${sub}`}>{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className={`py-24 ${bg2}`}>
        <div className="mx-auto max-w-4xl px-5 lg:px-10">
          <div className="mb-14 text-center">
            <p className="mb-3 text-[11px] font-black uppercase tracking-[0.4em] text-[#1DB954]">Pricing</p>
            <h2 className={`text-4xl sm:text-5xl font-black tracking-tighter ${head}`}>Simple. Transparent.</h2>
            <p className={`mt-4 ${sub}`}>Payments via MTN MoMo, Airtel Money, M-Pesa, or international cards.</p>
          </div>
          <div className="grid sm:grid-cols-2 gap-5">
            {plans.map((plan) => (
              <div key={plan.name} className={`flex flex-col rounded-2xl border p-7 ${cardBg} ${plan.highlight ? "ring-1 ring-[#1DB954]/40" : ""}`}>
                <h3 className={`text-lg font-black mb-1 ${head}`}>{plan.name}</h3>
                <div className="flex items-baseline gap-1 mb-5">
                  <span className={`text-4xl font-black ${head}`}>{plan.price}</span>
                  <span className={`text-sm ${sub}`}>{plan.period}</span>
                </div>
                <ul className="flex-1 space-y-2.5 mb-7">
                  {plan.features.map((f) => (
                    <li key={f} className={`flex items-center gap-2.5 text-sm ${sub}`}>
                      <CheckCircle2 size={14} className="text-[#1DB954] shrink-0" /> {f}
                    </li>
                  ))}
                </ul>
                <Link href="/signup" className={`w-full rounded-full py-3 text-center text-[11px] font-black uppercase tracking-[0.2em] transition-all ${
                  plan.highlight
                    ? "bg-[#1DB954] text-black hover:bg-[#17a34a]"
                    : dark ? "border border-white/10 text-white/60 hover:text-white" : "border border-black/10 text-black/60 hover:text-black"
                }`}>
                  {plan.name === "Free Pilot" ? "Start Free Pilot" : "Get Academy License"}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PageShell>
  );
}
