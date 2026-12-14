"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import ProspectComparisonModal from "./ProspectComparisonModal";
import OpportunityManager from "./OpportunityManager";
import {
  Users,
  Search,
  Filter,
  CheckCircle2,
  ExternalLink,
  ArrowRight,
  TrendingUp,
  FileText,
  Building2,
  Eye,
  Calendar,
  Sparkles,
  Award,
  Download,
  Share2,
  SlidersHorizontal,
  ChevronDown,
  Mail,
  ShieldCheck,
  Check,
  Send,
  MessageSquare,
  Bookmark,
  X,
  Plus,
  Scale,
} from "lucide-react";

export default function ScoutDashboard({ stats, theme, onRefresh, activeSection, onSectionChange, hideTabs = false }) {
  const dark = theme === "dark";
  const [selectedPosition, setSelectedPosition] = useState("ALL");
  const [selectedTier, setSelectedTier] = useState("ALL");
  const [activeStageFilter, setActiveStageFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [smartPreset, setSmartPreset] = useState("ALL"); // 'ALL' | 'PASSPORT' | 'L3_PLUS' | 'WINGSPAN_200' | 'CLASS_2027'
  const [activeTab, setActiveTabState] = useState("pipeline"); // 'pipeline' | 'inquiries'
  const [advancedFilters, setAdvancedFilters] = useState({
    country: "", academy: "", minAge: "", maxAge: "", minHeightCm: "", maxHeightCm: "",
    minWeightKg: "", maxWeightKg: "", minWingspanCm: "", maxWingspanCm: "",
    minStandingReachCm: "", minVerticalCm: "", maxSprintSeconds: "", maxLaneAgilitySeconds: "", hasPassport: "",
  });
  const setActiveTab = (section) => {
    setActiveTabState(section);
    onSectionChange?.(section);
  };
  useEffect(() => {
    if (["pipeline", "inquiries", "opportunities"].includes(activeSection)) setActiveTabState(activeSection);
  }, [activeSection]);

  // Comparison state
  const [selectedCompareIds, setSelectedCompareIds] = useState([]);
  const [showCompareModal, setShowCompareModal] = useState(false);

  // Inquiry contact modal
  const [contactModalAthlete, setContactModalAthlete] = useState(null);
  const [contactSubject, setContactSubject] = useState("");
  const [contactMessage, setContactMessage] = useState("");
  const [contactSent, setContactSent] = useState(false);
  const [submittingInquiry, setSubmittingInquiry] = useState(false);

  // Local state for prospect pipeline stages
  const scoutData = stats?.scout || {};
  const organization = scoutData.organization;
  const initialProspects = scoutData.recommendedProspects || [];
  const inquiries = scoutData.inquiries || [];

  const [prospectStages, setProspectStages] = useState(() => {
    const map = {};
    if (Array.isArray(initialProspects)) {
      initialProspects.forEach((p) => {
        if (p.athlete_id && p.pipeline_stage) {
          map[p.athlete_id] = p.pipeline_stage;
        }
      });
    }
    return map;
  });
  const [pipelineNotes, setPipelineNotes] = useState(() => Object.fromEntries(initialProspects.filter((p) => p.athlete_id).map((p) => [p.athlete_id, p.pipeline_notes || ''])));
  const [discoveryProspects, setDiscoveryProspects] = useState(initialProspects);
  const [discoveryTotal, setDiscoveryTotal] = useState(initialProspects.length);
  const [discoveryOffset, setDiscoveryOffset] = useState(0);
  const [discoveryLoading, setDiscoveryLoading] = useState(false);
  const [notesSavingFor, setNotesSavingFor] = useState(null);
  const [notesSavedFor, setNotesSavedFor] = useState(null);

  const cardBg = dark ? "bg-[#0F110F] border-white/10" : "bg-white border-black/8 shadow-sm";
  const innerCard = dark ? "bg-white/[0.03] border-white/8" : "bg-black/[0.02] border-black/8";
  const headColor = dark ? "text-white" : "text-[#0A1A0A]";
  const subColor = dark ? "text-white/50" : "text-black/50";
  const inputBg = dark ? "bg-white/5 border-white/10 text-white placeholder-white/30" : "bg-white border-black/10 text-black placeholder-black/30";

  const loadProspects = useCallback(async (nextOffset = 0) => {
    setDiscoveryLoading(true);
    const params = new URLSearchParams({ limit: "24", offset: String(nextOffset) });
    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    if (selectedPosition !== "ALL") params.set("position", selectedPosition);
    if (selectedTier !== "ALL") params.set("tier", selectedTier);
    for (const [key, value] of Object.entries(advancedFilters)) {
      if (value !== "") params.set(key, value);
    }
    try {
      const response = await fetch(`/api/scout/discover?${params.toString()}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load athlete search results.");
      setDiscoveryProspects(data.athletes || []);
      setDiscoveryTotal(data.total || 0);
      setDiscoveryOffset(data.offset || 0);
      setProspectStages((current) => ({ ...current, ...Object.fromEntries((data.athletes || []).filter((athlete) => athlete.athlete_id).map((athlete) => [athlete.athlete_id, athlete.pipeline_stage || "assigned"])) }));
      setPipelineNotes((current) => ({ ...current, ...Object.fromEntries((data.athletes || []).filter((athlete) => athlete.athlete_id).map((athlete) => [athlete.athlete_id, athlete.pipeline_notes || ""])) }));
    } catch (error) {
      console.error("Scout discovery search failed:", error);
    } finally {
      setDiscoveryLoading(false);
    }
  }, [advancedFilters, searchQuery, selectedPosition, selectedTier]);

  useEffect(() => {
    if (activeTab !== "pipeline") return undefined;
    const timer = setTimeout(() => loadProspects(0), 300);
    return () => clearTimeout(timer);
  }, [activeTab, loadProspects]);

  const getStage = (athleteId, defaultStage = "assigned") => {
    return prospectStages[athleteId] || defaultStage;
  };

  const setStage = async (athleteId, newStage) => {
    const previousStage = prospectStages[athleteId] || "assigned";
    setProspectStages((prev) => ({ ...prev, [athleteId]: newStage }));
    try {
      const response = await fetch("/api/scout/shortlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ athleteId, stage: newStage, notes: pipelineNotes[athleteId] || '' }),
      });
      if (!response.ok) throw new Error("Could not save pipeline update");
      if (onRefresh) onRefresh();
    } catch (e) {
      console.error("Failed to update shortlist stage:", e);
      setProspectStages((prev) => ({ ...prev, [athleteId]: previousStage }));
    }
  };

  const savePipelineNotes = async (athleteId) => {
    setNotesSavingFor(athleteId);
    setNotesSavedFor(null);
    try {
      const response = await fetch('/api/scout/shortlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ athleteId, stage: getStage(athleteId), notes: pipelineNotes[athleteId] || '' }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not save your note.');
      setNotesSavedFor(athleteId);
      setTimeout(() => setNotesSavedFor((current) => current === athleteId ? null : current), 2500);
      onRefresh?.();
    } catch (error) {
      console.error('Could not save scout pipeline note:', error);
    } finally {
      setNotesSavingFor(null);
    }
  };

  const toggleCompare = (athleteId) => {
    setSelectedCompareIds((prev) => {
      if (prev.includes(athleteId)) {
        return prev.filter((id) => id !== athleteId);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), athleteId];
      }
      return [...prev, athleteId];
    });
  };

  const stages = {
    all: scoutData.pipelineStages?.total ?? initialProspects.length,
    assigned: scoutData.pipelineStages?.assigned ?? initialProspects.filter((p) => getStage(p.athlete_id) === "assigned").length,
    shortlisted: scoutData.pipelineStages?.shortlisted ?? initialProspects.filter((p) => getStage(p.athlete_id) === "shortlisted").length,
    film_reviewed: scoutData.pipelineStages?.filmReviewed ?? initialProspects.filter((p) => getStage(p.athlete_id) === "film_reviewed").length,
    coach_contacted: scoutData.pipelineStages?.coachContacted ?? initialProspects.filter((p) => getStage(p.athlete_id) === "coach_contacted").length,
    trial_invited: scoutData.pipelineStages?.trialInvited ?? initialProspects.filter((p) => getStage(p.athlete_id) === "trial_invited").length,
  };

  const pipelineStagesList = [
    { id: "all", label: "All Active", count: stages.all, color: "border-white/15 text-white" },
    { id: "assigned", label: "Discovery Pool", count: stages.assigned, color: "border-white/20 text-white/70" },
    { id: "shortlisted", label: "Shortlisted", count: stages.shortlisted, color: "border-[#1DB954]/40 text-[#1DB954]" },
    { id: "film_reviewed", label: "Film Reviewed", count: stages.film_reviewed, color: "border-blue-400/40 text-blue-400" },
    { id: "coach_contacted", label: "Contacted", count: stages.coach_contacted, color: "border-amber-300/40 text-amber-300" },
    { id: "trial_invited", label: "Trial Invited", count: stages.trial_invited, color: "border-purple-400/40 text-purple-400" },
  ];

  // Filtering with Smart Presets
  const filteredProspects = discoveryProspects.filter((p) => {
    if (selectedPosition !== "ALL" && p.primary_position !== selectedPosition) return false;
    if (selectedTier !== "ALL" && p.current_trust_tier !== selectedTier) return false;
    if (activeStageFilter !== "all" && getStage(p.athlete_id) !== activeStageFilter) return false;

    // Smart Presets
    if (smartPreset === "PASSPORT" && !p.has_valid_passport) return false;
    if (smartPreset === "L3_PLUS" && !["L3", "L4"].includes(p.current_trust_tier)) return false;
    if (smartPreset === "WINGSPAN_200" && (!p.wingspan_cm || parseFloat(p.wingspan_cm) < 200)) return false;
    if (smartPreset === "CLASS_2027" && p.graduation_year !== 2027 && !p.headline?.includes("2027")) return false;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        p.full_name?.toLowerCase().includes(q) ||
        p.primary_position?.toLowerCase().includes(q) ||
        p.nationality_code?.toLowerCase().includes(q) ||
        p.organization_name?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleSendContact = async (e) => {
    e.preventDefault();
    if (!contactModalAthlete) return;
    setSubmittingInquiry(true);

    try {
      const res = await fetch("/api/scout/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          athleteId: contactModalAthlete.athlete_id,
          subject: contactSubject,
          message: contactMessage,
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to dispatch inquiry");
      }

      setContactSent(true);
      setStage(contactModalAthlete.athlete_id, "coach_contacted");

      setTimeout(() => {
        setContactSent(false);
        setContactModalAthlete(null);
        setContactSubject("");
        setContactMessage("");
        if (onRefresh) onRefresh();
      }, 1500);
    } catch (err) {
      console.error(err);
      alert("Failed to dispatch inquiry. Please retry.");
    } finally {
      setSubmittingInquiry(false);
    }
  };

  const selectedForComparison = discoveryProspects.filter((p) => selectedCompareIds.includes(p.athlete_id));

  return (
    <div className="space-y-6">
      {/* 1. SCOUT WORKSPACE TABS & KPI HEADER */}
      <div className={`p-6 sm:p-8 rounded-3xl border ${cardBg}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-white/8">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-blue-500/15 text-blue-400">
                {organization?.logo_url ? <img src={organization.logo_url} alt={`${organization.name} logo`} className="h-full w-full object-cover" /> : <Users size={18} />}
              </span>
              <h2 className={`text-xl font-black ${headColor}`}>{organization?.name || 'Scout Recruitment Hub'}</h2>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">Scout workspace</span>
            </div>
            <p className={`text-xs ${subColor}`}>
              Manage prospect evaluation pipelines, compare talent side-by-side, and dispatch official club trials.
            </p>
          </div>

          {!hideTabs && <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab("pipeline")}
              className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                activeTab === "pipeline" ? "bg-[#1DB954] text-black shadow" : "border border-white/10 text-white/70 hover:bg-white/5"
              }`}
            >
              Pipeline ({initialProspects.length})
            </button>
            <button
              onClick={() => setActiveTab("inquiries")}
              className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1.5 ${
                activeTab === "inquiries" ? "bg-[#1DB954] text-black shadow" : "border border-white/10 text-white/70 hover:bg-white/5"
              }`}
            >
              <MessageSquare size={13} />
              Inquiries ({inquiries.length})
            </button>
          </div>}
        </div>

        {/* 2. PIPELINE FUNNEL STAGES */}
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
          {pipelineStagesList.map((st) => (
            <button
              key={st.id}
              onClick={() => setActiveStageFilter(st.id)}
              className={`p-3.5 rounded-2xl border text-left transition-all ${
                activeStageFilter === st.id
                  ? "border-[#1DB954] bg-[#1DB954]/10 shadow"
                  : innerCard
              }`}
            >
              <span className={`text-[10px] font-bold uppercase tracking-wider block ${subColor}`}>
                {st.label}
              </span>
              <p className={`text-xl font-black mt-1 ${headColor}`}>{st.count}</p>
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: PROSPECT EVALUATION PIPELINE */}
      {activeTab === "pipeline" && (
        <div className="space-y-6">
          {/* Smart Preset Filter Buttons & Search */}
          <div className={`p-5 rounded-2xl border ${cardBg} space-y-4`}>
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              {/* Search Bar */}
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3.5 top-3 text-white/30" size={15} />
                <input
                  type="text"
                  placeholder="Search by name, position, country, academy..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`w-full pl-10 pr-4 py-2 rounded-xl text-xs outline-none border focus:border-[#1DB954] ${inputBg}`}
                />
              </div>

              {/* Position and Tier Filters */}
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedPosition}
                  onChange={(e) => setSelectedPosition(e.target.value)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold border outline-none ${inputBg}`}
                >
                  <option value="ALL">All Positions</option>
                  <option value="PG">PG - Point Guard</option>
                  <option value="SG">SG - Shooting Guard</option>
                  <option value="SF">SF - Small Forward</option>
                  <option value="PF">PF - Power Forward</option>
                  <option value="C">C - Center</option>
                </select>

                <select
                  value={selectedTier}
                  onChange={(e) => setSelectedTier(e.target.value)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold border outline-none ${inputBg}`}
                >
                  <option value="ALL">All Trust Tiers</option>
                  <option value="L4">L4 - CV Combine Certified</option>
                  <option value="L3">L3 - Biometric Facial Match</option>
                  <option value="L2">L2 - Coach Endorsed</option>
                  <option value="L1">L1 - ID Verified</option>
                </select>
              </div>
            </div>

            <details className="rounded-lg border border-white/[0.08] bg-white/[0.02] p-3 sm:p-4">
              <summary className="flex cursor-pointer list-none items-center gap-2 text-xs font-semibold text-white/75"><SlidersHorizontal size={15} className="text-[#13C978]" /> Advanced filters <span className="text-[10px] font-normal text-white/35">(available profile and verified combine data)</span></summary>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                <label className="text-[10px] font-semibold text-white/45">Country code<input maxLength={2} value={advancedFilters.country} onChange={(event) => setAdvancedFilters((current) => ({ ...current, country: event.target.value.toUpperCase() }))} placeholder="RW" className={`mt-1 w-full rounded-md border px-2.5 py-2 text-xs uppercase outline-none focus:border-[#13C978] ${inputBg}`} /></label>
                <label className="text-[10px] font-semibold text-white/45">Academy / club<input value={advancedFilters.academy} onChange={(event) => setAdvancedFilters((current) => ({ ...current, academy: event.target.value }))} placeholder="Organization name" className={`mt-1 w-full rounded-md border px-2.5 py-2 text-xs outline-none focus:border-[#13C978] ${inputBg}`} /></label>
                {[
                  ["minAge", "Age from", 10, 80], ["maxAge", "Age to", 10, 80],
                  ["minHeightCm", "Min height (cm)", 100, 250], ["maxHeightCm", "Max height (cm)", 100, 250],
                  ["minWeightKg", "Min weight (kg)", 20, 250], ["maxWeightKg", "Max weight (kg)", 20, 250],
                  ["minWingspanCm", "Min wingspan (cm)", 100, 300], ["maxWingspanCm", "Max wingspan (cm)", 100, 300],
                  ["minStandingReachCm", "Min standing reach (cm)", 100, 400], ["minVerticalCm", "Min vertical jump", 0, 200],
                  ["maxSprintSeconds", "Max sprint (seconds)", 0, 60], ["maxLaneAgilitySeconds", "Max lane agility (seconds)", 0, 120],
                ].map(([key, label, min, max]) => <label key={key} className="text-[10px] font-semibold text-white/45">{label}<input type="number" min={min} max={max} step={key.includes("Age") ? 1 : "any"} value={advancedFilters[key]} onChange={(event) => setAdvancedFilters((current) => ({ ...current, [key]: event.target.value }))} className={`mt-1 w-full rounded-md border px-2.5 py-2 text-xs outline-none focus:border-[#13C978] ${inputBg}`} /></label>)}
                <label className="text-[10px] font-semibold text-white/45">Passport<select value={advancedFilters.hasPassport} onChange={(event) => setAdvancedFilters((current) => ({ ...current, hasPassport: event.target.value }))} className={`mt-1 w-full rounded-md border px-2.5 py-2 text-xs outline-none focus:border-[#13C978] ${inputBg}`}><option value="">Any</option><option value="true">Valid passport</option><option value="false">No valid passport</option></select></label>
              </div>
              <p className="mt-3 text-[10px] text-white/35">Age filters use verified date of birth on the server; the exact date is never returned in search results.</p>
              <button type="button" onClick={() => setAdvancedFilters({ country: "", academy: "", minAge: "", maxAge: "", minHeightCm: "", maxHeightCm: "", minWeightKg: "", maxWeightKg: "", minWingspanCm: "", maxWingspanCm: "", minStandingReachCm: "", minVerticalCm: "", maxSprintSeconds: "", maxLaneAgilitySeconds: "", hasPassport: "" })} className="mt-3 text-[10px] font-semibold text-[#13C978] hover:underline">Clear advanced filters</button>
            </details>

            {/* Smart Presets Bar */}
            <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-white/40 mr-1">Smart Presets:</span>
              {[
                { id: "ALL", label: "Show All" },
                { id: "PASSPORT", label: "Valid Passport Ready" },
                { id: "L3_PLUS", label: "L3+ Biometric Verified" },
                { id: "WINGSPAN_200", label: "Wingspan > 200cm" },
                { id: "CLASS_2027", label: "Class of 2027" },
              ].map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => setSmartPreset(preset.id)}
                  className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider transition-all ${
                    smartPreset === preset.id
                      ? "bg-[#1DB954] text-black shadow"
                      : "bg-white/5 hover:bg-white/10 text-white/60 border border-white/10"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Sticky Floating Compare Bar if athletes selected */}
          {selectedCompareIds.length > 0 && (
            <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-[#0F110F] border-2 border-[#1DB954] rounded-2xl px-5 py-3 shadow-2xl flex items-center gap-4 text-white animate-in slide-in-from-bottom duration-200">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-[#1DB954] text-black font-black text-xs">
                  {selectedCompareIds.length}/3
                </span>
                <span className="text-xs font-bold">Prospects selected for comparison</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowCompareModal(true)}
                  className="px-4 py-2 rounded-xl bg-[#1DB954] text-black text-xs font-black uppercase tracking-wider hover:brightness-110 flex items-center gap-1.5 shadow"
                >
                  <Scale size={14} /> Compare Head-to-Head
                </button>
                <button
                  onClick={() => setSelectedCompareIds([])}
                  className="p-1.5 rounded-lg text-white/50 hover:text-white"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
          )}

          {/* Prospect Cards Grid */}
          {discoveryLoading && <p role="status" className="text-xs text-white/45">Updating athlete search…</p>}
          {!discoveryLoading && filteredProspects.length === 0 ? (
            <div className={`p-12 text-center rounded-3xl border ${cardBg}`}>
              <Users size={32} className="mx-auto text-white/20 mb-3" />
              <h4 className={`text-sm font-bold ${headColor}`}>No Prospects Found</h4>
              <p className={`text-xs mt-1 ${subColor}`}>Try adjusting your filters, presets, or search term.</p>
            </div>
          ) : filteredProspects.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredProspects.map((prospect) => {
                const currentStage = getStage(prospect.athlete_id);
                const isSelected = selectedCompareIds.includes(prospect.athlete_id);
                const ape = prospect.wingspan_cm && prospect.height_cm ? (parseFloat(prospect.wingspan_cm) - parseFloat(prospect.height_cm)).toFixed(1) : null;

                return (
                  <div
                    key={prospect.athlete_id}
                    className={`p-5 rounded-3xl border transition-all flex flex-col justify-between ${
                      isSelected ? "border-[#1DB954] bg-[#1DB954]/[0.04]" : innerCard
                    }`}
                  >
                    <div>
                      {/* Top Bar with Compare Checkbox and Tier */}
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleCompare(prospect.athlete_id)}
                            className="h-4 w-4 rounded accent-[#1DB954] cursor-pointer"
                          />
                          <span className="text-[10px] font-mono text-white/50">Compare</span>
                        </label>

                        <div className="flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-[#1DB954]/20 text-[#1DB954] border border-[#1DB954]/30">
                            {prospect.current_trust_tier}
                          </span>
                          <span className="text-[10px] font-mono text-white/40">{prospect.primary_position}</span>
                        </div>
                      </div>

                      {/* Identity */}
                      <div className="mb-1.5 flex items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white/10 text-sm font-bold text-white/70">
                          {prospect.avatar_url ? <img src={prospect.avatar_url} alt="" className="h-full w-full object-cover" /> : prospect.full_name?.[0]?.toUpperCase()}
                        </span>
                        <h4 className={`text-base font-black ${headColor}`}>{prospect.full_name}</h4>
                      </div>
                      <p className={`text-[11px] text-white/60 font-medium`}>
                        {[prospect.organization_name, prospect.nationality_code].filter(Boolean).join(" • ") || "Organization not listed"}
                      </p>
                      <p className={`text-xs mt-1.5 line-clamp-2 ${subColor}`}>
                        {prospect.headline || "No profile headline yet."}
                      </p>

                      {/* Core Metrics Strip */}
                      <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-white/5 text-center">
                        <div className="p-1.5 rounded-xl bg-white/[0.02]">
                          <span className="text-[9px] uppercase font-bold text-white/40 block">Height</span>
                          <span className="text-xs font-black text-white">{prospect.height_cm ? `${prospect.height_cm} cm` : "—"}</span>
                        </div>
                        <div className="p-1.5 rounded-xl bg-white/[0.02]">
                          <span className="text-[9px] uppercase font-bold text-white/40 block">Wingspan</span>
                          <span className="text-xs font-black text-white">{prospect.wingspan_cm ? `${prospect.wingspan_cm} cm` : "—"}</span>
                        </div>
                        <div className="p-1.5 rounded-xl bg-white/[0.02]">
                          <span className="text-[9px] uppercase font-bold text-white/40 block">Vertical</span>
                          <span className="text-xs font-black text-white">{prospect.vertical_jump_value ? `${prospect.vertical_jump_value} ${prospect.vertical_jump_unit || ""}` : "—"}</span>
                        </div>
                      </div>
                      <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                        <div className="rounded-xl bg-white/[0.02] p-1.5"><span className="block text-[9px] font-bold uppercase text-white/40">Sprint</span><span className="text-xs font-black text-white">{prospect.sprint_time_value ? `${prospect.sprint_time_value} ${prospect.sprint_time_unit || ""}` : "—"}</span></div>
                        <div className="rounded-xl bg-white/[0.02] p-1.5"><span className="block text-[9px] font-bold uppercase text-white/40">Standing reach</span><span className="text-xs font-black text-white">{prospect.standing_reach_cm ? `${prospect.standing_reach_cm} cm` : "—"}</span></div>
                        <div className="rounded-xl bg-white/[0.02] p-1.5"><span className="block text-[9px] font-bold uppercase text-white/40">Profile</span><span className="text-xs font-black text-[#13C978]">{prospect.profile_completion ?? "—"}{prospect.profile_completion !== undefined ? "%" : ""}</span></div>
                      </div>
                    </div>

                    {/* Stage Selector & Actions */}
                    <div className="mt-5 pt-3 border-t border-white/10 space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[10px] uppercase font-bold text-white/40">Pipeline Stage:</span>
                        <select
                          value={currentStage}
                          onChange={(e) => setStage(prospect.athlete_id, e.target.value)}
                          className="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-white/5 border border-white/10 text-white outline-none focus:border-[#1DB954]"
                        >
                          <option value="assigned" className="bg-[#0F110F]">Discovery Pool</option>
                          <option value="shortlisted" className="bg-[#0F110F]">Shortlisted</option>
                          <option value="film_reviewed" className="bg-[#0F110F]">Film Reviewed</option>
                          <option value="coach_contacted" className="bg-[#0F110F]">Contacted</option>
                          <option value="trial_invited" className="bg-[#0F110F]">Trial Invited</option>
                        </select>
                      </div>

                      <label className="block text-[10px] font-bold uppercase tracking-wider text-white/45">
                        Private recruitment notes
                        <textarea rows={2} maxLength={2000} value={pipelineNotes[prospect.athlete_id] || ''} onChange={(event) => setPipelineNotes((current) => ({ ...current, [prospect.athlete_id]: event.target.value }))} placeholder="Add evaluation notes for your team…" className="mt-1.5 w-full resize-y rounded-xl border border-white/10 bg-white/5 p-2.5 text-xs font-normal normal-case tracking-normal text-white placeholder:text-white/30 focus:border-[#1DB954] focus:outline-none" />
                      </label>
                      <div className="flex justify-end">
                        <button type="button" onClick={() => savePipelineNotes(prospect.athlete_id)} disabled={notesSavingFor === prospect.athlete_id} className="text-[11px] font-bold text-[#1DB954] hover:underline disabled:opacity-50">{notesSavingFor === prospect.athlete_id ? 'Saving…' : notesSavedFor === prospect.athlete_id ? 'Saved' : 'Save note'}</button>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <button
                          onClick={() => setContactModalAthlete(prospect)}
                          className="text-xs text-[#1DB954] font-bold hover:underline flex items-center gap-1.5"
                        >
                          <Mail size={13} /> Dispatch Inquiry
                        </button>
                        <Link
                          href={`/athletes/${prospect.public_slug || prospect.athlete_id}`}
                          className="px-3 py-1.5 rounded-xl border border-white/10 hover:bg-white/5 text-xs font-bold text-white flex items-center gap-1 transition-all"
                        >
                          Dossier <ArrowRight size={11} />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {filteredProspects.length > 0 && <div className="flex flex-col gap-3 border-t border-white/[0.08] pt-4 sm:flex-row sm:items-center sm:justify-between"><p className="text-xs text-white/45">Showing {discoveryOffset + 1}–{Math.min(discoveryOffset + discoveryProspects.length, discoveryTotal)} of {discoveryTotal} athletes</p><div className="flex gap-2"><button type="button" onClick={() => loadProspects(Math.max(0, discoveryOffset - 24))} disabled={discoveryOffset === 0 || discoveryLoading} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-white/70 hover:bg-white/5 disabled:opacity-35">Previous</button><button type="button" onClick={() => loadProspects(discoveryOffset + 24)} disabled={discoveryOffset + 24 >= discoveryTotal || discoveryLoading} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-white/70 hover:bg-white/5 disabled:opacity-35">Next</button></div></div>}
        </div>
      )}

      {/* TAB 2: INQUIRIES & DISPATCH OFFERS */}
      {activeTab === "inquiries" && (
        <div className="space-y-6">
          <div className={`p-6 sm:p-8 rounded-3xl border ${cardBg}`}>
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/8">
              <div>
                <h3 className={`text-lg font-black uppercase tracking-tight ${headColor}`}>
                  Official Recruitment Inquiry Log
                </h3>
                <p className={`text-xs ${subColor}`}>
                  Track sent trial invitations, scholarship scopes, and communication receipts.
                </p>
              </div>
              <span className="text-xs font-mono text-purple-400 bg-purple-400/10 border border-purple-400/30 px-3 py-1 rounded-full">
                {inquiries.length} Inquiries Logged
              </span>
            </div>

            <div className="divide-y divide-white/5">
              {inquiries.map((inq) => (
                <div key={inq.inquiry_id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-white">{inq.athlete_name}</span>
                      <span className="text-[10px] font-mono text-white/40">({inq.primary_position})</span>
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-[#1DB954]/15 text-[#1DB954]">
                        {inq.status}
                      </span>
                    </div>
                    <h5 className="text-xs font-bold text-white/90">{inq.subject}</h5>
                    <p className={`text-[11px] ${subColor}`}>{inq.message}</p>
                  </div>
                  <span className="text-[10px] font-mono text-white/40 shrink-0">
                    {new Date(inq.created_at).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === "opportunities" && (
        <OpportunityManager
          role="scout"
          orgId={organization?.org_id}
          userId={stats?.user?.userId}
          country={stats?.user?.countryCode}
        />
      )}

      {/* Head-to-Head Comparison Modal */}
      <ProspectComparisonModal
        prospects={selectedForComparison}
        isOpen={showCompareModal}
        onClose={() => setShowCompareModal(false)}
        theme={theme}
      />

      {/* Contact / Trial Inquiry Modal */}
      {contactModalAthlete && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className={`w-full max-w-lg p-6 sm:p-7 rounded-3xl border ${cardBg} shadow-2xl relative`}>
            <button
              onClick={() => setContactModalAthlete(null)}
              className="absolute right-5 top-5 text-white/40 hover:text-white"
            >
              <X size={18} />
            </button>

            <div className="mb-4">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#1DB954]">
                Official Scout Communication
              </span>
              <h3 className={`text-lg font-black mt-1 ${headColor}`}>
                Contact {contactModalAthlete.full_name}'s Program
              </h3>
              <p className={`text-xs ${subColor}`}>
                Inquire about trial availability, academic eligibility, and upcoming showcase appearances.
              </p>
            </div>

            <form onSubmit={handleSendContact} className="space-y-4">
              <div>
                <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${subColor}`}>
                  Subject / Trial Scope
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Official Trial Invitation / NCAA D1 Evaluation"
                  value={contactSubject}
                  onChange={(e) => setContactSubject(e.target.value)}
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#1DB954] ${inputBg}`}
                />
              </div>

              <div>
                <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${subColor}`}>
                  Message to Head Coach &amp; Academy Director
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="Introduce your organization, trial date windows, and specific requests regarding this athlete..."
                  value={contactMessage}
                  onChange={(e) => setContactMessage(e.target.value)}
                  className={`w-full rounded-xl border p-3.5 text-xs focus:outline-none focus:border-[#1DB954] resize-none ${inputBg}`}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setContactModalAthlete(null)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-white/50 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingInquiry}
                  className="px-5 py-2.5 rounded-xl bg-[#1DB954] text-black text-xs font-black uppercase tracking-wider hover:brightness-110 flex items-center gap-2"
                >
                  {contactSent ? (
                    <>
                      <Check size={14} /> Message Dispatched
                    </>
                  ) : (
                    <>
                      <Send size={14} /> Dispatch Inquiry
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
