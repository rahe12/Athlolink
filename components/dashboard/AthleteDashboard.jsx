"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AthletePassportCard from "./AthletePassportCard";
import InteractiveShotChart from "./InteractiveShotChart";
import OrganizationDirectory from "./OrganizationDirectory";
import MetricVerificationPanel from "./MetricVerificationPanel";
import VideoLibraryPanel from "./VideoLibraryPanel";
import AthleteGrowthPanel from "./AthleteGrowthPanel";
import {
  ShieldCheck,
  Lock,
  UploadCloud,
  CheckCircle2,
  Circle,
  ArrowRight,
  ExternalLink,
  QrCode,
  Trophy,
  Video,
  Activity,
  Copy,
  Check,
  User,
  Zap,
  TrendingUp,
  FileBadge,
  Sparkles,
  Flame,
  Award,
  ChevronRight,
  Calendar,
  Globe,
  Gauge,
  Share2,
  Download,
  AlertTriangle,
  Play,
  Crosshair,
  GraduationCap,
  MessageSquare,
  Bookmark,
  Target,
  Dumbbell,
  Clock,
  Send,
  Loader2,
} from "lucide-react";

export default function AthleteDashboard({ stats, theme, onRefresh, activeSection, onSectionChange, onEditProfile, hideTabs = false }) {
  const dark = theme === "dark";
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTabState] = useState("overview"); // Athlete dashboard sections
  const setActiveTab = (section) => {
    setActiveTabState(section);
    onSectionChange?.(section);
  };
  useEffect(() => {
    if (["overview", "opportunities", "applications", "discover_scouts", "discover_academies", "shotchart", "benchmarks", "passport", "stats", "combine", "training", "achievements", "kyc"].includes(activeSection)) {
      setActiveTabState(activeSection);
    }
  }, [activeSection]);
  const [showPassportCard, setShowPassportCard] = useState(false);

  // Application submission state
  const [submittingOppId, setSubmittingOppId] = useState(null);
  const [applyMessage, setApplyMessage] = useState({ text: "", type: "" });
  const [opportunityFilter, setOpportunityFilter] = useState("all");

  const profile = stats?.athlete?.profile;
  const checklist = stats?.athlete?.ladderChecklist || [];
  const kycDocs = stats?.athlete?.kycDocuments || [];
  const combineDrills = stats?.athlete?.combineDrills || [];
  const seasonStats = stats?.athlete?.seasonStats || [];
  const videos = stats?.athlete?.videos || [];
  const trainingSessions = stats?.athlete?.trainingSessions || [];
  const achievements = stats?.athlete?.achievements || [];
  const upcomingEvents = stats?.athlete?.upcomingEvents || [];
  const linkedCoach = stats?.athlete?.linkedCoach || null;
  const opportunities = stats?.athlete?.opportunities || [];
  const applications = stats?.athlete?.applications || [];
  const shotEvents = stats?.athlete?.shotEvents || [];
  const readinessLogs = stats?.athlete?.readinessLogs || [];
  const goals = stats?.athlete?.goals || [];
  const progressEntries = stats?.athlete?.progressEntries || [];
  const injuryReports = stats?.athlete?.injuryReports || [];
  const profileResources = stats?.athlete?.profileResources || [];
  const engagement = stats?.athlete?.engagement || { profileViews30d: 0, shortlistsCount: 0, inquiriesCount: 0 };
  const combineBenchmarks = stats?.athlete?.combineBenchmarks || {};
  const inquiries = stats?.athlete?.inquiries || [];
  const profileTasks = [
    { label: "Profile photo", done: Boolean(stats?.user?.avatarUrl), tab: "overview" },
    { label: "Position", done: Boolean(profile?.primary_position), tab: "overview" },
    { label: "Headline", done: Boolean(profile?.headline), tab: "overview" },
    { label: "Graduation year", done: Boolean(profile?.graduation_year), tab: "overview" },
    { label: "Physical measurements", done: Boolean(profile?.height_cm && profile?.wingspan_cm), tab: "passport" },
    { label: "Highlight video", done: videos.length > 0, tab: "combine" },
    { label: "Season statistics", done: seasonStats.length > 0, tab: "stats" },
  ];
  const profileCompletion = Math.round(profileTasks.filter((task) => task.done).length / profileTasks.length * 100);

  const currentTier = profile?.current_trust_tier || "L0";
  const tierLabels = { L0: "Profile created", L1: "Identity reviewed", L2: "Stats endorsed", L3: "Unavailable tier", L4: "Unavailable tier" };
  const publicSlug = profile?.public_slug;
  const publicUrl = publicSlug ? (typeof window !== "undefined" ? `${window.location.origin}/athletes/${publicSlug}` : `/athletes/${publicSlug}`) : "";

  // Trust Ladder calculation from real DB
  const completedCount = checklist.filter((item) => item.completed).length;
  const progressPercent = Math.round((completedCount / (checklist.length || 5)) * 100);

  // Real physicals from database
  const heightCm = profile?.height_cm ? parseFloat(profile.height_cm) : null;
  const wingspanCm = profile?.wingspan_cm ? parseFloat(profile.wingspan_cm) : null;
  const standingReachCm = profile?.standing_reach_cm ? parseFloat(profile.standing_reach_cm) : null;
  const weightKg = profile?.weight_kg ? parseFloat(profile.weight_kg) : null;
  const dominantHand = profile?.dominant_hand || "Not set";
  const primaryPos = profile?.primary_position || "Not set";
  const secondaryPos = profile?.secondary_position || "Not set";
  const apeIndex = wingspanCm !== null && heightCm !== null ? (wingspanCm - heightCm).toFixed(1) : "—";
  const measurementSource = (provenance, metricKey) => {
    if (['academy_endorsed', 'combine_audited', 'cv_verified'].includes(provenance)) return 'Verified measurement';
    if (provenance === 'self_reported') return 'Self-reported';
    const proof = stats?.athlete?.verifiedMetrics?.find((item) => item.metric_key === metricKey);
    if (proof) return `Coach/academy verified${proof.reviewed_at ? ` · ${new Date(proof.reviewed_at).toLocaleDateString()}` : ''}`;
    return 'Source not recorded';
  };

  // Real season metrics from database
  const ppg = profile?.season_ppg ? parseFloat(profile.season_ppg).toFixed(1) : "—";
  const rpg = profile?.season_rpg ? parseFloat(profile.season_rpg).toFixed(1) : "—";
  const apg = profile?.season_apg ? parseFloat(profile.season_apg).toFixed(1) : "—";
  const fgPct = profile?.season_fg_pct ? `${parseFloat(profile.season_fg_pct)}%` : "—";
  const threePPct = profile?.season_3p_pct ? `${parseFloat(profile.season_3p_pct)}%` : "—";

  // Styling tokens
  const cardBg = dark ? "bg-[#0F110F] border-white/10" : "bg-white border-black/8 shadow-sm";
  const innerCard = dark ? "bg-white/[0.03] border-white/8" : "bg-black/[0.02] border-black/8";
  const headColor = dark ? "text-white" : "text-[#0A1A0A]";
  const subColor = dark ? "text-white/50" : "text-black/50";

  const handleCopyLink = () => {
    if (typeof navigator !== "undefined") {
      if (!publicUrl) return;
      navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleApplyOpportunity = async (oppId) => {
    setSubmittingOppId(oppId);
    setApplyMessage({ text: "", type: "" });
    try {
      const res = await fetch("/api/opportunities/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ opportunityId: oppId }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit application");
      }
      setApplyMessage({ text: "Your application was submitted successfully.", type: "success" });
      if (onRefresh) onRefresh();
    } catch (e) {
      setApplyMessage({ text: e.message || "Failed to submit application", type: "error" });
    } finally {
      setSubmittingOppId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* 1. HERO ATHLETE IDENTITY CARD & REAL DATA BADGES */}
      <div className={`p-6 sm:p-8 rounded-3xl border ${cardBg} relative overflow-hidden backdrop-blur-md`}>
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full blur-3xl opacity-20"
          style={{ background: "radial-gradient(circle, #1DB954 0%, transparent 70%)" }}
        />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="flex items-start gap-4 sm:gap-6">
            <div className="relative">
              <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl bg-gradient-to-br from-[#1DB954]/30 to-[#0A1A0A] border border-[#1DB954]/40 flex items-center justify-center font-black text-2xl text-[#1DB954] shadow-lg shadow-[#1DB954]/10">
                {stats?.user?.avatarUrl ? <img src={stats.user.avatarUrl} alt="Your profile" className="h-full w-full rounded-2xl object-cover" /> : (stats?.user?.fullName?.[0]?.toUpperCase() || "?")}
              </div>
              <div className="absolute -bottom-2 -right-2 px-2 py-0.5 rounded-full bg-[#1DB954] text-black font-black text-[10px] uppercase tracking-wider border-2 border-[#0F110F] shadow">
                {currentTier}
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#1DB954]/20 text-[#1DB954] border border-[#1DB954]/30">
                  {currentTier} · {tierLabels[currentTier] || "Profile status"}
                </span>
                {profile?.graduation_year && <span className="text-xs text-white/40">• Class of {profile.graduation_year}</span>}
                {profile?.organization_name && <span className="text-xs text-white/40">• {profile.organization_name}</span>}
              </div>

              <h1 className={`text-2xl sm:text-3xl font-black tracking-tight ${headColor}`}>
                {stats?.user?.fullName || "Your athlete profile"}
              </h1>

              <p className={`text-xs sm:text-sm mt-1 max-w-xl ${subColor}`}>
                {profile?.headline || "Add a headline to introduce yourself to scouts."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setShowPassportCard(true)}
              disabled={!profile}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-black uppercase tracking-wider text-white flex items-center gap-2 transition-all active:scale-95 border border-white/10"
            >
              <QrCode size={14} className="text-[#1DB954]" />
              Official Passport Card
            </button>

            <button
              onClick={handleCopyLink}
              disabled={!publicSlug}
              className={`px-4 py-2.5 rounded-xl border border-white/15 hover:bg-white/5 text-xs font-bold flex items-center gap-2 transition-all active:scale-95 ${headColor}`}
            >
              {copied ? <Check size={14} className="text-[#1DB954]" /> : <Copy size={14} />}
              {copied ? "Link Copied!" : "Copy Link"}
            </button>

            {publicSlug && <Link
              href={`/athletes/${publicSlug}`}
              className="px-5 py-2.5 rounded-xl bg-[#1DB954] text-black text-xs font-black tracking-wide uppercase hover:brightness-110 active:scale-95 transition-all flex items-center gap-2 shadow-lg shadow-[#1DB954]/25"
            >
              <ExternalLink size={14} />
              Public Passport
            </Link>}
          </div>
        </div>

        {/* Real Career Stats Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-8 pt-6 border-t border-white/8">
          <div className={`p-3.5 rounded-xl border ${innerCard}`}>
            <span className={`text-[10px] uppercase font-bold tracking-wider ${subColor}`}>Season PPG</span>
            <p className={`text-xl font-black mt-0.5 ${headColor}`}>{ppg}</p>
            <span className="text-[10px] text-white/40">From your saved stats</span>
          </div>

          <div className={`p-3.5 rounded-xl border ${innerCard}`}>
            <span className={`text-[10px] uppercase font-bold tracking-wider ${subColor}`}>Season RPG</span>
            <p className={`text-xl font-black mt-0.5 ${headColor}`}>{rpg}</p>
            <span className="text-[10px] text-white/40">From your saved stats</span>
          </div>

          <div className={`p-3.5 rounded-xl border ${innerCard}`}>
            <span className={`text-[10px] uppercase font-bold tracking-wider ${subColor}`}>Season APG</span>
            <p className={`text-xl font-black mt-0.5 ${headColor}`}>{apg}</p>
            <span className="text-[10px] text-white/40">From your saved stats</span>
          </div>

          <div className={`p-3.5 rounded-xl border ${innerCard}`}>
            <span className={`text-[10px] uppercase font-bold tracking-wider ${subColor}`}>Field Goal %</span>
            <p className={`text-xl font-black mt-0.5 ${headColor}`}>{fgPct}</p>
            <span className="text-[10px] text-white/40">From your saved stats</span>
          </div>

          <div className={`p-3.5 rounded-xl border ${innerCard}`}>
            <span className={`text-[10px] uppercase font-bold tracking-wider ${subColor}`}>3-Point %</span>
            <p className={`text-xl font-black mt-0.5 ${headColor}`}>{threePPct}</p>
            <span className="text-[10px] text-white/40">From your saved stats</span>
          </div>
        </div>
      </div>

      {/* 2. SUB-WORKSPACE NAVIGATION TABS */}
      {!hideTabs && <div className="flex items-center gap-1.5 sm:gap-2 border-b border-white/8 pb-2 overflow-x-auto no-scrollbar scroll-smooth w-full">
        {[
          { id: "overview", label: "Overview & Roadmap", icon: Activity },
          { id: "opportunities", label: "Opportunities & Scholarships", icon: GraduationCap, count: opportunities.length },
          { id: "shotchart", label: "Interactive Shot Map", icon: Crosshair, count: shotEvents.length },
          { id: "benchmarks", label: "Combine Benchmarks", icon: Gauge },
          { id: "passport", label: "Physicals & Biometrics", icon: User },
          { id: "stats", label: "Career Season Stats", icon: TrendingUp, count: seasonStats.length },
          { id: "combine", label: "CV Combine & Film", icon: Zap, count: combineDrills.length },
          { id: "training", label: "Training & Readiness", icon: Calendar },
          { id: "achievements", label: "Achievements & Events", icon: Trophy },
          { id: "kyc", label: "AES-256 KYC Vault", icon: Lock, count: kycDocs.length },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl text-[11px] sm:text-xs font-black uppercase tracking-wider flex items-center gap-2 whitespace-nowrap shrink-0 transition-all ${
                isActive
                  ? "bg-[#1DB954] text-black shadow-md shadow-[#1DB954]/20"
                  : dark
                  ? "text-white/60 hover:text-white hover:bg-white/5"
                  : "text-black/60 hover:text-black hover:bg-black/5"
              }`}
            >
              <Icon size={14} />
              {tab.label}
              {tab.count !== undefined && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                    isActive ? "bg-black/20 text-black" : "bg-white/10 text-white/60"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>}

      {/* TAB 1: OVERVIEW & ROADMAP */}
      {activeTab === "overview" && (
        <div className="space-y-8">
          {/* Scout Engagement & Metrics Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className={`p-5 rounded-2xl border ${cardBg}`}>
              <div className="flex items-center justify-between mb-2">
                <span className={`text-[11px] font-bold uppercase tracking-wider ${subColor}`}>Profile Views (30d)</span>
                <div className="p-2 rounded-xl bg-[#1DB954]/15 text-[#1DB954]">
                  <Activity size={16} />
                </div>
              </div>
              <p className={`text-2xl font-black ${headColor}`}>{engagement.profileViews30d ?? "—"}</p>
              <span className="text-[11px] text-white/45 mt-1 block">Unique visitors in the past 30 days</span>
            </div>

            <div className={`p-5 rounded-2xl border ${cardBg}`}>
              <div className="flex items-center justify-between mb-2">
                <span className={`text-[11px] font-bold uppercase tracking-wider ${subColor}`}>Scout Shortlists</span>
                <div className="p-2 rounded-xl bg-blue-400/15 text-blue-400">
                  <Bookmark size={16} />
                </div>
              </div>
              <p className={`text-2xl font-black ${headColor}`}>{engagement.shortlistsCount}</p>
              <span className="text-[11px] text-white/45 mt-1 block">Your profile shortlist count</span>
            </div>

            <div className={`p-5 rounded-2xl border ${cardBg}`}>
              <div className="flex items-center justify-between mb-2">
                <span className={`text-[11px] font-bold uppercase tracking-wider ${subColor}`}>Recruitment Inquiries</span>
                <div className="p-2 rounded-xl bg-purple-400/15 text-purple-400">
                  <MessageSquare size={16} />
                </div>
              </div>
              <p className={`text-2xl font-black ${headColor}`}>{engagement.inquiriesCount}</p>
              <span className="text-[11px] text-purple-400 mt-1 block">Trial & Bursary Requests</span>
            </div>

            <div className={`p-5 rounded-2xl border ${cardBg}`}>
              <div className="flex items-center justify-between mb-2">
                <span className={`text-[11px] font-bold uppercase tracking-wider ${subColor}`}>Ape Index</span>
                <div className="p-2 rounded-xl bg-[#1DB954]/15 text-[#1DB954]">
                  <Gauge size={16} />
                </div>
              </div>
              <p className={`text-2xl font-black ${headColor}`}>+{apeIndex} cm</p>
              <span className={`text-[11px] mt-1 block ${subColor}`}>{wingspanCm !== null && heightCm !== null ? "Wingspan minus height" : "Add measurements to calculate"}</span>
            </div>
          </div>

          <section className={`p-5 sm:p-6 rounded-2xl border ${cardBg}`} aria-labelledby="profile-progress-title">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 id="profile-progress-title" className={`text-sm font-black ${headColor}`}>Recruiting profile completeness</h3>
                <p className={`mt-1 text-xs ${subColor}`}>Complete the details scouts use to review a prospect. Only add information you are comfortable sharing.</p>
              </div>
              <span className="text-sm font-black text-[#1DB954]">{profileCompletion}%</span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#1DB954] transition-all" style={{ width: `${profileCompletion}%` }} /></div>
            <div className="mt-4 flex flex-wrap gap-2">
              {profileTasks.map((task) => <button key={task.label} type="button" onClick={() => setActiveTab(task.tab)} className={`rounded-full border px-3 py-1.5 text-xs ${task.done ? "border-[#1DB954]/30 bg-[#1DB954]/10 text-[#1DB954]" : `border-white/10 ${subColor} hover:border-[#1DB954]/50`}`} aria-label={`${task.done ? "Completed" : "Add"}: ${task.label}`}>
                {task.done ? "✓" : "+"} {task.label}
              </button>)}
            </div>
          </section>

          {/* Verification Ladder & Scout Interest */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7">
              <div className={`p-6 sm:p-7 rounded-3xl border ${cardBg}`}>
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className={`text-base font-black uppercase tracking-tight ${headColor}`}>
                      Verification Ladder Progress
                    </h3>
                    <p className={`text-xs mt-0.5 ${subColor}`}>
                      Progression unlocks global scout alerts and college tryout invitations.
                    </p>
                  </div>
                  <Link href="/trust" className="text-xs text-[#1DB954] font-bold hover:underline flex items-center gap-1">
                    Ladder Specs <ChevronRight size={12} />
                  </Link>
                </div>

                <div className="space-y-4">
                  {checklist.map((item) => (
                    <div
                      key={item.level}
                      className={`p-4 rounded-2xl border transition-all ${
                        item.completed
                          ? "border-[#1DB954]/30 bg-[#1DB954]/5"
                          : dark
                          ? "border-white/5 bg-white/2"
                          : "border-black/5 bg-black/2"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div className="mt-0.5">
                            {item.completed ? (
                              <CheckCircle2 size={18} className="text-[#1DB954]" />
                            ) : (
                              <Circle size={18} className="text-white/25" />
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-black uppercase tracking-wider text-[#1DB954]">
                                {item.level}
                              </span>
                              <span className={`text-sm font-bold ${headColor}`}>{item.title}</span>
                            </div>
                            <p className={`text-xs mt-1 ${subColor}`}>{item.desc}</p>
                          </div>
                        </div>

                        {!item.completed && item.level === "L1" && (
                          <Link
                            href="/kyc"
                            className="px-3 py-1.5 rounded-xl bg-[#1DB954] text-black text-[10px] font-black uppercase tracking-wider hover:brightness-110 shrink-0"
                          >
                            Verify ID
                          </Link>
                        )}
                        {!item.completed && item.level === "L4" && (
                          <Link
                            href="/combine"
                            className="px-3 py-1.5 rounded-xl bg-[#1DB954] text-black text-[10px] font-black uppercase tracking-wider hover:brightness-110 shrink-0"
                          >
                            Record CV
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Inquiries & Opportunities Quick Card */}
            <div className="lg:col-span-5 space-y-6">
              {/* Direct Scout Inquiries */}
              <div className={`p-6 sm:p-7 rounded-3xl border ${cardBg}`}>
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/8">
                  <div className="flex items-center gap-2">
                    <MessageSquare size={16} className="text-purple-400" />
                    <h3 className={`text-sm font-black uppercase ${headColor}`}>Scout Dispatch Inquiries</h3>
                  </div>
                  <span className="text-[10px] font-mono text-purple-400 bg-purple-400/10 px-2 py-0.5 rounded-full border border-purple-400/20">
                    {inquiries.length} Active
                  </span>
                </div>

                <div className="space-y-3">
                  {inquiries.map((inq) => (
                    <div key={inq.inquiry_id} className={`p-3.5 rounded-2xl border ${innerCard} space-y-1.5`}>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white">{inq.scout_name}</span>
                        <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-[#1DB954]/15 text-[#1DB954]">
                          {inq.status}
                        </span>
                      </div>
                      <h5 className="text-[11px] font-semibold text-white/90">{inq.subject}</h5>
                      <p className={`text-[10px] line-clamp-2 ${subColor}`}>{inq.message}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Top Matched Opportunity */}
              {opportunities.length > 0 && (
                <div className={`p-6 sm:p-7 rounded-3xl border border-[#1DB954]/30 bg-gradient-to-br from-[#1DB954]/10 to-transparent relative`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-black uppercase tracking-wider text-[#1DB954] flex items-center gap-1">
                      <Sparkles size={12} /> Top Profile Fit Estimate
                    </span>
                    <span className="px-2.5 py-1 rounded-full text-xs font-black bg-[#1DB954] text-black">
                      {opportunities[0].matchPercentage?.toFixed(0)}% Fit
                    </span>
                  </div>
                  <h4 className={`text-sm font-black mt-1 ${headColor}`}>{opportunities[0].title}</h4>
                  <p className={`text-xs mt-1.5 line-clamp-2 ${subColor}`}>{opportunities[0].description}</p>
                  <button
                    onClick={() => setActiveTab("opportunities")}
                    className="mt-4 text-xs font-bold text-[#1DB954] flex items-center gap-1 hover:underline"
                  >
                    View All Matching Scholarships <ArrowRight size={13} />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: OPPORTUNITIES & SCHOLARSHIP MATCHER */}
      {activeTab === "opportunities" && (
        <div className="space-y-6">
          <div className={`p-6 sm:p-8 rounded-3xl border ${cardBg}`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-white/8">
              <div>
                <h3 className={`text-lg font-black uppercase tracking-tight ${headColor}`}>
                  Opportunities &amp; Scholarship Matcher
                </h3>
                <p className={`text-xs ${subColor}`}>
                  A profile fit estimate based on the published requirements and your saved details. It is not a recruiting probability.
                </p>
              </div>
              <span className="text-xs font-mono text-[#1DB954] bg-[#1DB954]/10 border border-[#1DB954]/30 px-3 py-1 rounded-full shrink-0">
                {opportunities.length} Open Programs
              </span>
            </div>

            {applyMessage.text && (
              <div
                className={`p-4 rounded-2xl mb-6 text-xs flex items-center gap-2 ${
                  applyMessage.type === "success"
                    ? "bg-[#1DB954]/15 border border-[#1DB954]/30 text-[#1DB954]"
                    : "bg-red-500/15 border border-red-500/30 text-red-400"
                }`}
              >
                <CheckCircle2 size={16} /> {applyMessage.text}
              </div>
            )}

            <div className="mb-5 flex flex-wrap items-center gap-2" role="group" aria-label="Filter opportunities">
              {[{ id: "all", label: "All opportunities" }, { id: "open", label: "Not applied" }, { id: "applied", label: "My applications" }].map((filter) => <button key={filter.id} type="button" onClick={() => setOpportunityFilter(filter.id)} className={`rounded-full border px-3.5 py-2 text-xs font-bold ${opportunityFilter === filter.id ? "border-[#1DB954] bg-[#1DB954] text-black" : `border-white/10 ${subColor}`}`}>{filter.label}{filter.id === "applied" ? ` (${opportunities.filter((opp) => opp.isApplied || opp.submission_id).length})` : ""}</button>)}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {opportunities.filter((opp) => opportunityFilter === "all" || (opportunityFilter === "applied" ? opp.isApplied || opp.submission_id : !(opp.isApplied || opp.submission_id))).map((opp) => {
                const matchScore = Number.isFinite(Number(opp.matchPercentage)) ? Number(opp.matchPercentage) : null;
                const isHighMatch = matchScore !== null && matchScore >= 85;
                const isApplied = opp.isApplied || opp.submission_id;

                return (
                  <div
                    key={opp.opportunity_id}
                    className={`p-6 rounded-3xl border transition-all flex flex-col justify-between ${
                      isHighMatch ? "border-[#1DB954]/30 bg-[#1DB954]/[0.03]" : innerCard
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/10 text-white/80">
                          {opp.opp_type?.replace(/_/g, " ")}
                        </span>
                        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1DB954]/20 border border-[#1DB954]/40 text-[#1DB954] text-xs font-black">
                          {matchScore === null ? "Fit not available" : `${matchScore.toFixed(0)}% Fit estimate`}
                        </div>
                      </div>

                      <h4 className={`text-base font-black tracking-tight ${headColor}`}>{opp.title}</h4>
                      <p className={`text-xs font-medium text-white/60 mt-1`}>
                        {opp.organization_name || "International Athletic Program"} • {opp.location_city}, {opp.location_country}
                      </p>
                      <p className={`text-xs mt-3 leading-relaxed ${subColor}`}>{opp.description}</p>

                      {/* Criteria Tags */}
                      <div className="flex flex-wrap gap-1.5 mt-4 pt-3 border-t border-white/5">
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-white/60 border border-white/5">
                          Req: {opp.min_trust_tier}+ Tier
                        </span>
                        {opp.required_positions?.map((p) => (
                          <span key={p} className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-white/60 border border-white/5">
                            {p}
                          </span>
                        ))}
                        {opp.min_height_cm && (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-white/60 border border-white/5">
                            ≥ {opp.min_height_cm}cm
                          </span>
                        )}
                        {opp.requires_valid_passport && (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-400/10 text-amber-300 border border-amber-400/20">
                            Valid Passport Req
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 mt-6 pt-4 border-t border-white/10">
                      <span className="text-[11px] font-mono text-white/40">
                        Deadline: {opp.application_deadline ? new Date(opp.application_deadline).toLocaleDateString() : "Rolling"}
                      </span>

                      {isApplied ? (
                        <span className="px-4 py-2 rounded-xl bg-blue-500/15 border border-blue-500/30 text-blue-400 text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
                          <Check size={14} /> Applied ({opp.submission_stage || "Shortlisted"})
                        </span>
                      ) : (
                        <button
                          onClick={() => handleApplyOpportunity(opp.opportunity_id)}
                          disabled={submittingOppId === opp.opportunity_id}
                          className="px-5 py-2.5 rounded-xl bg-[#1DB954] text-black text-xs font-black uppercase tracking-wider hover:brightness-110 active:scale-95 transition-all flex items-center gap-1.5"
                        >
                          {submittingOppId === opp.opportunity_id ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Send size={14} />
                          )}
                          Apply Now
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
              {opportunities.filter((opp) => opportunityFilter === "all" || (opportunityFilter === "applied" ? opp.isApplied || opp.submission_id : !(opp.isApplied || opp.submission_id))).length === 0 && <div className={`md:col-span-2 rounded-2xl border p-8 text-center ${innerCard}`}><h4 className={`text-sm font-bold ${headColor}`}>{opportunityFilter === "applied" ? "No applications yet" : opportunityFilter === "open" ? "You have applied to every listed opportunity" : "No opportunities are open right now"}</h4><p className={`mt-1 text-xs ${subColor}`}>New programs will appear here when they are published.</p></div>}
            </div>
          </div>
        </div>
      )}

      {/* Applications are read from saved opportunity submissions. */}
      {activeTab === "applications" && (
        <section className="space-y-4" aria-labelledby="athlete-applications-title">
          <div className="flex flex-col gap-2 border-b border-white/10 pb-4 sm:flex-row sm:items-end sm:justify-between">
            <div><h3 id="athlete-applications-title" className={`text-lg font-bold ${headColor}`}>My applications</h3><p className={`mt-1 text-xs ${subColor}`}>Track the status of applications submitted with your athlete profile.</p></div>
            <span className="text-xs text-white/45">{applications.length} saved application{applications.length === 1 ? "" : "s"}</span>
          </div>
          {applications.length === 0 ? (
            <div className={`rounded-xl border border-dashed p-10 text-center ${innerCard}`}><GraduationCap className="mx-auto text-white/25" size={24} /><h4 className={`mt-3 text-sm font-semibold ${headColor}`}>No applications submitted</h4><p className={`mt-1 text-xs ${subColor}`}>When you apply to an opportunity, its status will appear here.</p><button type="button" onClick={() => setActiveTab("opportunities")} className="mt-4 rounded-lg bg-[#13C978] px-4 py-2 text-xs font-semibold text-[#07111F]">Browse opportunities</button></div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-white/[0.09] bg-[#0B1928]">
              <div className="hidden grid-cols-[minmax(0,1.5fr)_minmax(130px,1fr)_minmax(110px,0.7fr)_minmax(100px,0.6fr)] gap-4 border-b border-white/[0.08] px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-white/40 md:grid"><span>Opportunity</span><span>Organization / Location</span><span>Applied</span><span>Status</span></div>
              <div className="divide-y divide-white/[0.07]">{applications.map((application) => <article key={application.submission_id} className="grid gap-3 px-4 py-4 md:grid-cols-[minmax(0,1.5fr)_minmax(130px,1fr)_minmax(110px,0.7fr)_minmax(100px,0.6fr)] md:items-center md:gap-4">
                <div className="min-w-0"><h4 className="truncate text-sm font-semibold text-white">{application.opportunity_title}</h4><p className="mt-1 text-[10px] text-white/40">{String(application.opp_type || "").replaceAll("_", " ")}{application.eligibility_match_score !== null ? ` · ${Number(application.eligibility_match_score).toFixed(0)}% fit estimate` : ""}</p></div>
                <div className="text-xs text-white/55">{[application.organization_name, application.location_city, application.location_country].filter(Boolean).join(" · ") || "Organization not listed"}</div>
                <div className="text-xs text-white/50">{new Date(application.created_at).toLocaleDateString()}</div>
                <div><span className={`inline-flex rounded-md border px-2.5 py-1 text-[10px] font-semibold ${application.stage === "declined" ? "border-red-400/25 bg-red-400/10 text-red-200" : application.stage === "placed" ? "border-[#13C978]/25 bg-[#13C978]/10 text-[#7ce2ad]" : "border-blue-300/20 bg-blue-300/[0.08] text-blue-200"}`}>{String(application.stage || "assigned").replaceAll("_", " ")}</span></div>
              </article>)}</div>
            </div>
          )}
        </section>
      )}

      {activeTab === "discover_scouts" && <OrganizationDirectory kind="scouts" theme={theme} />}
      {activeTab === "discover_academies" && <OrganizationDirectory kind="academies" theme={theme} />}

      {/* TAB 3: INTERACTIVE SHOT CHART */}
      {activeTab === "shotchart" && (
        <InteractiveShotChart shotEvents={shotEvents} theme={theme} />
      )}

      {/* TAB 4: COMBINE BENCHMARKS & RADAR */}
      {activeTab === "benchmarks" && (
        <div className="space-y-6">
          <div className={`p-6 sm:p-8 rounded-3xl border ${cardBg}`}>
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/8">
              <div>
                <h3 className={`text-lg font-black uppercase tracking-tight ${headColor}`}>
                  Official Athletic Combine Percentiles
                </h3>
                <p className={`text-xs ${subColor}`}>
                  Your recorded combine metrics. Percentile comparisons appear when validated benchmarks are available.
                </p>
              </div>
              <span className="text-xs font-mono text-[#1DB954] bg-[#1DB954]/10 border border-[#1DB954]/30 px-3 py-1 rounded-full">
                {combineDrills.length} recorded tests
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {combineDrills.map((bench) => (
                <div key={bench.test_id} className={`p-5 rounded-2xl border ${innerCard} space-y-3`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className={`text-sm font-bold ${headColor}`}>{String(bench.drill || '').replaceAll('_', ' ')}</h4>
                      <p className="text-[11px] text-white/50">Captured {bench.captured_at ? new Date(bench.captured_at).toLocaleDateString() : 'date unavailable'}</p>
                    </div>
                    <div className="text-right">
                      <span className={`text-lg font-black ${headColor}`}>{bench.primary_metric_value} {bench.primary_metric_unit}</span>
                      <span className="text-[10px] text-amber-400 block">Self-reported · not verified</span>
                    </div>
                  </div>

                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: PHYSICALS & BIOMETRICS */}
      {activeTab === "passport" && (
        <div className="space-y-6">
          <div className={`p-6 sm:p-8 rounded-3xl border ${cardBg}`}>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-4">
              <div>
                <h3 className={`text-lg font-black uppercase tracking-tight ${headColor}`}>My profile &amp; physical measurements</h3>
                <p className={`mt-1 text-xs ${subColor}`}>Keep your athlete identity current and review the measurements on your public passport.</p>
              </div>
              {onEditProfile && <button type="button" onClick={onEditProfile} className="rounded-xl bg-[#1DB954] px-4 py-2.5 text-xs font-black uppercase tracking-wider text-black hover:brightness-110">Edit profile</button>}
            </div>
            <div className={`mb-5 grid gap-3 rounded-2xl border p-4 sm:grid-cols-2 ${innerCard}`}>
              <div><span className={`text-[10px] font-bold uppercase tracking-wider ${subColor}`}>Athlete</span><p className={`mt-1 text-sm font-bold ${headColor}`}>{stats?.user?.fullName || "Name not set"}</p></div>
              <div><span className={`text-[10px] font-bold uppercase tracking-wider ${subColor}`}>Position</span><p className={`mt-1 text-sm font-bold ${headColor}`}>{primaryPos}{secondaryPos !== "Not set" ? ` · ${secondaryPos}` : ""}</p></div>
              <div><span className={`text-[10px] font-bold uppercase tracking-wider ${subColor}`}>Graduation year</span><p className={`mt-1 text-sm font-bold ${headColor}`}>{profile?.graduation_year || "Not set"}</p></div>
              <div><span className={`text-[10px] font-bold uppercase tracking-wider ${subColor}`}>Headline</span><p className={`mt-1 text-sm font-bold ${headColor}`}>{profile?.headline || "Add a headline to introduce yourself."}</p></div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className={`p-5 rounded-2xl border ${innerCard}`}>
                <span className={`text-[10px] uppercase font-bold tracking-wider ${subColor}`}>Standing Height</span>
                <p className={`text-2xl font-black mt-1 ${headColor}`}>{heightCm ?? '—'}{heightCm !== null ? ' cm' : ''}</p>
                <span className="text-[10px] font-mono text-white/50">{measurementSource(profile?.height_provenance, 'height_cm')}</span>
              </div>
              <div className={`p-5 rounded-2xl border ${innerCard}`}>
                <span className={`text-[10px] uppercase font-bold tracking-wider ${subColor}`}>Wingspan</span>
                <p className={`text-2xl font-black mt-1 ${headColor}`}>{wingspanCm ?? '—'}{wingspanCm !== null ? ' cm' : ''}</p>
                <span className="text-[10px] font-mono text-white/50">{measurementSource(profile?.wingspan_provenance, 'wingspan_cm')} · Ape Index: {apeIndex}{apeIndex !== '—' ? ' cm' : ''}</span>
              </div>
              <div className={`p-5 rounded-2xl border ${innerCard}`}>
                <span className={`text-[10px] uppercase font-bold tracking-wider ${subColor}`}>Standing Reach</span>
                <p className={`text-2xl font-black mt-1 ${headColor}`}>{standingReachCm ?? '—'}{standingReachCm !== null ? ' cm' : ''}</p>
                <span className="text-[10px] font-mono text-white/50">{measurementSource(null, 'standing_reach_cm')}</span>
              </div>
              <div className={`p-5 rounded-2xl border ${innerCard}`}>
                <span className={`text-[10px] uppercase font-bold tracking-wider ${subColor}`}>Weight / Body Mass</span>
                <p className={`text-2xl font-black mt-1 ${headColor}`}>{weightKg ?? '—'}{weightKg !== null ? ' kg' : ''}</p>
                <span className="text-[10px] font-mono text-white/50">{measurementSource(null, 'weight_kg')} · {dominantHand !== 'Not set' ? `${dominantHand} handed` : 'dominant hand not listed'}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: CAREER SEASON STATS */}
      {activeTab === "stats" && (
        <div className="space-y-6">
          <div className={`p-6 sm:p-8 rounded-3xl border ${cardBg}`}>
            <h3 className={`text-lg font-black uppercase tracking-tight mb-6 pb-4 border-b border-white/8 ${headColor}`}>
              Historical Season-by-Season Progression
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-white/50 uppercase font-mono text-[10px]">
                    <th className="pb-3">Season</th>
                    <th className="pb-3">Competition</th>
                    <th className="pb-3">GP</th>
                    <th className="pb-3">PPG</th>
                    <th className="pb-3">RPG</th>
                    <th className="pb-3">APG</th>
                    <th className="pb-3">FG%</th>
                    <th className="pb-3">3P%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {seasonStats.map((st) => (
                    <tr key={st.stat_id || st.season_year} className="hover:bg-white/[0.02]">
                      <td className="py-3 font-mono font-bold text-[#1DB954]">{st.season_year}</td>
                      <td className="py-3 font-bold text-white">{st.competition_name}</td>
                      <td className="py-3 text-white/70">{st.games_played}</td>
                      <td className="py-3 font-black text-white">{st.ppg}</td>
                      <td className="py-3 text-white/80">{st.rpg}</td>
                      <td className="py-3 text-white/80">{st.apg}</td>
                      <td className="py-3 font-mono text-[#1DB954]">{st.fg_pct}%</td>
                      <td className="py-3 font-mono text-[#1DB954]">{st.three_p_pct}%</td>
                    </tr>
                  ))}
                  {seasonStats.length === 0 && <tr><td colSpan={8} className="py-8 text-center text-sm text-white/50">No season stats yet. Your coach or academy can add verified results.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: CV COMBINE & FILM */}
      {activeTab === "combine" && (
        <div className="space-y-6">
          <VideoLibraryPanel videos={videos} theme={theme} onRefresh={onRefresh} />
          <div className={`p-6 sm:p-8 rounded-3xl border ${cardBg}`}>
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/8">
              <div>
                <h3 className={`text-lg font-black uppercase tracking-tight ${headColor}`}>
                  Combine submissions
                </h3>
                <p className={`text-xs ${subColor}`}>
                  Saved values are self-reported. Automated video analysis and certification are not configured.
                </p>
              </div>
              <Link
                href="/combine"
                className="px-4 py-2 rounded-xl bg-white/10 text-white/70 text-xs font-black uppercase tracking-wider hover:bg-white/15 transition-all flex items-center gap-1.5"
              >
                <Zap size={14} /> Record Drill
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {combineDrills.map((drill) => (
                <div key={drill.test_id} className={`p-5 rounded-2xl border ${innerCard}`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-[11px] font-bold uppercase tracking-wider ${subColor}`}>
                      {drill.drill?.replace(/_/g, " ")}
                    </span>
                    <span className="text-[10px] font-mono font-bold text-[#1DB954] bg-[#1DB954]/15 px-1.5 py-0.5 rounded">
                      Not verified
                    </span>
                  </div>

                  <p className={`text-3xl font-black mt-1 ${headColor}`}>
                    {parseFloat(drill.primary_metric_value).toFixed(1)} <span className="text-sm font-sans font-normal text-white/50">{drill.primary_metric_unit}</span>
                  </p>

                  <div className="mt-4 pt-3 border-t border-white/5 space-y-1 text-[10px] font-mono">
                    <div className="text-amber-400">Automated analysis unavailable</div>
                    <div className="flex justify-between text-white/40">
                      <span>Date:</span>
                      <span>{new Date(drill.captured_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 8: TRAINING, READINESS & GOALS */}
      {activeTab === "training" && (
        <div className="space-y-6">
          <AthleteGrowthPanel entries={progressEntries} injuries={injuryReports} resources={profileResources} theme={theme} onRefresh={onRefresh} />
          {/* Daily Readiness & 7-Day Workload Card */}
          <div className={`p-6 sm:p-8 rounded-3xl border ${cardBg}`}>
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/8">
              <div>
                <h3 className={`text-lg font-black uppercase tracking-tight ${headColor}`}>
                  Daily Player Readiness &amp; Workload
                </h3>
                <p className={`text-xs ${subColor}`}>
                  Monitored practice load, minutes played, and sleep recovery logged by coaching staff.
                </p>
              </div>
              <span className="text-xs font-mono text-[#1DB954] bg-[#1DB954]/10 border border-[#1DB954]/30 px-3 py-1 rounded-full">
                Workload: {readinessLogs.reduce((acc, cur) => acc + (parseInt(cur.minutes_played) || 0), 0)} min (14d)
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              {readinessLogs.slice(0, 3).map((r) => (
                <div key={r.readiness_id} className={`p-5 rounded-2xl border ${innerCard}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-[#1DB954] font-bold">
                      {new Date(r.log_date).toLocaleDateString()}
                    </span>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-white/10 text-white">
                      {r.status?.replace(/_/g, " ")}
                    </span>
                  </div>
                  <p className={`text-xl font-black mt-2 ${headColor}`}>{r.minutes_played} min</p>
                  <p className={`text-xs mt-1 ${subColor}`}>{r.notes || "Practice & conditioning"}</p>
                </div>
              ))}
            </div>

            {/* Player Development Goals */}
            <div className="pt-4 border-t border-white/8">
              <h4 className={`text-sm font-black uppercase mb-4 ${headColor}`}>Measurable Player Development Targets</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {goals.map((g) => {
                  const progressPct = Math.min(100, Math.round((g.current_value / g.target_value) * 100));
                  return (
                    <div key={g.goal_id} className={`p-4 rounded-2xl border ${innerCard} space-y-2`}>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white uppercase tracking-wider">{g.metric_name?.replace(/_/g, " ")}</span>
                        <span className="text-[10px] font-mono font-bold text-[#1DB954]">{progressPct}% of Target</span>
                      </div>
                      <div className="flex items-baseline justify-between">
                        <span className="text-xs text-white/50">Current: {g.current_value}{g.unit}</span>
                        <span className="text-xs font-black text-white">Target: {g.target_value}{g.unit}</span>
                      </div>
                      <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
                        <div className="h-full bg-[#1DB954] rounded-full" style={{ width: `${progressPct}%` }} />
                      </div>
                      {g.coach_feedback && (
                        <p className="text-[10px] text-white/40 italic">Coach: "{g.coach_feedback}"</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 9: ACHIEVEMENTS & SANCTIONED EVENTS */}
      {activeTab === "achievements" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-6 space-y-6">
              <div className={`p-6 sm:p-7 rounded-3xl border ${cardBg}`}>
                <div className="flex items-center gap-2 mb-6 pb-3 border-b border-white/8">
                  <Trophy size={18} className="text-amber-300" />
                  <h3 className={`text-sm font-black uppercase ${headColor}`}>Honors &amp; Accolades</h3>
                </div>

                <div className="space-y-3">
                  {achievements.map((award, i) => (
                    <div key={award.achievement_id || i} className={`p-4 rounded-2xl border ${innerCard} flex items-center justify-between gap-3`}>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono text-amber-300 font-bold px-2 py-0.5 rounded bg-amber-400/10 border border-amber-400/20">
                            {award.award_year}
                          </span>
                          <span className={`text-xs font-bold ${headColor}`}>{award.title}</span>
                        </div>
                        <p className={`text-[11px] mt-1 ${subColor}`}>{award.organization_name}</p>
                      </div>
                      <span className="text-[10px] text-white/40 uppercase font-mono">{award.tier_level}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-6">
              <div className={`p-6 sm:p-7 rounded-3xl border ${cardBg}`}>
                <div className="flex items-center gap-2 mb-6 pb-3 border-b border-white/8">
                  <Calendar size={18} className="text-[#1DB954]" />
                  <h3 className={`text-sm font-black uppercase ${headColor}`}>Upcoming and recorded matches</h3>
                </div>

                <div className="space-y-3">
                  {upcomingEvents.map((ev, i) => (
                    <div key={ev.match_id || i} className={`p-4 rounded-2xl border ${innerCard} flex items-center justify-between gap-3`}>
                      <div>
                        <p className="text-[10px] font-mono text-[#1DB954]">
                          {ev.match_date ? new Date(ev.match_date).toLocaleDateString() : "Upcoming"}
                        </p>
                        <h4 className={`text-xs font-bold mt-0.5 ${headColor}`}>{ev.competition_name}</h4>
                        <p className={`text-[10px] ${subColor}`}>
                          {ev.home_team && ev.away_team ? `${ev.home_team} vs ${ev.away_team}` : "Teams not recorded"}
                        </p>
                      </div>
                      <span className="text-[10px] font-mono text-white/50 bg-white/5 px-2 py-1 rounded-lg border border-white/10">
                        {ev.box_score_verified ? "Box score verified" : "Match record"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 10: AES-256 KYC VAULT */}
      {activeTab === "kyc" && (
        <div className="space-y-6">
          <MetricVerificationPanel theme={theme} />
          <div className={`p-6 sm:p-8 rounded-3xl border ${cardBg}`}>
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/8">
              <div>
                <h3 className={`text-lg font-black uppercase tracking-tight ${headColor}`}>
                  AES-256 Encrypted Identity Vault
                </h3>
                <p className={`text-xs ${subColor}`}>
                  Your government document is encrypted with envelope encryption and never exposed publicly.
                </p>
              </div>
              <Link
                href="/kyc"
                className="px-4 py-2 rounded-xl bg-[#1DB954] text-black text-xs font-black uppercase tracking-wider hover:brightness-110 transition-all flex items-center gap-1.5"
              >
                <UploadCloud size={14} /> Upload New ID
              </Link>
            </div>

            <div className="space-y-3">
              {kycDocs.map((doc) => (
                <div key={doc.kyc_doc_id} className={`p-4 rounded-2xl border ${innerCard} flex items-center justify-between`}>
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-[#1DB954]/15 text-[#1DB954]">
                      <Lock size={16} />
                    </div>
                    <div>
                      <h4 className={`text-xs font-bold uppercase tracking-wider ${headColor}`}>{doc.doc_type?.replace(/_/g, " ")}</h4>
                      <p className={`text-[11px] ${subColor}`}>
                        Uploaded: {new Date(doc.created_at).toLocaleDateString()} • MRZ Checksum: {doc.mrz_checksum_valid ? "VALID" : "PENDING"}
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#1DB954]/15 text-[#1DB954] border border-[#1DB954]/30">
                    {doc.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Official Passport Card Modal */}
      <AthletePassportCard
        profile={profile}
        stats={stats}
        isOpen={showPassportCard}
        onClose={() => setShowPassportCard(false)}
      />
    </div>
  );
}
