"use client";
import PageShell from "../../components/PageShell";
import Link from "next/link";
import { useTheme } from "../../components/ThemeProvider";
import { Eye, Shield, Zap, Users, Star, Globe, ArrowRight, CheckCircle2 } from "lucide-react";

export default function ScoutsPage() {
  const { theme } = useTheme();
  const dark = theme === "dark";
  const cardBg = dark ? "bg-[#0F0F0F] border-white/8" : "bg-white border-black/6 shadow-sm";
  const head   = dark ? "text-white" : "text-[#0A1A0A]";
  const sub    = dark ? "text-white/45" : "text-black/45";

  const features = [
    { icon: Shield, title: "Transparent Review Status",    desc: "Athlete profiles display their recorded trust status. Identity review and stats endorsement require manual review; biometric and CV verification are unavailable." },
    { icon: Eye,    title: "Advanced Search & Filters",   desc: "Filter by country, age, position, trust level, combine scores, height, and academic status. Find exactly who you need." },
    { icon: Zap,    title: "Opportunity Workflows",  desc: "Create opportunities, review applications, and contact prospects through the platform." },
    { icon: Users,  title: "CRM & Outreach Tools",        desc: "Shortlist prospects, track your pipeline, export full dossiers, and send direct messages — all in one place." },
    { icon: Globe,  title: "Africa-Wide Coverage",        desc: "Athletes from Nigeria, Ghana, Kenya, Rwanda, Egypt, South Africa, Senegal, and more. 54 countries, one verified pool." },
    { icon: Star,   title: "Zero Barrier Entry",          desc: "Start scouting completely free. Browse L2–L4 profiles, shortlist 5 prospects, and receive weekly dispatch emails at no cost." },
  ];

  const plans = [
    { name: "Scout Free", price: "$0",  period: "forever",  highlight: false, features: ["Browse all verified profiles", "Inspect CV proof clips", "Shortlist up to 5 prospects", "Weekly dispatch emails", "Basic search & filters"] },
    { name: "Scout Pro",  price: "$39", period: "/ month",  highlight: true,  features: ["Unlimited prospect comparison", "Full CRM & outreach tools", "Unlimited shortlists", "Full dossier exports", "Advanced AI filters", "Admin VIP override eligible"] },
  ];

  return (
    <PageShell
      badge="For Scouts & Recruiters"
      title={<>Find Verified<br /><span className="text-[#1DB954]">African Talent.</span></>}
      subtitle="Browse the continent's only pre-verified basketball talent pool. No wasted calls — every profile you see is real, confirmed, and ready."
    >
      {/* Features */}
      <section className={`py-24 ${dark ? "bg-[#0A0A0A]" : "bg-[#F4F9F4]"}`}>
        <div className="mx-auto max-w-7xl px-5 lg:px-10">
          <div className="mb-14 text-center">
            <p className="mb-3 text-[11px] font-black uppercase tracking-[0.4em] text-[#1DB954]">Platform Features</p>
            <h2 className={`text-4xl sm:text-5xl font-black tracking-tighter ${head}`}>Scouting, reimagined.</h2>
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

      {/* Stats bar */}
      <section className={`py-16 border-y ${dark ? "bg-[#060D06] border-white/5" : "bg-white border-black/5"}`}>
        <div className="mx-auto max-w-7xl px-5 lg:px-10">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
            {[
              { n: "150+",   label: "Verified athlete profiles" },
              { n: "20+",    label: "Scout partner organizations"},
              { n: "5",      label: "African countries at launch"},
              { n: "Weekly", label: "AI dispatch frequency"     },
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
      <section className={`py-24 ${dark ? "bg-[#0D0D0D]" : "bg-white"}`}>
        <div className="mx-auto max-w-4xl px-5 lg:px-10">
          <div className="mb-14 text-center">
            <p className="mb-3 text-[11px] font-black uppercase tracking-[0.4em] text-[#1DB954]">Pricing</p>
            <h2 className={`text-4xl sm:text-5xl font-black tracking-tighter ${head}`}>Zero barrier entry.</h2>
            <p className={`mt-4 ${sub}`}>Start free. Upgrade when you need more power.</p>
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
                  plan.highlight ? "bg-[#1DB954] text-black hover:bg-[#17a34a]"
                  : dark ? "border border-white/10 text-white/60 hover:text-white" : "border border-black/10 text-black/60 hover:text-black"
                }`}>
                  {plan.highlight ? "Start Pro" : "Start Free"}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PageShell>
  );
}
