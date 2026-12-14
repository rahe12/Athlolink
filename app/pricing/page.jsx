"use client";
import PageShell from "../../components/PageShell";
import Link from "next/link";
import { useTheme } from "../../components/ThemeProvider";
import { CheckCircle2, ArrowRight } from "lucide-react";

const plans = [
  {
    name: "Athlete Free",   price: "$0",  period: "forever",   tag: "For Athletes",          highlight: false,
    desc: "Start your verified journey. L0–L2 completely free.",
    features: ["L0–L2 verification free", "Full public profile", "Scout visibility", "Highlight video upload", "Shortlisting eligible"],
    cta: "Create Free Profile",
  },
  {
    name: "Scout Free",     price: "$0",  period: "forever",   tag: "For Scouts",             highlight: false,
    desc: "Zero payment barrier to discover African talent.",
    features: ["Browse all verified profiles", "Inspect CV proof clips", "Shortlist 5 prospects", "Weekly dispatch emails", "Basic search & filters"],
    cta: "Start Scouting Free",
  },
  {
    name: "Scout Pro",      price: "$39", period: "/ month",   tag: "Active Scouts & Clubs",  highlight: true,
    desc: "Unlimited comparison, CRM, and outreach. Admin VIP eligible.",
    features: ["Unlimited prospect comparison", "Full CRM & outreach tools", "Advanced AI filters", "Full dossier exports", "Unlimited shortlists", "Priority support"],
    cta: "Start Pro",
  },
  {
    name: "Academy License",price: "$15", period: "/ month",   tag: "Academies & Schools",    highlight: false,
    desc: "Free 3-month pilot. Full roster OS + scouting tools.",
    features: ["Free 3-month pilot", "Unlimited athlete profiles", "CV combine hosting", "Opponent scouting OS", "Shot charts & analytics", "Scout dispatch integration"],
    cta: "Start Free Pilot",
  },
];

const faqs = [
  { q: "How does athlete verification work?",         a: "Account creation is automatic. Local OCR reads document text to support a platform administrator’s manual review. Saved season statistics can be endorsed by an authorized coach. OCR alone does not verify identity; biometric and computer-vision verification are not currently configured." },
  { q: "What payment methods do you accept?",               a: "MTN Mobile Money, Airtel Money, M-Pesa, Flutterwave (card), and international credit/debit cards. We are built for African payment infrastructure." },
  { q: "Can scouts really start for free?",                 a: "Absolutely. Scout Free gives you full profile browsing, CV proof clip inspection, 5-prospect shortlisting, and weekly AI dispatch emails — permanently free. Upgrade to Scout Pro when you need unlimited access and CRM tools." },
  { q: "How does the 3-month academy pilot work?",          a: "Register your academy, verify your institutional credentials, and get full Academy License access for 90 days at no cost. After the pilot, continue at $15/month or cancel with no penalty." },
  { q: "Can an admin grant VIP access to scouts?",          a: "Yes. Academy and organization admins can grant VIP (Scout Pro equivalent) access to invited scouts free of charge, enabling partner organizations to onboard scouts without cost." },
  { q: "What is the difference between L3 and L4?",         a: "L3 biometric identity and L4 computer-vision combine verification are not currently available. These tiers are not granted automatically." },
];

export default function PricingPage() {
  const { theme } = useTheme();
  const dark = theme === "dark";
  const cardBg = dark ? "bg-[#111] border-white/8" : "bg-[#F4F9F4] border-black/6";
  const head   = dark ? "text-white" : "text-[#0A1A0A]";
  const sub    = dark ? "text-white/45" : "text-black/45";

  return (
    <PageShell
      badge="Pricing"
      title={<>Africa-matched<br /><span className="text-[#1DB954]">pricing.</span></>}
      subtitle="Built for African economic realities. MTN MoMo · Airtel Money · M-Pesa · International cards."
    >
      {/* Plans */}
      <section className={`py-24 ${dark ? "bg-[#0A0A0A]" : "bg-[#F4F9F4]"}`}>
        <div className="mx-auto max-w-7xl px-5 lg:px-10">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {plans.map((plan) => (
              <div key={plan.name} className={`flex flex-col rounded-2xl border p-7 transition-all ${cardBg} ${plan.highlight ? "ring-1 ring-[#1DB954]/40" : ""}`}>
                <span className="mb-2 block text-[10px] font-black uppercase tracking-widest text-[#1DB954]">{plan.tag}</span>
                <h3 className={`text-lg font-black mb-1 ${head}`}>{plan.name}</h3>
                <div className="flex items-baseline gap-1 mb-3">
                  <span className={`text-4xl font-black ${head}`}>{plan.price}</span>
                  <span className={`text-sm ${sub}`}>{plan.period}</span>
                </div>
                <p className={`text-sm mb-6 ${sub}`}>{plan.desc}</p>
                <ul className="flex-1 space-y-2.5 mb-7">
                  {plan.features.map((f) => (
                    <li key={f} className={`flex items-center gap-2.5 text-sm ${sub}`}>
                      <CheckCircle2 size={14} className="text-[#1DB954] shrink-0" /> {f}
                    </li>
                  ))}
                </ul>
                <Link href="/signup" className={`w-full rounded-full py-3 text-center text-[11px] font-black uppercase tracking-[0.2em] transition-all ${
                  plan.highlight
                    ? "bg-[#1DB954] text-black hover:bg-[#17a34a] hover:shadow-[0_0_20px_rgba(29,185,84,0.3)]"
                    : dark ? "border border-white/10 text-white/60 hover:text-white hover:border-white/20" : "border border-black/10 text-black/60 hover:text-black"
                }`}>{plan.cta}</Link>
              </div>
            ))}
          </div>

          <p className={`mt-8 text-center text-sm ${sub}`}>
            Account creation is automatic; identity and stats verification require manual review.
          </p>
        </div>
      </section>

      {/* FAQs */}
      <section className={`py-24 ${dark ? "bg-[#0D0D0D]" : "bg-white"}`}>
        <div className="mx-auto max-w-3xl px-5 lg:px-10">
          <div className="mb-14 text-center">
            <p className="mb-3 text-[11px] font-black uppercase tracking-[0.4em] text-[#1DB954]">FAQs</p>
            <h2 className={`text-4xl font-black tracking-tighter ${head}`}>Common questions.</h2>
          </div>
          <div className="flex flex-col gap-4">
            {faqs.map((faq) => (
              <div key={faq.q} className={`rounded-2xl border p-6 ${dark ? "bg-[#111] border-white/8" : "bg-[#F4F9F4] border-black/6"}`}>
                <h3 className={`text-base font-bold mb-3 ${head}`}>{faq.q}</h3>
                <p className={`text-sm leading-relaxed ${sub}`}>{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PageShell>
  );
}
