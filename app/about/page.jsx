"use client";
import PageShell from "../../components/PageShell";
import Link from "next/link";
import { useTheme } from "../../components/ThemeProvider";
import { MapPin, Mail, Globe, ArrowRight } from "lucide-react";

export default function AboutPage() {
  const { theme } = useTheme();
  const dark = theme === "dark";
  const head = dark ? "text-white" : "text-[#0A1A0A]";
  const sub  = dark ? "text-white/45" : "text-black/45";
  const cardBg = dark ? "bg-[#0F0F0F] border-white/8" : "bg-white border-black/6 shadow-sm";

  return (
    <PageShell
      badge="About AthloLink"
      title={<>Built in Africa.<br /><span className="text-[#1DB954]">For the world.</span></>}
      subtitle="AthloLink was founded in Kigali, Rwanda in 2026 with one belief: that the structural gaps in African basketball recruitment can be closed with the right infrastructure."
    >
      {/* Story */}
      <section className={`py-24 ${dark ? "bg-[#0A0A0A]" : "bg-[#F4F9F4]"}`}>
        <div className="mx-auto max-w-4xl px-5 lg:px-10">
          <div className="grid lg:grid-cols-2 gap-14 items-center">
            <div>
              <p className="mb-3 text-[11px] font-black uppercase tracking-[0.4em] text-[#1DB954]">Our Story</p>
              <h2 className={`text-3xl sm:text-4xl font-black tracking-tighter mb-6 ${head}`}>The gap we set out to close.</h2>
              <div className={`space-y-4 text-sm leading-relaxed ${sub}`}>
                <p>Africa produces some of the world's most gifted basketball talent — yet the continent remains chronically underrepresented in global professional leagues, NCAA programs, and international federations.</p>
                <p>The problem isn't talent. It's infrastructure. Scouts can't trust unverified profiles. Athletes can't prove who they are. Academies have no standardized way to endorse their players. And without trusted data, the entire ecosystem operates on rumour and relationship.</p>
                <p>AthloLink was built to solve exactly this problem — starting with identity verification, extending to athletic proof, and culminating in an AI-powered scout dispatch engine that connects verified African talent with global opportunities every single week.</p>
                <p>We launched in Kigali, Rwanda in November 2026 with 150+ verified athlete profiles and partnerships with FERWABA, the Basketball Africa League, and 20+ global scout organizations.</p>
              </div>
            </div>
            <div className="flex flex-col gap-4">
              {[
                { label: "Founded",       value: "November 2026" },
                { label: "Headquarters", value: "Kigali, Rwanda" },
                { label: "Coverage",      value: "5 African countries at launch" },
                { label: "Athletes",      value: "150+ verified profiles" },
                { label: "Scout partners",value: "20+ global organizations" },
                { label: "Payment rails", value: "MTN MoMo, M-Pesa, Flutterwave" },
              ].map((item) => (
                <div key={item.label} className={`flex items-center justify-between rounded-xl border p-4 ${cardBg}`}>
                  <span className={`text-[11px] font-bold uppercase tracking-widest ${sub}`}>{item.label}</span>
                  <span className={`text-sm font-black ${head}`}>{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Partners */}
      <section className={`py-24 ${dark ? "bg-[#0D0D0D]" : "bg-white"}`}>
        <div className="mx-auto max-w-4xl px-5 lg:px-10 text-center">
          <p className="mb-3 text-[11px] font-black uppercase tracking-[0.4em] text-[#1DB954]">Partners & Supporters</p>
          <h2 className={`text-3xl sm:text-4xl font-black tracking-tighter mb-10 ${head}`}>Trusted by the ecosystem.</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-5">
            {["FERWABA Rwanda", "Basketball Africa League", "Tigers BBC Rwanda", "FIBA Africa", "NBA Africa", "EABA"].map((partner) => (
              <div key={partner} className={`rounded-2xl border p-5 text-center ${cardBg}`}>
                <p className={`text-sm font-bold ${head}`}>{partner}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact */}
      <section className={`py-24 ${dark ? "bg-[#0A0A0A]" : "bg-[#F4F9F4]"}`}>
        <div className="mx-auto max-w-2xl px-5 lg:px-10 text-center">
          <p className="mb-3 text-[11px] font-black uppercase tracking-[0.4em] text-[#1DB954]">Get in Touch</p>
          <h2 className={`text-3xl sm:text-4xl font-black tracking-tighter mb-8 ${head}`}>We'd love to hear from you.</h2>
          <div className="flex flex-col gap-4 mb-8">
            {[
              { icon: MapPin, label: "Kigali, Rwanda" },
              { icon: Mail,   label: "hello@athlolink.com" },
              { icon: Globe,  label: "www.athlolink.com" },
            ].map((c) => (
              <div key={c.label} className={`flex items-center gap-3 justify-center ${sub}`}>
                <c.icon size={16} className="text-[#1DB954]" />
                <span className="text-sm font-medium">{c.label}</span>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-4 justify-center">
            <a href="mailto:hello@athlolink.com" className="inline-flex items-center gap-2 rounded-full bg-[#1DB954] px-7 py-3.5 text-[11px] font-black uppercase tracking-[0.2em] text-black hover:bg-[#17a34a] transition-all">
              Email Us <ArrowRight size={13} />
            </a>
            <Link href="/mission" className={`inline-flex items-center gap-2 rounded-full border px-7 py-3.5 text-[11px] font-black uppercase tracking-[0.2em] transition-all ${dark ? "border-white/15 text-white/60 hover:text-white" : "border-black/15 text-black/60 hover:text-black"}`}>
              Read Our Mission
            </Link>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
