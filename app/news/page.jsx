"use client";
import PageShell from "../../components/PageShell";
import Link from "next/link";
import { useTheme } from "../../components/ThemeProvider";
import { ArrowRight, Clock } from "lucide-react";

const articles = [
  {
    category: "Platform",
    title: "AthloLink Launches in Kigali: Africa's First Verification-First Athlete Network",
    excerpt: "AthloLink officially launches out of Kigali, Rwanda with 150+ verified athletes and partnerships with FERWABA, the Basketball Africa League, and 20+ global scout organizations.",
    date: "Nov 15, 2026",
    readTime: "5 min read",
    featured: true,
  },
  {
    category: "Verification",
    title: "How the L0–L4 Trust Ladder is Changing African Basketball Recruitment",
    excerpt: "A deep dive into AthloLink's five-tier verification system and why leading scouts from NCAA D1 programs and European leagues are trusting it as their primary talent source.",
    date: "Nov 10, 2026",
    readTime: "8 min read",
    featured: false,
  },
  {
    category: "Scouting",
    title: "From Lagos to Lyon: How Kofi Mensah Got Discovered in 14 Days",
    excerpt: "Nigerian point guard Kofi Mensah completed his L4 verification on a Tuesday. By the following Monday, he had three European scout inquiries. This is his story.",
    date: "Nov 5, 2026",
    readTime: "6 min read",
    featured: false,
  },
  {
    category: "Technology",
    title: "CV Combine Engine: The Science Behind Smartphone Athletic Testing",
    excerpt: "How AthloLink uses computer vision, pose estimation, and anti-tamper liveness detection to produce recruitment-grade athletic proof from a standard smartphone.",
    date: "Oct 28, 2026",
    readTime: "10 min read",
    featured: false,
  },
  {
    category: "Opportunities",
    title: "FERWABA Partners with AthloLink for 2027 National Selection Program",
    excerpt: "The Rwanda Basketball Federation will use AthloLink's verified athlete database as the primary pipeline for 2027 national team selection, covering all age groups.",
    date: "Oct 20, 2026",
    readTime: "4 min read",
    featured: false,
  },
  {
    category: "Industry",
    title: "Why Geography Should Not Be a Barrier to Basketball Greatness",
    excerpt: "A look at the structural gaps in African basketball recruitment — and how identity verification, structured data, and scout dispatch infrastructure close them.",
    date: "Oct 12, 2026",
    readTime: "7 min read",
    featured: false,
  },
];

const catColors = {
  Platform: "text-[#1DB954] border-[#1DB954]/30",
  Verification: "text-blue-400 border-blue-400/30",
  Scouting: "text-purple-400 border-purple-400/30",
  Technology: "text-yellow-400 border-yellow-400/30",
  Opportunities: "text-orange-400 border-orange-400/30",
  Industry: "text-pink-400 border-pink-400/30",
};

export default function NewsPage() {
  const { theme } = useTheme();
  const dark = theme === "dark";
  const cardBg = dark ? "bg-[#0F0F0F] border-white/8" : "bg-white border-black/6 shadow-sm";
  const head   = dark ? "text-white" : "text-[#0A1A0A]";
  const sub    = dark ? "text-white/45" : "text-black/45";

  const featured = articles.find((a) => a.featured);
  const rest = articles.filter((a) => !a.featured);

  return (
    <PageShell
      badge="News & Insights"
      title={<>African Basketball<br /><span className="text-[#1DB954]">Intelligence.</span></>}
      subtitle="The latest on African basketball recruitment, athlete success stories, platform updates, and industry trends."
    >
      <section className={`py-24 ${dark ? "bg-[#0A0A0A]" : "bg-[#F4F9F4]"}`}>
        <div className="mx-auto max-w-7xl px-5 lg:px-10">

          {/* Featured article */}
          {featured && (
            <div className={`mb-10 rounded-3xl border p-8 lg:p-10 hover:border-[#1DB954]/25 transition-all ${cardBg}`}>
              <div className="flex flex-col lg:flex-row gap-8">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-4">
                    <span className={`text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-full border ${catColors[featured.category]}`}>{featured.category}</span>
                    <span className="text-[10px] font-bold text-[#1DB954] border border-[#1DB954]/30 rounded-full px-3 py-1">Featured</span>
                  </div>
                  <h2 className={`text-2xl sm:text-3xl font-black tracking-tight mb-4 ${head}`}>{featured.title}</h2>
                  <p className={`text-base leading-relaxed mb-6 ${sub}`}>{featured.excerpt}</p>
                  <div className={`flex items-center gap-4 text-[11px] ${sub}`}>
                    <span>{featured.date}</span>
                    <span>·</span>
                    <span className="flex items-center gap-1"><Clock size={11} /> {featured.readTime}</span>
                  </div>
                </div>
                <div className={`lg:w-64 flex flex-col justify-end`}>
                  <button className="inline-flex items-center gap-2 rounded-full border border-[#1DB954]/40 px-6 py-3 text-[11px] font-black uppercase tracking-widest text-[#1DB954] hover:bg-[#1DB954]/10 transition-all">
                    Read Article <ArrowRight size={12} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Article grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {rest.map((article) => (
              <div key={article.title} className={`flex flex-col rounded-2xl border p-6 hover:border-[#1DB954]/25 transition-all cursor-pointer ${cardBg}`}>
                <div className="flex items-center gap-2 mb-4">
                  <span className={`text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full border ${catColors[article.category] || "text-white/40 border-white/15"}`}>{article.category}</span>
                </div>
                <h3 className={`text-base font-bold mb-3 flex-1 leading-snug ${head}`}>{article.title}</h3>
                <p className={`text-sm leading-relaxed mb-5 ${sub}`}>{article.excerpt}</p>
                <div className={`flex items-center justify-between pt-4 border-t text-[10px] ${dark ? "border-white/5 text-white/30" : "border-black/5 text-black/30"}`}>
                  <span>{article.date}</span>
                  <span className="flex items-center gap-1"><Clock size={10} /> {article.readTime}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PageShell>
  );
}
