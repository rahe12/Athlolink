"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  ClipboardList,
  TrendingUp,
  Calendar,
  CheckCircle2,
  Circle,
  PlusCircle,
  Edit3,
  Eye,
  ArrowRight,
  Award,
  Activity,
  Zap,
  BookOpen,
  MessageSquare,
  ShieldCheck,
  ChevronRight,
  Target,
  Dumbbell,
  Star,
  Clock,
  UserCheck,
  AlertTriangle,
  Send,
  Loader2,
  Crosshair,
  Flame,
  Check,
  X,
  Plus,
} from "lucide-react";

const DRILL_OPTIONS = [
  "Ball Handling & Pressure Release",
  "Shooting Mechanics & Catch-and-Shoot",
  "Defensive Footwork & Closeouts",
  "Pick & Roll Coverage (Drop vs Hedge)",
  "Three-Quarter Sprint & Fastbreak Timing",
  "Transition Offense & Baseline Cuts",
  "Post Footwork & Rim Protection",
];

export default function CoachDashboard({ stats, theme, onRefresh, activeSection, onSectionChange, hideTabs = false }) {
  const dark = theme === "dark";
  const [activeTab, setActiveTabState] = useState("roster"); // 'roster' | 'readiness' | 'goals' | 'scouting' | 'sessions'
  const setActiveTab = (section) => {
    setActiveTabState(section);
    onSectionChange?.(section);
  };
  useEffect(() => {
    if (["roster", "readiness", "goals", "scouting", "sessions"].includes(activeSection)) setActiveTabState(activeSection);
  }, [activeSection]);

  // Sessions state
  const [showNewSession, setShowNewSession] = useState(false);
  const [sessionForm, setSessionForm] = useState({ date: "", drill: DRILL_OPTIONS[0], duration: "60", notes: "" });
  const [savingSession, setSavingSession] = useState(false);
  const [sessionSaved, setSessionSaved] = useState(false);

  // Bulk endorsement state
  const [selectedAthleteIds, setSelectedAthleteIds] = useState([]);
  const [bulkEndorsing, setBulkEndorsing] = useState(false);
  const [endorseSuccess, setEndorseSuccess] = useState("");

  // Daily readiness modal state
  const [readinessModalAthlete, setReadinessModalAthlete] = useState(null);
  const [readinessStatus, setReadinessStatus] = useState("full_practice");
  const [readinessMinutes, setReadinessMinutes] = useState(60);
  const [readinessRpe, setReadinessRpe] = useState(7);
  const [readinessNotes, setReadinessNotes] = useState("");
  const [savingReadiness, setSavingReadiness] = useState(false);

  // Goal creation modal state
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [goalAthleteId, setGoalAthleteId] = useState("");
  const [goalMetric, setGoalMetric] = useState("three_p_pct");
  const [goalCategory, setGoalCategory] = useState("shooting");
  const [goalCurrent, setGoalCurrent] = useState("");
  const [goalTarget, setGoalTarget] = useState("");
  const [goalUnit, setGoalUnit] = useState("%");
  const [goalDeadline, setGoalDeadline] = useState("");
  const [goalFeedback, setGoalFeedback] = useState("");
  const [savingGoal, setSavingGoal] = useState(false);

  const coachData = stats?.coach || {};
  const user = stats?.user || {};

  const roster = coachData.roster || [];
  const recentSessions = coachData.recentSessions || [];
  const opponentPackets = coachData.opponentPackets || [];
  const rosterReadiness = coachData.rosterReadiness || [];
  const rosterGoals = coachData.rosterGoals || [];
  const orgName = coachData.organizationName || "No team linked yet";

  const cardBg = dark ? "bg-[#0F110F] border-white/10" : "bg-white border-black/8 shadow-sm";
  const innerCard = dark ? "bg-white/[0.03] border-white/8" : "bg-black/[0.02] border-black/8";
  const headColor = dark ? "text-white" : "text-[#0A1A0A]";
  const subColor = dark ? "text-white/50" : "text-black/50";
  const inputBg = dark ? "bg-white/5 border-white/10 text-white placeholder-white/30" : "bg-white border-black/10 text-black placeholder-black/30";

  const tabs = [
    { id: "roster", label: "Roster & Endorsements", icon: Users, count: roster.length },
    { id: "readiness", label: "Player Readiness & Load", icon: Activity, count: rosterReadiness.length },
    { id: "goals", label: "Development Goals", icon: Target, count: rosterGoals.length },
    { id: "scouting", label: "Opponent Scouting", icon: Crosshair, count: opponentPackets.length },
    { id: "sessions", label: "Training Sessions", icon: Dumbbell, count: recentSessions.length },
  ];

  // Bulk Endorse Selection Toggle
  const toggleSelectAthlete = (id) => {
    setSelectedAthleteIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulkEndorse = async () => {
    if (selectedAthleteIds.length === 0) return;
    const endorsementQuote = window.prompt("Review the selected athletes’ saved season statistics and enter an endorsement note (at least 5 characters):", "");
    if (!endorsementQuote || endorsementQuote.trim().length < 5) return;
    setBulkEndorsing(true);
    setEndorseSuccess("");
    try {
      const res = await fetch("/api/coach/bulk-endorse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ athleteIds: selectedAthleteIds, endorsementQuote: endorsementQuote.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to endorse athletes");
      setEndorseSuccess(data.message);
      setSelectedAthleteIds([]);
      if (onRefresh) onRefresh();
      setTimeout(() => setEndorseSuccess(""), 4000);
    } catch (e) {
      alert(e.message || "Failed to endorse athletes");
    } finally {
      setBulkEndorsing(false);
    }
  };

  const handleSaveSession = async () => {
    if (!sessionForm.date || !sessionForm.drill) return;
    setSavingSession(true);
    try {
      const res = await fetch("/api/training-sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionDate: sessionForm.date,
          drillFocus: sessionForm.drill,
          durationMinutes: parseInt(sessionForm.duration, 10),
          coachNotes: sessionForm.notes,
        }),
      });
      if (res.ok) {
        setSessionSaved(true);
        if (onRefresh) onRefresh();
        setTimeout(() => {
          setSessionSaved(false);
          setShowNewSession(false);
          setSessionForm({ date: "", drill: DRILL_OPTIONS[0], duration: "60", notes: "" });
        }, 1500);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSavingSession(false);
    }
  };

  const handleSaveReadiness = async (e) => {
    e.preventDefault();
    if (!readinessModalAthlete) return;
    setSavingReadiness(true);
    try {
      const res = await fetch("/api/readiness", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          athleteId: readinessModalAthlete.athlete_id,
          status: readinessStatus,
          minutesPlayed: parseInt(readinessMinutes, 10),
          rpeLoadScore: parseInt(readinessRpe, 10),
          notes: readinessNotes,
        }),
      });
      if (res.ok) {
        setReadinessModalAthlete(null);
        if (onRefresh) onRefresh();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSavingReadiness(false);
    }
  };

  const handleCreateGoal = async (e) => {
    e.preventDefault();
    if (!goalAthleteId) return;
    setSavingGoal(true);
    try {
      const res = await fetch("/api/player-goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          athleteId: goalAthleteId,
          metricName: goalMetric,
          category: goalCategory,
          currentValue: parseFloat(goalCurrent),
          targetValue: parseFloat(goalTarget),
          unit: goalUnit,
          deadline: goalDeadline,
          coachFeedback: goalFeedback,
        }),
      });
      if (res.ok) {
        setShowGoalModal(false);
        if (onRefresh) onRefresh();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSavingGoal(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. HERO COACH BANNER & QUICK STATS */}
      <div className={`p-6 sm:p-8 rounded-3xl border ${cardBg}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-white/8">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-2 rounded-xl bg-amber-400/15 text-amber-300">
                <Dumbbell size={18} />
              </span>
              <h2 className={`text-xl font-black ${headColor}`}>Head Coach Development Center</h2>
            </div>
            <p className={`text-xs ${subColor}`}>
              {orgName} • Manage tactical prep, monitor player workload, and certify season stats.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowNewSession(true)}
              className="px-4 py-2 rounded-xl bg-[#1DB954] text-black text-xs font-black uppercase tracking-wider hover:brightness-110 flex items-center gap-1.5 shadow"
            >
              <PlusCircle size={14} /> Log Practice
            </button>
            <button
              onClick={() => setShowGoalModal(true)}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-black uppercase tracking-wider flex items-center gap-1.5 border border-white/10"
            >
              <Target size={14} className="text-[#1DB954]" /> Set Goal
            </button>
          </div>
        </div>

        {/* Metric Cards Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className={`p-4 rounded-2xl border ${innerCard}`}>
            <span className={`text-[10px] uppercase font-bold tracking-wider ${subColor}`}>Total Roster</span>
            <p className={`text-2xl font-black mt-1 ${headColor}`}>{roster.length}</p>
            <span className="text-[10px] text-[#1DB954]">Active Athletes</span>
          </div>

          <div className={`p-4 rounded-2xl border ${innerCard}`}>
            <span className={`text-[10px] uppercase font-bold tracking-wider ${subColor}`}>Pending L2 Endorsements</span>
            <p className={`text-2xl font-black mt-1 text-amber-300`}>
              {roster.filter((a) => a.current_trust_tier === "L1").length}
            </p>
            <span className="text-[10px] text-amber-300">Awaiting Coach Sign-off</span>
          </div>

          <div className={`p-4 rounded-2xl border ${innerCard}`}>
            <span className={`text-[10px] uppercase font-bold tracking-wider ${subColor}`}>Active Targets Set</span>
            <p className={`text-2xl font-black mt-1 ${headColor}`}>{rosterGoals.length}</p>
            <span className="text-[10px] text-blue-400">Development Milestones</span>
          </div>

          <div className={`p-4 rounded-2xl border ${innerCard}`}>
            <span className={`text-[10px] uppercase font-bold tracking-wider ${subColor}`}>Opponent Packets</span>
            <p className={`text-2xl font-black mt-1 ${headColor}`}>{opponentPackets.length}</p>
            <span className="text-[10px] text-[#1DB954]">Tactical Pre-Game Intel</span>
          </div>
        </div>
      </div>

      {/* 2. SUB-WORKSPACE NAVIGATION TABS */}
      {!hideTabs && <div className="flex items-center gap-1.5 sm:gap-2 border-b border-white/8 pb-2 overflow-x-auto no-scrollbar scroll-smooth w-full">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 whitespace-nowrap shrink-0 transition-all ${
                isActive
                  ? "bg-[#1DB954] text-black shadow-md shadow-[#1DB954]/20"
                  : "border border-white/10 text-white/70 hover:bg-white/5"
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

      {/* Endorsement Success Banner */}
      {endorseSuccess && (
        <div className="p-4 rounded-2xl bg-[#1DB954]/15 border border-[#1DB954]/30 text-[#1DB954] text-xs font-bold flex items-center gap-2">
          <CheckCircle2 size={16} /> {endorseSuccess}
        </div>
      )}

      {/* TAB 1: ROSTER & BULK ENDORSEMENTS */}
      {activeTab === "roster" && (
        <div className="space-y-6">
          <div className={`p-6 sm:p-8 rounded-3xl border ${cardBg}`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-white/8">
              <div>
                <h3 className={`text-lg font-black uppercase tracking-tight ${headColor}`}>
                  Official Team Roster &amp; Stat Certification
                </h3>
                <p className={`text-xs ${subColor}`}>
                  Select multiple athletes to batch certify their season stats and promote them to L2 Endorsed Tier.
                </p>
              </div>

              {selectedAthleteIds.length > 0 && (
                <button
                  onClick={handleBulkEndorse}
                  disabled={bulkEndorsing}
                  className="px-5 py-2.5 rounded-xl bg-[#1DB954] text-black text-xs font-black uppercase tracking-wider hover:brightness-110 flex items-center gap-2 shadow"
                >
                  {bulkEndorsing ? <Loader2 size={14} className="animate-spin" /> : <ShieldCheck size={15} />}
                  Batch Endorse ({selectedAthleteIds.length}) Selected
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-white/50 uppercase font-mono text-[10px]">
                    <th className="pb-3 w-10">Select</th>
                    <th className="pb-3">Athlete</th>
                    <th className="pb-3">Pos</th>
                    <th className="pb-3">Trust Tier</th>
                    <th className="pb-3">PPG</th>
                    <th className="pb-3">RPG</th>
                    <th className="pb-3">APG</th>
                    <th className="pb-3">FG% / 3P%</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {roster.map((ath) => {
                    const isSelected = selectedAthleteIds.includes(ath.athlete_id);
                    return (
                      <tr key={ath.athlete_id} className={`hover:bg-white/[0.02] ${isSelected ? "bg-white/[0.03]" : ""}`}>
                        <td className="py-3.5">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectAthlete(ath.athlete_id)}
                            className="h-4 w-4 rounded accent-[#1DB954] cursor-pointer"
                          />
                        </td>
                        <td className="py-3.5">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/10 text-xs font-bold text-white/70">
                              {ath.avatar_url ? <img src={ath.avatar_url} alt="" className="h-full w-full object-cover" /> : ath.full_name?.[0]?.toUpperCase()}
                            </span>
                            <span><span className="block font-bold text-white">{ath.full_name}</span><span className="text-[10px] text-white/40 font-mono">{ath.email}</span></span>
                          </div>
                        </td>
                        <td className="py-3.5 font-bold text-white/70">{ath.primary_position}</td>
                        <td className="py-3.5">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-[#1DB954]/15 text-[#1DB954] border border-[#1DB954]/30">
                            {ath.current_trust_tier}
                          </span>
                        </td>
                        <td className="py-3.5 font-black text-white">{ath.season_ppg ?? "—"}</td>
                        <td className="py-3.5 text-white/80">{ath.season_rpg ?? "—"}</td>
                        <td className="py-3.5 text-white/80">{ath.season_apg ?? "—"}</td>
                        <td className="py-3.5 font-mono text-[#1DB954]">
                          {ath.season_fg_pct ?? "—"}{ath.season_fg_pct != null ? "%" : ""} / {ath.season_3p_pct ?? "—"}{ath.season_3p_pct != null ? "%" : ""}
                        </td>
                        <td className="py-3.5 text-right space-x-2">
                          <button
                            onClick={() => {
                              setReadinessModalAthlete(ath);
                              setReadinessStatus("full_practice");
                            }}
                            className="px-2.5 py-1 rounded-lg border border-white/10 hover:bg-white/5 text-[10px] font-bold text-white"
                          >
                            Log Readiness
                          </button>
                          <Link
                            href={`/athletes/${ath.public_slug || ath.athlete_id}`}
                            className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-[10px] font-bold text-white inline-block"
                          >
                            Passport
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                  {roster.length === 0 && <tr><td colSpan={9} className="py-10 text-center text-sm text-white/50">No athletes are linked to your team yet. Ask your academy director to add you to the organization roster.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PLAYER READINESS & WORKLOAD */}
      {activeTab === "readiness" && (
        <div className="space-y-6">
          <div className={`p-6 sm:p-8 rounded-3xl border ${cardBg}`}>
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/8">
              <div>
                <h3 className={`text-lg font-black uppercase tracking-tight ${headColor}`}>
                  Daily Readiness &amp; Practice Load Monitoring
                </h3>
                <p className={`text-xs ${subColor}`}>
                  Record daily practice participation, workout intensity (RPE), and detect high workload strain.
                </p>
              </div>
              <span className="text-xs font-mono text-blue-400 bg-blue-400/10 border border-blue-400/30 px-3 py-1 rounded-full">
                Safe Load Threshold: 240 min/week
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {rosterReadiness.map((r) => {
                const isOverload = r.minutes_played > 120;
                return (
                  <div key={r.readiness_id} className={`p-5 rounded-2xl border ${innerCard} space-y-3`}>
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-black text-white">{r.athlete_name}</h4>
                        <span className="text-[10px] text-white/40 font-mono">Log Date: {new Date(r.log_date).toLocaleDateString()}</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        r.status === "full_practice"
                          ? "bg-[#1DB954]/15 text-[#1DB954]"
                          : r.status === "limited_practice"
                          ? "bg-amber-400/15 text-amber-300"
                          : "bg-red-500/15 text-red-400"
                      }`}>
                        {r.status?.replace(/_/g, " ")}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-2 border-t border-white/5">
                      <span className="text-white/60">Minutes: <strong className="text-white font-bold">{r.minutes_played} min</strong></span>
                      <span className="text-white/60">RPE Load: <strong className="text-[#1DB954]">{r.rpe_load_score || 7}/10</strong></span>
                    </div>

                    {r.notes && (
                      <p className="text-[11px] text-white/50 italic bg-white/[0.02] p-2 rounded-lg">
                        "{r.notes}"
                      </p>
                    )}

                    {isOverload && (
                      <div className="text-[10px] text-amber-400 flex items-center gap-1 font-bold">
                        <AlertTriangle size={12} /> High acute workload warning
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DEVELOPMENT GOALS */}
      {activeTab === "goals" && (
        <div className="space-y-6">
          <div className={`p-6 sm:p-8 rounded-3xl border ${cardBg}`}>
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/8">
              <div>
                <h3 className={`text-lg font-black uppercase tracking-tight ${headColor}`}>
                  Player Development Targets &amp; Milestones
                </h3>
                <p className={`text-xs ${subColor}`}>
                  Set clear, measurable metric targets for athletes and monitor actual progress against training data.
                </p>
              </div>
              <button
                onClick={() => setShowGoalModal(true)}
                className="px-4 py-2 rounded-xl bg-[#1DB954] text-black text-xs font-black uppercase tracking-wider hover:brightness-110 flex items-center gap-1.5 shadow"
              >
                <Plus size={14} /> New Target
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {rosterGoals.map((g) => {
                const progress = Math.min(100, Math.round((g.current_value / g.target_value) * 100));
                return (
                  <div key={g.goal_id} className={`p-5 rounded-2xl border ${innerCard} space-y-3`}>
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-[10px] font-black uppercase text-[#1DB954]">{g.athlete_name}</span>
                        <h4 className="text-sm font-black text-white">{g.metric_name?.replace(/_/g, " ")}</h4>
                      </div>
                      <span className="text-xs font-mono font-bold text-[#1DB954] bg-[#1DB954]/10 px-2 py-0.5 rounded-full border border-[#1DB954]/20">
                        {progress}% Completed
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between text-xs">
                      <span className="text-white/50">Current: {g.current_value}{g.unit}</span>
                      <span className="text-white font-bold">Target: {g.target_value}{g.unit}</span>
                      <span className="text-[10px] text-white/40">Due: {g.deadline ? new Date(g.deadline).toLocaleDateString() : "Open"}</span>
                    </div>

                    <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
                      <div className="h-full bg-[#1DB954] rounded-full" style={{ width: `${progress}%` }} />
                    </div>

                    {g.coach_feedback && (
                      <p className="text-[11px] text-white/50 italic bg-white/[0.02] p-2 rounded-lg">
                        Feedback: "{g.coach_feedback}"
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: OPPONENT SCOUTING PACKETS */}
      {activeTab === "scouting" && (
        <div className="space-y-6">
          <div className={`p-6 sm:p-8 rounded-3xl border ${cardBg}`}>
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/8">
              <div>
                <h3 className={`text-lg font-black uppercase tracking-tight ${headColor}`}>
                  Opponent Scouting Packets &amp; Game Prep
                </h3>
                <p className={`text-xs ${subColor}`}>
                  Pre-game tactical breakdowns, opponent tendencies, key scoring threats, and defensive schemes.
                </p>
              </div>
              <span className="text-xs font-mono text-[#1DB954] bg-[#1DB954]/10 border border-[#1DB954]/30 px-3 py-1 rounded-full">
                Tactical Dossiers Active
              </span>
            </div>

            <div className="space-y-6">
              {opponentPackets.map((pkt) => {
                const summary = typeof pkt.tactical_summary_json === "string"
                  ? JSON.parse(pkt.tactical_summary_json)
                  : pkt.tactical_summary_json || {};

                return (
                  <div key={pkt.packet_id} className={`p-6 rounded-3xl border ${innerCard} space-y-4`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/10">
                      <div>
                        <span className="text-[10px] font-black uppercase tracking-widest text-[#1DB954]">
                          {pkt.competition_name || "Official League Matchup"}
                        </span>
                        <h4 className="text-base font-black text-white mt-0.5">
                          {pkt.home_team} vs {pkt.away_team}
                        </h4>
                      </div>
                      <span className="text-xs font-mono text-white/50">
                        Match Date: {pkt.match_date ? new Date(pkt.match_date).toLocaleDateString() : "Upcoming"}
                      </span>
                    </div>

                    {/* Tactical breakdown */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 space-y-2">
                        <span className="text-[10px] uppercase font-bold text-white/40 block">Tactical Tendency</span>
                        <p className="text-xs text-white/80 leading-relaxed">{summary.tacticalSummary}</p>
                      </div>

                      <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 space-y-2">
                        <span className="text-[10px] uppercase font-bold text-white/40 block">Defensive Scheme</span>
                        <p className="text-xs text-white/80 leading-relaxed">{summary.defensiveScheme}</p>
                      </div>
                    </div>

                    {/* Top Threats */}
                    {summary.topThreats && (
                      <div className="space-y-2 pt-2">
                        <span className="text-[10px] uppercase font-bold text-white/40 block">Key Opponent Threats to Neutralize:</span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {summary.topThreats.map((threat, i) => (
                            <div key={i} className="p-3 rounded-xl bg-white/[0.03] border border-white/5">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-white">#{threat.number} {threat.name} ({threat.role})</span>
                                <span className="text-xs font-black text-amber-300">{threat.ppg} PPG</span>
                              </div>
                              <p className="text-[11px] text-white/50 mt-1">{threat.tendency}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {summary.scoutingRecommendation && (
                      <div className="p-3.5 rounded-xl bg-[#1DB954]/10 border border-[#1DB954]/30 text-xs text-[#1DB954] font-semibold flex items-center gap-2">
                        <Flame size={16} /> <strong>Scouting Recommendation:</strong> {summary.scoutingRecommendation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: TRAINING SESSIONS LOG */}
      {activeTab === "sessions" && (
        <div className="space-y-6">
          <div className={`p-6 sm:p-8 rounded-3xl border ${cardBg}`}>
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/8">
              <div>
                <h3 className={`text-lg font-black uppercase tracking-tight ${headColor}`}>
                  Training Curriculum &amp; Practice Sessions
                </h3>
                <p className={`text-xs ${subColor}`}>
                  Certified training sessions recorded directly into the Neon PostgreSQL database.
                </p>
              </div>
              <button
                onClick={() => setShowNewSession(true)}
                className="px-4 py-2 rounded-xl bg-[#1DB954] text-black text-xs font-black uppercase tracking-wider hover:brightness-110 flex items-center gap-1.5 shadow"
              >
                <Plus size={14} /> Log Session
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {recentSessions.map((sess) => (
                <div key={sess.session_id} className={`p-5 rounded-2xl border ${innerCard} space-y-2`}>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-[#1DB954] font-bold">
                      {sess.date ? new Date(sess.date).toLocaleDateString() : "Scheduled"}
                    </span>
                    <span className="text-[10px] font-mono text-white/50">{sess.duration} min</span>
                  </div>
                  <h4 className="text-sm font-bold text-white">{sess.drill}</h4>
                  <p className="text-xs text-white/50">{sess.notes || "High intensity tactical session"}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Log Practice Modal */}
      {showNewSession && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className={`w-full max-w-md p-6 rounded-3xl border ${cardBg} shadow-2xl relative space-y-4`}>
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="text-base font-black text-white">Log Team Practice Session</h3>
              <button onClick={() => setShowNewSession(false)} className="text-white/40 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-bold uppercase text-white/50 block mb-1">Session Date</label>
                <input
                  type="date"
                  value={sessionForm.date}
                  onChange={(e) => setSessionForm({ ...sessionForm, date: e.target.value })}
                  className={`w-full p-2.5 rounded-xl border text-xs outline-none ${inputBg}`}
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-white/50 block mb-1">Drill Focus</label>
                <select
                  value={sessionForm.drill}
                  onChange={(e) => setSessionForm({ ...sessionForm, drill: e.target.value })}
                  className={`w-full p-2.5 rounded-xl border text-xs outline-none ${inputBg}`}
                >
                  {DRILL_OPTIONS.map((d) => (
                    <option key={d} value={d} className="bg-[#0F110F]">{d}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-white/50 block mb-1">Duration (Minutes)</label>
                <input
                  type="number"
                  min="15"
                  max="240"
                  value={sessionForm.duration}
                  onChange={(e) => setSessionForm({ ...sessionForm, duration: e.target.value })}
                  className={`w-full p-2.5 rounded-xl border text-xs outline-none ${inputBg}`}
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-white/50 block mb-1">Coach Notes</label>
                <textarea
                  rows={3}
                  value={sessionForm.notes}
                  onChange={(e) => setSessionForm({ ...sessionForm, notes: e.target.value })}
                  placeholder="Key tactical observations, pace of play, standout performers..."
                  className={`w-full p-2.5 rounded-xl border text-xs outline-none resize-none ${inputBg}`}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button onClick={() => setShowNewSession(false)} className="px-4 py-2 text-xs font-bold text-white/50">
                Cancel
              </button>
              <button
                onClick={handleSaveSession}
                disabled={savingSession}
                className="px-5 py-2.5 rounded-xl bg-[#1DB954] text-black text-xs font-black uppercase tracking-wider hover:brightness-110 flex items-center gap-1.5"
              >
                {savingSession ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                Save Practice Log
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Set Development Goal Modal */}
      {showGoalModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className={`w-full max-w-md p-6 rounded-3xl border ${cardBg} shadow-2xl relative space-y-4`}>
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="text-base font-black text-white">Define Player Development Target</h3>
              <button onClick={() => setShowGoalModal(false)} className="text-white/40 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateGoal} className="space-y-3">
              <div>
                <label className="text-[11px] font-bold uppercase text-white/50 block mb-1">Target Athlete</label>
                <select
                  required
                  value={goalAthleteId}
                  onChange={(e) => setGoalAthleteId(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border text-xs outline-none ${inputBg}`}
                >
                  <option value="">Select an athlete...</option>
                  {roster.map((a) => (
                    <option key={a.athlete_id} value={a.athlete_id} className="bg-[#0F110F]">
                      {a.full_name} ({a.primary_position})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase text-white/50 block mb-1">Metric</label>
                  <select
                    value={goalMetric}
                    onChange={(e) => setGoalMetric(e.target.value)}
                    className={`w-full p-2.5 rounded-xl border text-xs outline-none ${inputBg}`}
                  >
                    <option value="three_p_pct" className="bg-[#0F110F]">3-Point %</option>
                    <option value="vertical_jump_cm" className="bg-[#0F110F]">Vertical Jump (cm)</option>
                    <option value="ft_pct" className="bg-[#0F110F]">Free Throw %</option>
                    <option value="three_quarter_sprint_sec" className="bg-[#0F110F]">3/4 Sprint (sec)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase text-white/50 block mb-1">Category</label>
                  <select
                    value={goalCategory}
                    onChange={(e) => setGoalCategory(e.target.value)}
                    className={`w-full p-2.5 rounded-xl border text-xs outline-none ${inputBg}`}
                  >
                    <option value="shooting" className="bg-[#0F110F]">Shooting</option>
                    <option value="athleticism" className="bg-[#0F110F]">Athleticism</option>
                    <option value="defense" className="bg-[#0F110F]">Defense</option>
                    <option value="tactical" className="bg-[#0F110F]">Tactical</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[11px] font-bold uppercase text-white/50 block mb-1">Current</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={goalCurrent}
                    onChange={(e) => setGoalCurrent(e.target.value)}
                    className={`w-full p-2.5 rounded-xl border text-xs outline-none ${inputBg}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-white/50 block mb-1">Target</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={goalTarget}
                    onChange={(e) => setGoalTarget(e.target.value)}
                    className={`w-full p-2.5 rounded-xl border text-xs outline-none ${inputBg}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-white/50 block mb-1">Unit</label>
                  <input
                    type="text"
                    value={goalUnit}
                    onChange={(e) => setGoalUnit(e.target.value)}
                    className={`w-full p-2.5 rounded-xl border text-xs outline-none ${inputBg}`}
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-white/50 block mb-1">Target Deadline</label>
                <input
                  type="date"
                  value={goalDeadline}
                  onChange={(e) => setGoalDeadline(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border text-xs outline-none ${inputBg}`}
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-white/50 block mb-1">Coaching Feedback / Cue</label>
                <input
                  type="text"
                  placeholder="e.g. Focus on balance on catch-and-shoot"
                  value={goalFeedback}
                  onChange={(e) => setGoalFeedback(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border text-xs outline-none ${inputBg}`}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowGoalModal(false)} className="px-4 py-2 text-xs font-bold text-white/50">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingGoal}
                  className="px-5 py-2.5 rounded-xl bg-[#1DB954] text-black text-xs font-black uppercase tracking-wider hover:brightness-110 flex items-center gap-1.5"
                >
                  {savingGoal ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                  Set Target
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Readiness Modal */}
      {readinessModalAthlete && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className={`w-full max-w-md p-6 rounded-3xl border ${cardBg} shadow-2xl relative space-y-4`}>
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div>
                <h3 className="text-base font-black text-white">Record Daily Readiness</h3>
                <p className="text-[11px] text-white/50">{readinessModalAthlete.full_name}</p>
              </div>
              <button onClick={() => setReadinessModalAthlete(null)} className="text-white/40 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveReadiness} className="space-y-3">
              <div>
                <label className="text-[11px] font-bold uppercase text-white/50 block mb-1">Practice Participation Status</label>
                <select
                  value={readinessStatus}
                  onChange={(e) => setReadinessStatus(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border text-xs outline-none ${inputBg}`}
                >
                  <option value="full_practice" className="bg-[#0F110F]">Full Practice (100% Cleared)</option>
                  <option value="limited_practice" className="bg-[#0F110F]">Limited Practice (Non-Contact)</option>
                  <option value="rest_minor_injury" className="bg-[#0F110F]">Rest / Minor Injury (Physio Treatment)</option>
                  <option value="unavailable" className="bg-[#0F110F]">Unavailable (Sick / Rest Day)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase text-white/50 block mb-1">Minutes Completed</label>
                  <input
                    type="number"
                    min="0"
                    max="240"
                    value={readinessMinutes}
                    onChange={(e) => setReadinessMinutes(e.target.value)}
                    className={`w-full p-2.5 rounded-xl border text-xs outline-none ${inputBg}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-white/50 block mb-1">Exertion (RPE 1-10)</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={readinessRpe}
                    onChange={(e) => setReadinessRpe(e.target.value)}
                    className={`w-full p-2.5 rounded-xl border text-xs outline-none ${inputBg}`}
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-white/50 block mb-1">Notes</label>
                <input
                  type="text"
                  placeholder="e.g. Sharp shooting rhythm; ice on right knee post-drill"
                  value={readinessNotes}
                  onChange={(e) => setReadinessNotes(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border text-xs outline-none ${inputBg}`}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button type="button" onClick={() => setReadinessModalAthlete(null)} className="px-4 py-2 text-xs font-bold text-white/50">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingReadiness}
                  className="px-5 py-2.5 rounded-xl bg-[#1DB954] text-black text-xs font-black uppercase tracking-wider hover:brightness-110 flex items-center gap-1.5"
                >
                  {savingReadiness ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                  Save Readiness
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
