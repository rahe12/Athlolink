"use client";
import PageShell from "../../components/PageShell";
import Link from "next/link";
import { useTheme } from "../../components/ThemeProvider";
import { Lock, UserCheck, TrendingUp, Shield, Trophy, Globe, CheckCircle2, ArrowRight } from "lucide-react";

export default function TrustPage() {
  const { theme } = useTheme();
  const dark = theme === "dark";
  const cardBg = dark ? "bg-[#0F0F0F] border-white/8" : "bg-white border-black/6 shadow-sm";
  const head   = dark ? "text-white" : "text-[#0A1A0A]";
  const sub    = dark ? "text-white/45" : "text-black/45";

  const tiers = [
    {
      level: "L0", name: "Basic Profile", icon: UserCheck, color: "text-[#1DB954] border-[#1DB954]/30", price: "Free",
      steps: ["Account registered", "Athlete profile created", "Contact details added", "Directory visibility managed by you"],
      desc: "Every AthloLink journey begins with an athlete profile. Identity documents are not verified at this level.",
    },
    {
      level: "L1", name: "Identity Reviewed", icon: Globe, color: "text-[#1DB954] border-[#1DB954]/30", price: "Free",
      steps: ["Passport or national ID submitted", "Manual administrator review", "Passport expiry recorded when applicable", "Decision added to review log"],
      desc: "A platform administrator reviews your submitted document. Local OCR extracts text to support the review; biometric checks are not configured.",
    },
    {
      level: "L2", name: "Stats Confirmed", icon: TrendingUp, color: "text-[#1DB954] border-[#1DB954]/30", price: "Free",
      steps: ["Game stats endorsed by coach", "Position-specific shooting/rebound splits", "Longitudinal tournament logs", "Physical measurements confirmed"],
      desc: "Your academy or school coach digitally endorses your performance stats. This creates a trusted, institution-backed record scouts rely on.",
    },
    {
      level: "L3", name: "Biometric Identity", icon: Shield, color: "text-[#1DB954] border-[#1DB954]/60", price: "Not available yet",
      steps: ["Biometric provider not connected", "Liveness checks unavailable", "No automated document extraction", "Availability will be announced"],
      desc: "Biometric identity matching is planned but not available yet. No AI or liveness result is currently produced by AthloLink.",
    },
    {
      level: "L4", name: "CV Combine Review", icon: Trophy, color: "text-amber-300 border-amber-400/50", price: "Not available yet",
      steps: ["CV analysis provider not connected", "No automated measurements", "No anti-tamper result", "Availability will be announced"],
      desc: "Computer-vision combine analysis and certification are not currently available. Athlete-submitted values remain unverified.",
    },
  ];

  return (
    <PageShell
      badge="The Trust Ladder"
      title={<>Verification is our<br /><span className="text-[#1DB954]">biggest feature.</span></>}
      subtitle="Trust levels reflect reviewed evidence. Local OCR can extract document text, but an administrator must review every document and biometric checks remain unavailable."
    >
      <section className={`py-24 ${dark ? "bg-[#0A0A0A]" : "bg-[#F4F9F4]"}`}>
        <div className="mx-auto max-w-4xl px-5 lg:px-10">
          <div className="flex flex-col gap-6">
            {tiers.map((tier, i) => (
              <div key={tier.level}
                className={`rounded-2xl border p-7 transition-all ${cardBg} ${tier.level === "L4" ? "ring-1 ring-[#1DB954]/30" : ""}`}
                style={{ opacity: 0.35 + i * 0.15 }}>
                <div className="flex flex-col sm:flex-row sm:items-start gap-5">
                  {/* Level badge */}
                  <div className={`flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl border ${tier.color}`}>
                    <tier.icon size={20} />
                    <span className="text-[9px] font-black mt-1">{tier.level}</span>
                  </div>
                  {/* Content */}
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-3 mb-2">
                      <h3 className={`text-xl font-black ${head}`}>{tier.name}</h3>
                      <span className={`text-[10px] font-black px-3 py-1 rounded-full border ${tier.color}`}>{tier.price}</span>
                    </div>
                    <p className={`text-sm leading-relaxed mb-4 ${sub}`}>{tier.desc}</p>
                    <div className="flex flex-wrap gap-2">
                      {tier.steps.map((s) => (
                        <span key={s} className={`flex items-center gap-1.5 text-[10px] font-bold rounded-full px-3 py-1 ${dark ? "bg-white/5 text-white/60" : "bg-black/5 text-black/60"}`}>
                          <CheckCircle2 size={10} className="text-[#1DB954]" /> {s}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-14 text-center">
            <p className={`mb-6 text-base ${sub}`}>Create a profile, then submit an identity document when you are ready for manual review.</p>
            <Link href="/signup" className="inline-flex items-center gap-2 rounded-full bg-[#1DB954] px-8 py-4 text-[11px] font-black uppercase tracking-[0.2em] text-black hover:bg-[#17a34a] transition-all hover:shadow-[0_0_28px_rgba(29,185,84,0.3)]">
              Create Free Profile <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
