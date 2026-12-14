"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Building2,
  Users,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  ExternalLink,
  PlusCircle,
  FileBadge,
  Award,
  Sparkles,
  Check,
  UploadCloud,
  ChevronRight,
  UserCheck,
  Calendar,
  Activity,
  Trophy,
  Search,
  Filter,
  Eye,
  Lock,
  Download,
  Printer,
  Mail,
  CreditCard,
  AlertCircle,
  FileText,
  DollarSign,
} from "lucide-react";
import OpportunityManager from "./OpportunityManager";
import AthleteDirectory from "./AthleteDirectory";
import OrganizationDirectory from "./OrganizationDirectory";

export default function AcademyDashboard({ stats, theme, onRefresh, activeSection, onSectionChange, hideTabs = false }) {
  const dark = theme === "dark";
  const [activeTab, setActiveTabState] = useState("roster"); // 'roster' | 'inbox' | 'trust' | 'billing' | 'coaches' | 'events'
  const setActiveTab = (section) => {
    setActiveTabState(section);
    onSectionChange?.(section);
  };
  useEffect(() => {
    if (["roster", "inbox", "trust", "billing", "coaches", "events", "opportunities", "discover_athletes", "discover_scouts"].includes(activeSection)) setActiveTabState(activeSection);
  }, [activeSection]);
  const [endorsedPlayers, setEndorsedPlayers] = useState({});
  const [searchTerm, setSearchTerm] = useState("");
  const [showAddAthlete, setShowAddAthlete] = useState(false);
  const [athleteEmail, setAthleteEmail] = useState("");
  const [memberType, setMemberType] = useState('athlete');
  const [coachOrgRole, setCoachOrgRole] = useState('head_coach');
  const [addingAthlete, setAddingAthlete] = useState(false);
  const [addAthleteMessage, setAddAthleteMessage] = useState("");
  const [removingMemberId, setRemovingMemberId] = useState(null);

  const academyData = stats?.academy || {};
  const org = academyData.organization || { name: "Your academy", city: "", country_code: "", trust_score: 0, is_accredited: false };

  const roster = academyData.roster || [];
  const coaches = academyData.coaches || [];
  const events = academyData.events || [];
  const inquiries = academyData.inquiries || [];
  const billingTxs = academyData.billingTransactions || [];
  const trustAudit = academyData.trustScoreAudit || { currentTrustScore: 0, targetScore: 100, kycCompletionRate: 0, verifiedCoachesRatio: "Not available", actions: [] };

  const cardBg = dark ? "bg-[#0F110F] border-white/10" : "bg-white border-black/8 shadow-sm";
  const innerCard = dark ? "bg-white/[0.03] border-white/8" : "bg-black/[0.02] border-black/8";
  const headColor = dark ? "text-white" : "text-[#0A1A0A]";
  const subColor = dark ? "text-white/50" : "text-black/50";
  const inputBg = dark ? "bg-white/5 border-white/10 text-white placeholder-white/30" : "bg-white border-black/10 text-black placeholder-black/30";

  const handleEndorse = async (athleteId) => {
    const notes = window.prompt("Review the saved season statistics and enter a short endorsement note:", "");
    if (!notes || notes.trim().length < 5) return;
    try {
      const response = await fetch("/api/coach/endorse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ athleteId, notes: notes.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not endorse these statistics.");
      setEndorsedPlayers((prev) => ({ ...prev, [athleteId]: true }));
      if (onRefresh) onRefresh();
    } catch (e) {
      window.alert(e.message || "Could not endorse these statistics.");
    }
  };

  const handleAddAthlete = async (event) => {
    event.preventDefault();
    setAddingAthlete(true);
    setAddAthleteMessage("");
    try {
      const response = await fetch('/api/academy/roster', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: athleteEmail, memberType, coachRole: coachOrgRole }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not link team member.');
      setAddAthleteMessage(`${data.athlete?.fullName || data.member?.fullName} was linked to your organization.`);
      setAthleteEmail("");
      onRefresh?.();
    } catch (error) {
      setAddAthleteMessage(error.message || 'Could not link team member. Please try again.');
    } finally {
      setAddingAthlete(false);
    }
  };

  const handleRemoveAthlete = async (athlete) => {
    if (!athlete?.user_id || !window.confirm(`Remove ${athlete.full_name} from this academy roster? Their AthloLink account will remain active.`)) return;
    setRemovingMemberId(athlete.user_id);
    try {
      const response = await fetch('/api/academy/roster', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: athlete.user_id }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not remove this athlete.');
      onRefresh?.();
    } catch (error) {
      window.alert(error.message || 'Could not remove this athlete.');
    } finally {
      setRemovingMemberId(null);
    }
  };

  // CSV Export suitable for FIBA / FERWABA tournament registration
  const handleExportCSV = () => {
    const headers = ["Full Name", "Position", "Trust Tier", "Height (cm)", "Wingspan (cm)", "Valid Passport", "DOB", "Academy"];
    const rows = roster.map((a) => [
      `"${a.full_name}"`,
      a.primary_position || "",
      a.current_trust_tier || "L0",
      a.height_cm || "",
      a.wingspan_cm || "",
      a.has_valid_passport ? "YES" : "NO",
      a.verified_dob || "",
      `"${org.name}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `FERWABA_Tournament_Roster_${org.name.replace(/\s+/g, "_")}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredRoster = roster.filter((ath) => {
    if (!searchTerm) return true;
    const q = searchTerm.toLowerCase();
    return (
      ath.full_name?.toLowerCase().includes(q) ||
      ath.email?.toLowerCase().includes(q) ||
      ath.primary_position?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* 1. HERO ACADEMY BRANDING & TRUST SCORE */}
      <div className={`p-6 sm:p-8 rounded-3xl border ${cardBg}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-white/8">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="h-10 w-10 overflow-hidden rounded-xl bg-purple-500/15 text-purple-400 flex items-center justify-center">
                {org.logo_url ? <img src={org.logo_url} alt={`${org.name} logo`} className="h-full w-full object-cover" /> : <Building2 size={18} />}
              </span>
              <h2 className={`text-xl font-black ${headColor}`}>{org.name}</h2>
              {org.is_accredited && <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-400 border border-purple-500/30">Accredited</span>}
            </div>
            <p className={`text-xs ${subColor}`}>
              {[org.city, org.country_code].filter(Boolean).join(", ") || "Academy workspace"} • Manage your roster and profile
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button type="button" onClick={() => { setShowAddAthlete(true); setAddAthleteMessage(""); }} className="px-4 py-2 rounded-xl border border-white/10 text-white text-xs font-bold hover:bg-white/5">
              + Link team member
            </button>
            <button
              onClick={handleExportCSV}
              className="px-4 py-2 rounded-xl bg-[#1DB954] text-black text-xs font-black uppercase tracking-wider hover:brightness-110 flex items-center gap-1.5 shadow"
            >
              <Download size={14} /> Export roster CSV
            </button>
            <button
              onClick={() => window.print()}
              className="px-3.5 py-2 rounded-xl border border-white/10 hover:bg-white/5 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Printer size={14} /> Print
            </button>
          </div>
        </div>

        {/* Key Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className={`p-4 rounded-2xl border ${innerCard}`}>
            <span className={`text-[10px] uppercase font-bold tracking-wider ${subColor}`}>Institutional Trust</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-[#1DB954]">{trustAudit.currentTrustScore}%</span>
              <span className="text-[10px] text-white/50">Score</span>
            </div>
          </div>

          <div className={`p-4 rounded-2xl border ${innerCard}`}>
            <span className={`text-[10px] uppercase font-bold tracking-wider ${subColor}`}>Athletes in roster</span>
            <p className={`text-2xl font-black mt-1 ${headColor}`}>{roster.length}</p>
            <span className="text-[10px] text-white/45">Linked to this organization</span>
          </div>

          <div className={`p-4 rounded-2xl border ${innerCard}`}>
            <span className={`text-[10px] uppercase font-bold tracking-wider ${subColor}`}>Scout Inquiries</span>
            <p className={`text-2xl font-black mt-1 text-purple-400`}>{inquiries.length}</p>
            <span className="text-[10px] text-purple-400">Incoming Requests</span>
          </div>

          <div className={`p-4 rounded-2xl border ${innerCard}`}>
            <span className={`text-[10px] uppercase font-bold tracking-wider ${subColor}`}>Payment records</span>
            <p className={`text-xl font-black mt-1 ${headColor}`}>{billingTxs.length}</p>
            <span className="text-[10px] text-white/45">Recent transactions</span>
          </div>
        </div>
      </div>

      {/* 2. SUB-WORKSPACE NAVIGATION TABS */}
      {!hideTabs && <div className="flex items-center gap-1.5 sm:gap-2 border-b border-white/8 pb-2 overflow-x-auto no-scrollbar scroll-smooth w-full">
        {[
          { id: "roster", label: "Talent Roster", icon: Users, count: roster.length },
          { id: "inbox", label: "Scout Inquiries", icon: Mail, count: inquiries.length },
          { id: "trust", label: "Trust Score Audit", icon: ShieldCheck },
          { id: "billing", label: "Subscription & MoMo", icon: CreditCard, count: billingTxs.length },
          { id: "coaches", label: "Certified Staff", icon: UserCheck, count: coaches.length },
          { id: "events", label: "Tournaments", icon: Trophy, count: events.length },
        ].map((tab) => {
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

      {/* TAB 1: ROSTER & EXPORT */}
      {activeTab === "roster" && (
        <div className="space-y-6">
          <div className={`p-6 sm:p-8 rounded-3xl border ${cardBg}`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-white/8">
              <div>
                <h3 className={`text-lg font-black uppercase tracking-tight ${headColor}`}>
                  Official Enrolled Athletes
                </h3>
                <p className={`text-xs ${subColor}`}>
                  Manage roster athlete passports, endorsement statuses, and verified measurements.
                </p>
              </div>

              <div className="relative max-w-xs w-full">
                <Search className="absolute left-3 top-2.5 text-white/30" size={14} />
                <input
                  type="text"
                  placeholder="Filter by athlete name or position..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className={`w-full pl-9 pr-3 py-1.5 rounded-xl text-xs outline-none border focus:border-[#1DB954] ${inputBg}`}
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-white/50 uppercase font-mono text-[10px]">
                    <th className="pb-3">Athlete</th>
                    <th className="pb-3">Pos</th>
                    <th className="pb-3">Trust Tier</th>
                    <th className="pb-3">Height / Wingspan</th>
                    <th className="pb-3">Passport</th>
                    <th className="pb-3">PPG</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredRoster.map((ath) => {
                    const hasStatsToEndorse = Number(ath.season_stats_count) > 0;
                    const isEndorsed = endorsedPlayers[ath.athlete_id] || ath.current_trust_tier === "L2";
                    return (
                      <tr key={ath.athlete_id} className="hover:bg-white/[0.02]">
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
                        <td className="py-3.5 text-white/80">
                          {ath.height_cm ? `${ath.height_cm} cm` : "Height not set"}{ath.wingspan_cm ? ` / ${ath.wingspan_cm} cm wingspan` : ""}
                        </td>
                        <td className="py-3.5">
                          {ath.has_valid_passport ? (
                            <span className="text-[#1DB954] font-bold flex items-center gap-1 text-[11px]">
                              <CheckCircle2 size={12} /> Valid
                            </span>
                          ) : (
                            <span className="text-white/40 text-[11px]">National ID</span>
                          )}
                        </td>
                        <td className="py-3.5 font-black text-white">{ath.season_ppg ?? "—"}</td>
                        <td className="py-3.5 text-right space-x-2">
                          {hasStatsToEndorse && !isEndorsed ? (
                            <button
                              onClick={() => handleEndorse(ath.athlete_id)}
                              className="px-3 py-1 rounded-lg bg-[#1DB954] text-black text-[10px] font-black uppercase hover:brightness-110"
                            >
                              Endorse L2
                            </button>
                          ) : isEndorsed ? (
                            <span className="text-[10px] font-mono text-[#1DB954]">Endorsed</span>
                          ) : (
                            <span className="text-[10px] text-white/40">Add stats first</span>
                          )}
                          <Link
                            href={`/athletes/${ath.public_slug || ath.athlete_id}`}
                            className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-[10px] font-bold text-white inline-block"
                          >
                            Passport
                          </Link>
                          <button type="button" onClick={() => handleRemoveAthlete(ath)} disabled={removingMemberId === ath.user_id} className="ml-2 px-2.5 py-1 rounded-lg border border-red-400/20 text-red-400 hover:bg-red-400/10 text-[10px] font-bold disabled:opacity-50">
                            {removingMemberId === ath.user_id ? 'Removing…' : 'Remove'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredRoster.length === 0 && <tr><td colSpan={7} className="py-10 text-center text-sm text-white/50">No athletes match this search. Add athletes to your organization roster to get started.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SCOUT INQUIRIES INBOX */}
      {activeTab === "inbox" && (
        <div className="space-y-6">
          <div className={`p-6 sm:p-8 rounded-3xl border ${cardBg}`}>
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/8">
              <div>
                <h3 className={`text-lg font-black uppercase tracking-tight ${headColor}`}>
                  Official Scout Inquiry Inbox
                </h3>
                <p className={`text-xs ${subColor}`}>
                  Direct recruitment inquiries dispatched by international scouts targeting your academy athletes.
                </p>
              </div>
              <span className="text-xs font-mono text-purple-400 bg-purple-400/10 border border-purple-400/30 px-3 py-1 rounded-full">
                {inquiries.length} Inquiries Received
              </span>
            </div>

            <div className="divide-y divide-white/5">
              {inquiries.map((inq) => (
                <div key={inq.inquiry_id} className="py-5 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-black text-sm text-white">{inq.scout_name}</span>
                      <span className="text-xs text-white/40">({inq.scout_email})</span>
                      <span className="text-xs text-white/40">• Target:</span>
                      <strong className="text-xs text-[#1DB954]">{inq.athlete_name}</strong>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-purple-500/20 text-purple-400 border border-purple-500/30">
                        {inq.status}
                      </span>
                      <span className="text-[10px] font-mono text-white/40">
                        {new Date(inq.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <h5 className="text-xs font-bold text-white/90">{inq.subject}</h5>
                  <p className={`text-xs leading-relaxed ${subColor}`}>{inq.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: TRUST SCORE OPTIMIZATION */}
      {activeTab === "trust" && (
        <div className="space-y-6">
          <div className={`p-6 sm:p-8 rounded-3xl border ${cardBg}`}>
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/8">
              <div>
                <h3 className={`text-lg font-black uppercase tracking-tight ${headColor}`}>
                  Academy Trust Score
                </h3>
                <p className={`text-xs ${subColor}`}>
                  Accreditation, coach credentials, and match verification will appear here when those records are connected.
                </p>
              </div>
              <span className="text-sm font-black text-[#1DB954] bg-[#1DB954]/10 border border-[#1DB954]/30 px-3 py-1 rounded-full">
                Current: {trustAudit.currentTrustScore} / 100
              </span>
            </div>

            <div className="space-y-4">
              {trustAudit.actions.map((act, i) => (
                <div
                  key={i}
                  className={`p-4 rounded-2xl border flex items-center justify-between gap-4 ${
                    act.completed ? "border-[#1DB954]/30 bg-[#1DB954]/5" : innerCard
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="mt-0.5">
                      {act.completed ? (
                        <CheckCircle2 size={18} className="text-[#1DB954]" />
                      ) : (
                        <AlertCircle size={18} className="text-amber-400" />
                      )}
                    </div>
                    <div>
                      <h4 className={`text-xs font-bold ${headColor}`}>{act.task}</h4>
                      <span className="text-[10px] text-white/40 font-mono">
                        {act.completed ? "Criteria Verified" : "Action Required"}
                      </span>
                    </div>
                  </div>

                  <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-white/5 border border-white/10 text-[#1DB954]">
                    {act.impact}
                  </span>
                </div>
              ))}
              {trustAudit.actions.length === 0 && <p className={`rounded-xl border p-4 text-sm ${innerCard} ${subColor}`}>No trust audit actions are available yet.</p>}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: BILLING & MOMO TRANSACTIONS */}
      {activeTab === "billing" && (
        <div className="space-y-6">
          <div className={`p-6 sm:p-8 rounded-3xl border ${cardBg}`}>
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/8">
              <div>
                <h3 className={`text-lg font-black uppercase tracking-tight ${headColor}`}>
                  Payment transactions
                </h3>
                <p className={`text-xs ${subColor}`}>
                  Recorded payments for this account. Payment provider integrations determine which methods are available.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {billingTxs.map((tx) => (
                <div key={tx.tx_id} className={`p-4 rounded-2xl border ${innerCard} flex items-center justify-between`}>
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-[#1DB954]/15 text-[#1DB954]">
                      <CreditCard size={18} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white capitalize">{tx.provider?.replace(/_/g, " ")}</span>
                        <span className="text-[10px] font-mono text-white/40">Ref: {tx.provider_tx_ref}</span>
                      </div>
                      <p className="text-[11px] text-white/50">{new Date(tx.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-sm font-black text-white">
                      {parseFloat(tx.amount).toLocaleString()} {tx.currency}
                    </span>
                    <span className="text-[10px] font-mono text-[#1DB954] block uppercase">
                      {tx.status}
                    </span>
                  </div>
                </div>
              ))}
              {billingTxs.length === 0 && <p className={`rounded-xl border p-4 text-sm ${innerCard} ${subColor}`}>No payment transactions are recorded for this account.</p>}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: CERTIFIED COACHES */}
      {activeTab === "coaches" && (
        <div className="space-y-6">
          <div className={`p-6 sm:p-8 rounded-3xl border ${cardBg}`}>
            <h3 className={`text-lg font-black uppercase tracking-tight mb-6 pb-4 border-b border-white/8 ${headColor}`}>
              Certified Academy Coaching Staff
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {coaches.map((c) => (
                <div key={c.user_id || c.id} className={`p-5 rounded-2xl border ${innerCard} space-y-2`}>
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-white">{c.name}</h4>
                    <span className="text-[10px] font-mono text-[#1DB954] bg-[#1DB954]/15 px-2 py-0.5 rounded">
                      {c.role || "Head Coach"}
                    </span>
                  </div>
                  <p className="text-xs text-white/60">{c.certification || "No certification recorded"}</p>
                  <p className="text-[10px] text-white/40 font-mono">{c.email}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: SANCTIONED EVENTS */}
      {activeTab === "events" && (
        <div className="space-y-6">
          <div className={`p-6 sm:p-8 rounded-3xl border ${cardBg}`}>
            <h3 className={`text-lg font-black uppercase tracking-tight mb-6 pb-4 border-b border-white/8 ${headColor}`}>
              Competition records
            </h3>
            <div className="space-y-3">
              {events.map((ev) => (
                <div key={ev.id} className={`p-4 rounded-2xl border ${innerCard} flex items-center justify-between`}>
                  <div>
                    <span className="text-[10px] font-mono text-[#1DB954] font-bold">{ev.date}</span>
                    <h4 className="text-xs font-bold text-white mt-0.5">{ev.title}</h4>
                    <p className="text-[11px] text-white/50">{ev.location}</p>
                  </div>
                  <span className="text-[10px] font-mono text-white/60 bg-white/5 px-2.5 py-1 rounded-lg border border-white/10">
                    {ev.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === "opportunities" && (
        <OpportunityManager
          role="academy_admin"
          orgId={org?.org_id}
          userId={stats?.user?.userId}
          country={stats?.user?.countryCode || org?.country_code}
        />
      )}

      {activeTab === "discover_athletes" && <AthleteDirectory theme={theme} />}
      {activeTab === "discover_scouts" && <OrganizationDirectory kind="scouts" theme={theme} />}

      {showAddAthlete && <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowAddAthlete(false); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="add-athlete-title" className={`w-full max-w-md rounded-3xl border p-6 shadow-2xl ${dark ? 'border-white/10 bg-[#101410] text-white' : 'border-black/10 bg-white text-black'}`}>
            <h3 id="add-athlete-title" className="text-lg font-bold">Link a team member</h3>
          <p className={`mt-1 text-sm ${subColor}`}>Link an existing AthloLink athlete or coach account to your organization.</p>
          <form onSubmit={handleAddAthlete} className="mt-5 space-y-4">
            <label className="block text-xs font-semibold">Member type<select value={memberType} onChange={(event) => setMemberType(event.target.value)} className={`mt-1.5 w-full rounded-xl border px-3.5 py-3 text-sm outline-none focus:border-[#1DB954] ${inputBg}`}><option value="athlete">Athlete</option><option value="coach">Coach</option></select></label>
            {memberType === 'coach' && <label className="block text-xs font-semibold">Team role<select value={coachOrgRole} onChange={(event) => setCoachOrgRole(event.target.value)} className={`mt-1.5 w-full rounded-xl border px-3.5 py-3 text-sm outline-none focus:border-[#1DB954] ${inputBg}`}><option value="head_coach">Head coach</option><option value="assistant_coach">Assistant coach</option></select></label>}
            <label className="block text-xs font-semibold">Account email<input autoFocus type="email" required value={athleteEmail} onChange={(event) => setAthleteEmail(event.target.value)} className={`mt-1.5 w-full rounded-xl border px-3.5 py-3 text-sm outline-none focus:border-[#1DB954] ${inputBg}`} placeholder={memberType === 'athlete' ? 'athlete@example.com' : 'coach@example.com'} /></label>
            {addAthleteMessage && <p role="status" className={`rounded-xl border p-3 text-sm ${addAthleteMessage.includes('was linked') ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-500' : 'border-red-400/25 bg-red-400/10 text-red-400'}`}>{addAthleteMessage}</p>}
            <div className="flex justify-end gap-3 border-t border-current/10 pt-4">
              <button type="button" onClick={() => setShowAddAthlete(false)} className="rounded-xl border border-current/15 px-4 py-2.5 text-sm">Close</button>
              <button type="submit" disabled={addingAthlete} className="rounded-xl bg-[#1DB954] px-5 py-2.5 text-sm font-bold text-black disabled:opacity-60">{addingAthlete ? 'Linking…' : `Link ${memberType}`}</button>
            </div>
          </form>
        </section>
      </div>}
    </div>
  );
}
