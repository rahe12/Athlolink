"use client";
import PageShell from "../../components/PageShell";
import Link from "next/link";
import { useTheme } from "../../components/ThemeProvider";
import { GraduationCap, Globe, Shield, ArrowRight, CheckCircle2 } from "lucide-react";

const opportunities = [
  {
    type: "Scholarship",
    title: "NCAA Division I Full Scholarship",
    org: "US College Athletic Association",
    location: "🇺🇸 United States",
    deadline: "March 15, 2027",
    trust: "L3+",
    sport: "Basketball",
    desc: "Full academic and athletic scholarship for African point guards and shooting guards. Must have minimum 3.0 GPA and L3 verified identity.",
    tags: ["Full Ride", "NCAA D1", "PG/SG"],
  },
  {
    type: "Trial",
    title: "Basketball Africa League Development Trial",
    org: "BAL Official Partner",
    location: "🌍 Senegal / Nigeria",
    deadline: "January 30, 2027",
    trust: "L2+",
    sport: "Basketball",
    desc: "Open trials for BAL development camps. Athletes ages 16–22 from Sub-Saharan Africa. Travel and accommodation covered for shortlisted candidates.",
    tags: ["BAL", "Development", "16–22 yrs"],
  },
  {
    type: "Scholarship",
    title: "French ProB Academy Scholarship",
    org: "French Basketball Federation Partner",
    location: "🇫🇷 France",
    deadline: "February 28, 2027",
    trust: "L4",
    sport: "Basketball",
    desc: "Elite scholarship for African prospects targeting European professional leagues. L4 verification required. Full dossier dispatch to ProB clubs.",
    tags: ["Elite", "ProB", "Europe"],
  },
  {
    type: "Trial",
    title: "East Africa Basketball Federation Combine",
    org: "EABA Official",
    location: "🇰🇪 Nairobi, Kenya",
    deadline: "December 20, 2026",
    trust: "L1+",
    sport: "Basketball",
    desc: "Annual open combine for East African athletes. Regional showcases across Rwanda, Kenya, Tanzania, Uganda, and Ethiopia. Transport bursaries available.",
    tags: ["East Africa", "Open", "Annual"],
  },
  {
    type: "Scholarship",
    title: "FERWABA National Program Bursary",
    org: "FERWABA Rwanda",
    location: "🇷🇼 Rwanda",
    deadline: "November 30, 2026",
    trust: "L2+",
    sport: "Basketball",
    desc: "FERWABA national talent bursary covering training fees, equipment, and national team trial access for top L2+ verified Rwandan athletes.",
    tags: ["Rwanda", "National", "FERWABA"],
  },
  {
    type: "Trial",
    title: "NBA Academy Africa Selection Camp",
    org: "NBA Africa",
    location: "🌍 Multiple African cities",
    deadline: "April 1, 2027",
    trust: "L3+",
    sport: "Basketball",
    desc: "NBA Africa selection camp for elite prospects. AthloLink is an official identification partner. L3+ profiles dispatched automatically to NBA Africa scouts.",
    tags: ["NBA", "Elite", "Official Partner"],
  },
];

const trustColors = {
  "L1+": "text-blue-400 border-blue-400/30",
  "L2+": "text-purple-400 border-purple-400/30",
  "L3+": "text-yellow-400 border-yellow-400/30",
  "L4":  "text-[#1DB954] border-[#1DB954]/40",
};

export default function ScholarshipsPage() {
  const { theme } = useTheme();
  const dark = theme === "dark";
  const cardBg = dark ? "bg-[#0F0F0F] border-white/8" : "bg-white border-black/6 shadow-sm";
  const head   = dark ? "text-white" : "text-[#0A1A0A]";
  const sub    = dark ? "text-white/45" : "text-black/45";

  return (
    <PageShell
      badge="Scholarships & Trials"
      title={<>Opportunities for<br /><span className="text-[#1DB954]">Verified Athletes.</span></>}
      subtitle="AthloLink connects verified athletes directly to scholarships, trials, and development programs worldwide. Your trust level determines your eligibility."
    >
      <section className={`py-24 ${dark ? "bg-[#0A0A0A]" : "bg-[#F4F9F4]"}`}>
        <div className="mx-auto max-w-7xl px-5 lg:px-10">
          {/* Filter bar */}
          <div className="flex flex-wrap items-center gap-3 mb-10">
            <span className={`text-[10px] font-black uppercase tracking-widest ${sub}`}>Filter by:</span>
            {["All", "Scholarships", "Trials", "East Africa", "International", "NBA Partners"].map((f) => (
              <button key={f} className={`rounded-full border px-4 py-1.5 text-[10px] font-black uppercase tracking-widest transition-all ${
                f === "All"
                  ? "border-[#1DB954]/50 bg-[#1DB954]/10 text-[#1DB954]"
                  : dark ? "border-white/10 text-white/40 hover:text-white" : "border-black/10 text-black/40 hover:text-black"
              }`}>{f}</button>
            ))}
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {opportunities.map((opp) => (
              <div key={opp.title} className={`flex flex-col rounded-2xl border p-6 hover:border-[#1DB954]/25 transition-all ${cardBg}`}>
                <div className="flex items-center justify-between mb-3">
                  <span className={`text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-full border ${
                    opp.type === "Scholarship" ? "text-[#1DB954] border-[#1DB954]/30" : "text-blue-400 border-blue-400/30"
                  }`}>{opp.type}</span>
                  <span className={`text-[9px] font-black px-2 py-1 rounded-full border ${trustColors[opp.trust] || "text-white/40 border-white/15"}`}>
                    {opp.trust} required
                  </span>
                </div>
                <h3 className={`text-base font-bold mb-1 ${head}`}>{opp.title}</h3>
                <p className="text-[11px] text-[#1DB954] font-bold mb-3">{opp.org}</p>
                <p className={`text-sm leading-relaxed flex-1 mb-4 ${sub}`}>{opp.desc}</p>
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {opp.tags.map((tag) => (
                    <span key={tag} className={`text-[9px] font-bold px-2 py-1 rounded-full ${dark ? "bg-white/5 text-white/50" : "bg-black/5 text-black/50"}`}>{tag}</span>
                  ))}
                </div>
                <div className={`flex items-center justify-between pt-4 border-t ${dark ? "border-white/5" : "border-black/5"}`}>
                  <div>
                    <p className={`text-[9px] uppercase tracking-widest font-bold ${sub}`}>{opp.location}</p>
                    <p className={`text-[10px] font-bold ${dark ? "text-white/50" : "text-black/50"}`}>Deadline: {opp.deadline}</p>
                  </div>
                  <Link href="/signup" className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-[#1DB954] hover:gap-2 transition-all">
                    Apply <ArrowRight size={10} />
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-14 rounded-2xl border border-[#1DB954]/20 bg-[#1DB954]/5 p-8 text-center">
            <Shield size={28} className="text-[#1DB954] mx-auto mb-4" />
            <h3 className={`text-xl font-black mb-3 ${head}`}>Your trust level unlocks opportunities</h3>
            <p className={`text-sm max-w-lg mx-auto mb-6 ${sub}`}>
              Scholarship requirements vary. AthloLink identity reviews and coach endorsements are manual; biometric and computer-vision tiers are not currently available.
            </p>
            <div className="flex flex-wrap gap-4 justify-center">
              <Link href="/signup" className="inline-flex items-center gap-2 rounded-full bg-[#1DB954] px-7 py-3.5 text-[11px] font-black uppercase tracking-[0.2em] text-black hover:bg-[#17a34a] transition-all">
                Get Verified Free <ArrowRight size={13} />
              </Link>
              <Link href="/trust" className={`inline-flex items-center gap-2 rounded-full border px-7 py-3.5 text-[11px] font-black uppercase tracking-[0.2em] transition-all ${dark ? "border-white/15 text-white/60 hover:text-white" : "border-black/15 text-black/60 hover:text-black"}`}>
                Learn About Trust Ladder
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
