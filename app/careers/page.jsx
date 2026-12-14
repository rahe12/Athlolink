"use client";
import PageShell from "../../components/PageShell";
import Link from "next/link";
import { useTheme } from "../../components/ThemeProvider";
import { ArrowRight, MapPin } from "lucide-react";

const roles = [
  {
    title: "Senior Full-Stack Engineer",
    dept: "Engineering",
    type: "Full-time · Remote",
    location: "Kigali-first (Remote OK)",
    desc: "Build the core AthloLink platform — verification pipelines, scout dispatch engine, and athlete profile infrastructure. Next.js, Node.js, PostgreSQL, AWS.",
    skills: ["React/Next.js", "Node.js", "PostgreSQL", "AWS", "Computer Vision"],
  },
  {
    title: "AI / Computer Vision Engineer",
    dept: "Engineering",
    type: "Full-time · Remote",
    location: "Kigali-first (Remote OK)",
    desc: "Build the CV Combine Engine — pose estimation for athletic tests, anti-tamper liveness detection, and biometric face-matching for identity verification.",
    skills: ["Python", "OpenCV", "TensorFlow/PyTorch", "MediaPipe", "AWS Rekognition"],
  },
  {
    title: "Scout Partnerships Manager",
    dept: "Partnerships",
    type: "Full-time · Africa-based",
    location: "Nairobi / Lagos / Kigali",
    desc: "Grow and manage AthloLink's global scout partner network. Onboard NBA programs, European leagues, NCAA partners, and federation organizations.",
    skills: ["Basketball knowledge", "Partnership development", "CRM", "English + French preferred"],
  },
  {
    title: "Academy Growth Lead",
    dept: "Growth",
    type: "Full-time · Africa-based",
    location: "East & West Africa",
    desc: "Drive academy adoption across East and West Africa. Help academies onboard, run verification combines, and maximize their scout exposure.",
    skills: ["Sales/growth", "Basketball ecosystem", "Swahili or Yoruba preferred", "Road-warrior comfortable"],
  },
  {
    title: "Mobile Engineer (React Native)",
    dept: "Engineering",
    type: "Full-time · Remote",
    location: "Remote (Africa-based)",
    desc: "Build the AthloLink athlete mobile app — profile creation, CV combine recording, verification flow, and real-time scout notification system.",
    skills: ["React Native", "Expo", "TypeScript", "Mobile camera APIs", "Push notifications"],
  },
];

export default function CareersPage() {
  const { theme } = useTheme();
  const dark = theme === "dark";
  const head = dark ? "text-white" : "text-[#0A1A0A]";
  const sub  = dark ? "text-white/45" : "text-black/45";
  const cardBg = dark ? "bg-[#0F0F0F] border-white/8" : "bg-white border-black/6 shadow-sm";

  return (
    <PageShell
      badge="Careers"
      title={<>Build Africa's<br /><span className="text-[#1DB954]">sports future.</span></>}
      subtitle="We're a small, mission-driven team working on hard infrastructure problems in African sports. If this excites you, we want to meet you."
    >
      <section className={`py-24 ${dark ? "bg-[#0A0A0A]" : "bg-[#F4F9F4]"}`}>
        <div className="mx-auto max-w-4xl px-5 lg:px-10">
          {/* Culture */}
          <div className={`mb-16 rounded-2xl border border-[#1DB954]/20 bg-[#1DB954]/5 p-8`}>
            <h2 className={`text-2xl font-black tracking-tight mb-4 ${head}`}>Why join AthloLink?</h2>
            <div className={`grid sm:grid-cols-3 gap-6 text-sm ${sub}`}>
              <div><p className="font-bold text-[#1DB954] mb-1">Mission-first</p><p>We're solving a real infrastructure problem for African athletes. Your work directly connects talent with opportunity.</p></div>
              <div><p className="font-bold text-[#1DB954] mb-1">Africa-based</p><p>We're built in and for Africa. We're one of very few sports-tech companies founded on the continent for the continent.</p></div>
              <div><p className="font-bold text-[#1DB954] mb-1">Early stage</p><p>Join the founding team. High ownership, meaningful equity, and the chance to shape what becomes Africa's sports identity layer.</p></div>
            </div>
          </div>

          {/* Roles */}
          <p className="mb-3 text-[11px] font-black uppercase tracking-[0.4em] text-[#1DB954]">Open Roles</p>
          <h2 className={`text-3xl font-black tracking-tighter mb-10 ${head}`}>Current openings.</h2>
          <div className="flex flex-col gap-5">
            {roles.map((role) => (
              <div key={role.title} className={`rounded-2xl border p-6 hover:border-[#1DB954]/25 transition-all ${cardBg}`}>
                <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className="text-[9px] font-black uppercase tracking-widest text-[#1DB954] border border-[#1DB954]/30 rounded-full px-2.5 py-1">{role.dept}</span>
                      <span className={`text-[9px] font-bold ${sub}`}>{role.type}</span>
                    </div>
                    <h3 className={`text-lg font-bold mb-2 ${head}`}>{role.title}</h3>
                    <div className={`flex items-center gap-1.5 text-[11px] mb-3 ${sub}`}>
                      <MapPin size={11} /> {role.location}
                    </div>
                    <p className={`text-sm leading-relaxed mb-4 ${sub}`}>{role.desc}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {role.skills.map((s) => (
                        <span key={s} className={`text-[9px] font-bold px-2.5 py-1 rounded-full ${dark ? "bg-white/5 text-white/50" : "bg-black/5 text-black/50"}`}>{s}</span>
                      ))}
                    </div>
                  </div>
                  <div className="shrink-0">
                    <a href={`mailto:careers@athlolink.com?subject=Application: ${role.title}`}
                       className="inline-flex items-center gap-2 rounded-full bg-[#1DB954] px-5 py-2.5 text-[10px] font-black uppercase tracking-widest text-black hover:bg-[#17a34a] transition-all">
                      Apply <ArrowRight size={11} />
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className={`mt-14 text-center ${sub}`}>
            <p className="text-sm mb-3">Don't see a role that fits? We're always interested in exceptional people.</p>
            <a href="mailto:careers@athlolink.com" className="text-[#1DB954] font-black text-sm hover:underline">careers@athlolink.com</a>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
