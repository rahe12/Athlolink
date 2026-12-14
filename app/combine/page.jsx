"use client";
import PageShell from "../../components/PageShell";
import Link from "next/link";
import { useTheme } from "../../components/ThemeProvider";
import { Video, Smartphone, Shield, Zap, BarChart2, CheckCircle2, ArrowRight } from "lucide-react";

export default function CombinePage() {
  const { theme } = useTheme();
  const dark = theme === "dark";
  const cardBg = dark ? "bg-[#0F0F0F] border-white/8" : "bg-white border-black/6 shadow-sm";
  const head   = dark ? "text-white" : "text-[#0A1A0A]";
  const sub    = dark ? "text-white/45" : "text-black/45";

  const tests = [
    { num: "01", title: "Vertical jump",       desc: "An athlete or coach may record a jump measure as a self-reported value. Video is not analyzed automatically.", metric: "Self-reported cm/inches" },
    { num: "02", title: "3/4-court sprint",          desc: "Sprint times can be recorded as self-reported statistics. The platform does not auto-time video.", metric: "Self-reported seconds" },
    { num: "03", title: "Shooting efficiency",       desc: "Shooting percentages can be entered as athlete-reported values and require separate review.", metric: "Self-reported percentage" },
    { num: "04", title: "Ball handling",  desc: "Skills can be described in your profile. No automated ball-tracking score is produced.", metric: "No automated score" },
  ];

  const features = [
    { icon: Smartphone, title: "Profile records",      desc: "Athlete profiles and their recorded statistics are available to users according to profile visibility and access rules." },
    { icon: Shield,     title: "Manual review", desc: "Coaches can review saved season statistics and record an endorsement with a note." },
    { icon: Video,      title: "Highlight videos",        desc: "Athletes can store highlight videos for profile viewers. They are not combine verification evidence." },
    { icon: BarChart2,  title: "Clear status",   desc: "Submitted values are labeled as unverified unless a supported review workflow has endorsed them." },
  ];

  return (
    <PageShell
      badge="CV Combine Engine"
      title={<>Your Phone.<br /><span className="text-[#1DB954]">Your Proof.</span></>}
      subtitle="Athletes can keep combine records on their profile. Computer-vision scoring, liveness checks, and automatic certification are not currently configured, so submitted values are not verified."
    >
      {/* Tests */}
      <section className={`py-24 ${dark ? "bg-[#0A0A0A]" : "bg-[#F4F9F4]"}`}>
        <div className="mx-auto max-w-7xl px-5 lg:px-10">
          <div className="mb-14 max-w-xl">
            <p className="mb-3 text-[11px] font-black uppercase tracking-[0.4em] text-[#1DB954]">The Tests</p>
            <h2 className={`text-4xl sm:text-5xl font-black tracking-tighter ${head}`}>Combine records, clearly labeled.</h2>
            <p className={`mt-4 text-base ${sub}`}>These are examples of athlete-submitted measures. The platform does not currently analyze uploaded video or certify scores automatically.</p>
          </div>
          <div className="grid sm:grid-cols-2 gap-5">
            {tests.map((t) => (
              <div key={t.num} className={`group rounded-2xl border p-7 hover:border-[#1DB954]/30 transition-all ${cardBg}`}>
                <div className="flex items-start gap-4">
                  <span className={`text-5xl font-black leading-none ${dark ? "text-white/8" : "text-black/6"}`}>{t.num}</span>
                  <div>
                    <h3 className={`text-lg font-bold mb-2 ${head}`}>{t.title}</h3>
                    <p className={`text-sm leading-relaxed mb-3 ${sub}`}>{t.desc}</p>
                    <span className="inline-flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-[#1DB954] border border-[#1DB954]/30 rounded-full px-3 py-1">
                      <Zap size={9} /> {t.metric}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className={`py-24 ${dark ? "bg-[#0D0D0D]" : "bg-white"}`}>
        <div className="mx-auto max-w-7xl px-5 lg:px-10">
          <div className="mb-14 text-center">
            <p className="mb-3 text-[11px] font-black uppercase tracking-[0.4em] text-[#1DB954]">Technology</p>
            <h2 className={`text-4xl sm:text-5xl font-black tracking-tighter ${head}`}>What is available today</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {features.map((f) => (
              <div key={f.title} className={`rounded-2xl border p-6 hover:border-[#1DB954]/25 transition-all ${cardBg}`}>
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

      {/* CTA */}
      <section className={`py-24 ${dark ? "bg-[#0A0A0A]" : "bg-[#F4F9F4]"}`}>
        <div className="mx-auto max-w-2xl px-5 text-center">
          <p className="mb-3 text-[11px] font-black uppercase tracking-[0.4em] text-[#1DB954]">Get Started</p>
          <h2 className={`text-4xl font-black tracking-tighter mb-5 ${head}`}>Ready to prove your game?</h2>
          <p className={`text-base mb-8 ${sub}`}>You can create an athlete profile and record season statistics for coach review. Computer-vision combine verification is unavailable at every tier.</p>
          <div className="flex flex-wrap gap-4 justify-center">
            <Link href="/signup" className="inline-flex items-center gap-2 rounded-full bg-[#1DB954] px-7 py-3.5 text-[11px] font-black uppercase tracking-[0.2em] text-black hover:bg-[#17a34a] transition-all">
              Create Athlete Profile <ArrowRight size={13} />
            </Link>
            <Link href="/academies" className={`inline-flex items-center gap-2 rounded-full border px-7 py-3.5 text-[11px] font-black uppercase tracking-[0.2em] transition-all ${dark ? "border-white/15 text-white/60 hover:text-white" : "border-black/15 text-black/60 hover:text-black"}`}>
              Register Your Academy
            </Link>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
