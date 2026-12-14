"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, Check, ChevronDown, CirclePlus, Loader2, MapPin, Pencil, ShieldCheck, Users, X } from "lucide-react";

const TYPES = [
  ["club_tryout", "Club tryout"],
  ["college_scholarship", "College scholarship"],
  ["showcase_combine", "Showcase / combine"],
  ["pro_contract", "Professional opportunity"],
];
const REVIEW_STAGES = ["assigned", "shortlisted", "film_reviewed", "coach_contacted", "trial_invited", "placed", "declined"];
const pretty = (value) => String(value || "").replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

function initialForm(country) {
  const deadline = new Date();
  deadline.setDate(deadline.getDate() + 14);
  return {
    title: "", type: "club_tryout", description: "", country: (country || "RW").slice(0, 2).toUpperCase(), city: "",
    minTrustTier: "L0", requiredPositions: [], birthYearMin: "", birthYearMax: "", minHeightCm: "",
    requiresPassport: false, applicationDeadline: deadline.toISOString().slice(0, 10),
  };
}

export default function OpportunityManager({ role, orgId, userId, country = "RW" }) {
  const [opportunities, setOpportunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(() => initialForm(country));
  const [notice, setNotice] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [applications, setApplications] = useState({});
  const [applicationLoading, setApplicationLoading] = useState(null);
  const [reviewSaving, setReviewSaving] = useState(null);
  const canCreate = ["scout", "academy_admin", "platform_admin"].includes(role);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/opportunities", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load opportunities.");
      setOpportunities(data.opportunities || []);
    } catch (error) {
      setNotice({ type: "error", text: error.message || "Could not load opportunities." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const updateForm = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const togglePosition = (position) => setForm((current) => ({
    ...current,
    requiredPositions: current.requiredPositions.includes(position)
      ? current.requiredPositions.filter((item) => item !== position)
      : [...current.requiredPositions, position],
  }));

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setNotice(null);
    const payload = {
      ...form,
      ...(editingId ? { opportunityId: editingId } : { orgId: orgId || null }),
      birthYearMin: form.birthYearMin ? Number(form.birthYearMin) : null,
      birthYearMax: form.birthYearMax ? Number(form.birthYearMax) : null,
      minHeightCm: form.minHeightCm ? Number(form.minHeightCm) : null,
    };
    try {
      const response = await fetch("/api/opportunities", {
        method: editingId ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not publish this opportunity.");
      setNotice({ type: "success", text: editingId ? "Opportunity updated." : "Opportunity published." });
      setForm(initialForm(country));
      setFormOpen(false);
      setEditingId(null);
      await load();
    } catch (error) {
      setNotice({ type: "error", text: error.message || "Could not publish this opportunity." });
    } finally {
      setSaving(false);
    }
  };

  const editOpportunity = (item) => {
    setForm({
      title: item.title || "", type: item.opp_type, description: item.description || "",
      country: item.location_country || country, city: item.location_city || "",
      minTrustTier: item.min_trust_tier || "L0", requiredPositions: item.required_positions || [],
      birthYearMin: item.birth_year_min ?? "", birthYearMax: item.birth_year_max ?? "",
      minHeightCm: item.min_height_cm ?? "", requiresPassport: Boolean(item.requires_valid_passport),
      applicationDeadline: String(item.application_deadline).slice(0, 10),
    });
    setEditingId(item.opportunity_id);
    setFormOpen(true);
    setNotice(null);
  };

  const toggleApplications = async (opportunity) => {
    if (expandedId === opportunity.opportunity_id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(opportunity.opportunity_id);
    if (applications[opportunity.opportunity_id]) return;
    setApplicationLoading(opportunity.opportunity_id);
    try {
      const response = await fetch(`/api/opportunities/apply?opportunityId=${encodeURIComponent(opportunity.opportunity_id)}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load applications.");
      setApplications((current) => ({ ...current, [opportunity.opportunity_id]: data.applications || [] }));
    } catch (error) {
      setNotice({ type: "error", text: error.message || "Could not load applications." });
      setExpandedId(null);
    } finally {
      setApplicationLoading(null);
    }
  };

  const saveReview = async (application, field, value) => {
    const reviewKey = `${application.submission_id}:${field}`;
    setReviewSaving(reviewKey);
    try {
      const body = field === "stage"
        ? { submissionId: application.submission_id, stage: value }
        : { submissionId: application.submission_id, notes: value };
      const response = await fetch("/api/opportunities/apply", {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save the review.");
      setApplications((current) => ({
        ...current,
        [application.opportunity_id]: current[application.opportunity_id].map((item) => item.submission_id === application.submission_id
          ? { ...item, stage: data.application.stage, scout_notes: data.application.scout_notes }
          : item),
      }));
      setNotice({ type: "success", text: "Application review saved." });
    } catch (error) {
      setNotice({ type: "error", text: error.message || "Could not save the review." });
    } finally {
      setReviewSaving(null);
    }
  };

  const toggleActive = async (opportunity) => {
    try {
      const response = await fetch("/api/opportunities", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ opportunityId: opportunity.opportunity_id, isActive: !opportunity.is_active }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update opportunity status.");
      setOpportunities((current) => current.map((item) => item.opportunity_id === opportunity.opportunity_id ? { ...item, is_active: data.opportunity.is_active } : item));
      setNotice({ type: "success", text: opportunity.is_active ? "Opportunity closed." : "Opportunity reopened." });
    } catch (error) {
      setNotice({ type: "error", text: error.message || "Could not update opportunity status." });
    }
  };

  const visibleOpportunities = opportunities.filter((item) => item.is_active || item.can_manage);

  return (
    <section className="space-y-5" aria-labelledby="opportunities-title">
      <div className="flex flex-col gap-3 border-b border-white/[0.08] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#13C978]">Recruitment</p><h2 id="opportunities-title" className="mt-1 text-xl font-bold">Opportunities</h2><p className="mt-1 text-sm text-white/50">Browse active openings and manage opportunities you own.</p></div>
        {canCreate && <button type="button" onClick={() => { if (formOpen) { setFormOpen(false); setEditingId(null); setForm(initialForm(country)); } else { setEditingId(null); setForm(initialForm(country)); setFormOpen(true); } setNotice(null); }} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#13C978] px-4 py-2.5 text-sm font-semibold text-[#07111F] hover:bg-[#32d88f]"><CirclePlus size={16} /> Post opportunity</button>}
      </div>

      {notice && <div role={notice.type === "error" ? "alert" : "status"} className={`rounded-lg border px-4 py-3 text-sm ${notice.type === "error" ? "border-red-400/25 bg-red-500/10 text-red-200" : "border-[#13C978]/25 bg-[#13C978]/10 text-[#9decc5]"}`}>{notice.text}</div>}

      {formOpen && <form onSubmit={submit} className="space-y-4 rounded-xl border border-white/10 bg-[#0B1928] p-4 sm:p-6">
        <div className="flex items-start justify-between gap-3"><div><h3 className="font-semibold">{editingId ? "Edit opportunity" : "Create opportunity"}</h3><p className="mt-1 text-xs text-white/45">Required eligibility fields map to AthloLink’s current opportunity schema.</p></div><button type="button" onClick={() => { setFormOpen(false); setEditingId(null); }} aria-label="Close form" className="rounded-md p-1.5 text-white/50 hover:bg-white/5"><X size={17} /></button></div>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-xs font-medium text-white/70">Title<input required minLength={4} maxLength={200} value={form.title} onChange={(event) => updateForm("title", event.target.value)} className="mt-1.5 w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm text-white outline-none focus:border-[#13C978]" /></label>
          <label className="text-xs font-medium text-white/70">Opportunity type<select value={form.type} onChange={(event) => updateForm("type", event.target.value)} className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0D1A29] px-3 py-2.5 text-sm text-white outline-none focus:border-[#13C978]">{TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label className="text-xs font-medium text-white/70 md:col-span-2">Description<textarea required minLength={20} maxLength={12000} rows={4} value={form.description} onChange={(event) => updateForm("description", event.target.value)} className="mt-1.5 w-full resize-y rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm text-white outline-none focus:border-[#13C978]" /></label>
          <label className="text-xs font-medium text-white/70">Country code<input required minLength={2} maxLength={2} value={form.country} onChange={(event) => updateForm("country", event.target.value.toUpperCase())} className="mt-1.5 w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm uppercase text-white outline-none focus:border-[#13C978]" /></label>
          <label className="text-xs font-medium text-white/70">City<input maxLength={100} value={form.city} onChange={(event) => updateForm("city", event.target.value)} className="mt-1.5 w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm text-white outline-none focus:border-[#13C978]" /></label>
          <label className="text-xs font-medium text-white/70">Minimum trust tier<select value={form.minTrustTier} onChange={(event) => updateForm("minTrustTier", event.target.value)} className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0D1A29] px-3 py-2.5 text-sm text-white outline-none focus:border-[#13C978]">{["L0", "L1", "L2", "L3", "L4"].map((tier) => <option key={tier}>{tier}</option>)}</select></label>
          <label className="text-xs font-medium text-white/70">Application deadline<input required type="date" min={new Date().toISOString().slice(0, 10)} value={form.applicationDeadline} onChange={(event) => updateForm("applicationDeadline", event.target.value)} className="mt-1.5 w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm text-white outline-none focus:border-[#13C978]" /></label>
          <fieldset className="md:col-span-2"><legend className="text-xs font-medium text-white/70">Eligible positions <span className="font-normal text-white/40">(leave empty for all)</span></legend><div className="mt-2 flex flex-wrap gap-2">{["PG", "SG", "SF", "PF", "C"].map((position) => <button key={position} type="button" aria-pressed={form.requiredPositions.includes(position)} onClick={() => togglePosition(position)} className={`rounded-md border px-3 py-1.5 text-xs font-semibold ${form.requiredPositions.includes(position) ? "border-[#13C978]/40 bg-[#13C978]/10 text-[#13C978]" : "border-white/10 text-white/60 hover:bg-white/5"}`}>{position}</button>)}</div></fieldset>
          <label className="text-xs font-medium text-white/70">Minimum height (cm)<input type="number" min="100" max="250" step="0.1" value={form.minHeightCm} onChange={(event) => updateForm("minHeightCm", event.target.value)} className="mt-1.5 w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm text-white outline-none focus:border-[#13C978]" /></label>
          <label className="flex items-center gap-2 self-end pb-2 text-xs text-white/70"><input type="checkbox" checked={form.requiresPassport} onChange={(event) => updateForm("requiresPassport", event.target.checked)} className="accent-[#13C978]" />Valid passport required</label>
          <label className="text-xs font-medium text-white/70">Min. birth year<input type="number" min="1900" max="2100" value={form.birthYearMin} onChange={(event) => updateForm("birthYearMin", event.target.value)} className="mt-1.5 w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm text-white outline-none focus:border-[#13C978]" /></label>
          <label className="text-xs font-medium text-white/70">Max. birth year<input type="number" min="1900" max="2100" value={form.birthYearMax} onChange={(event) => updateForm("birthYearMax", event.target.value)} className="mt-1.5 w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm text-white outline-none focus:border-[#13C978]" /></label>
        </div>
        <div className="flex justify-end gap-2 border-t border-white/[0.08] pt-4"><button type="button" onClick={() => { setFormOpen(false); setEditingId(null); }} className="rounded-lg border border-white/10 px-4 py-2 text-sm text-white/65 hover:bg-white/5">Cancel</button><button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-[#13C978] px-4 py-2 text-sm font-semibold text-[#07111F] disabled:opacity-60">{saving ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}{editingId ? "Save changes" : "Publish opportunity"}</button></div>
      </form>}

      {loading ? <div className="flex items-center gap-2 py-12 text-sm text-white/50"><Loader2 size={17} className="animate-spin text-[#13C978]" />Loading opportunities…</div>
        : visibleOpportunities.length === 0 ? <div className="rounded-xl border border-dashed border-white/15 px-6 py-12 text-center"><GraduationCapIcon /><h3 className="mt-3 text-sm font-semibold">No opportunities yet</h3><p className="mt-1 text-xs text-white/45">Active opportunities will appear here when organizations publish them.</p></div>
        : <div className="space-y-3">{visibleOpportunities.map((item) => (
          <article key={item.opportunity_id} className="overflow-hidden rounded-xl border border-white/[0.09] bg-[#0B1928]">
            <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:justify-between sm:p-5">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-white">{item.title}</h3><span className="rounded-md border border-[#13C978]/20 bg-[#13C978]/[0.08] px-2 py-0.5 text-[10px] font-semibold text-[#74dba9]">{pretty(item.opp_type)}</span>{!item.is_active && <span className="rounded-md border border-white/10 px-2 py-0.5 text-[10px] text-white/50">Closed</span>}</div>
                <p className="mt-2 line-clamp-2 text-sm leading-6 text-white/55">{item.description}</p>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-white/45"><span className="inline-flex items-center gap-1.5"><MapPin size={13} />{[item.location_city, item.location_country, item.organization_name].filter(Boolean).join(" · ")}</span><span className="inline-flex items-center gap-1.5"><CalendarDays size={13} />Deadline {new Date(`${String(item.application_deadline).slice(0, 10)}T00:00:00`).toLocaleDateString()}</span><span className="inline-flex items-center gap-1.5"><ShieldCheck size={13} />Tier {item.min_trust_tier}</span></div>
                <div className="mt-3 flex flex-wrap gap-1.5">{(item.required_positions || []).map((position) => <span key={position} className="rounded border border-white/10 px-2 py-0.5 text-[10px] text-white/55">{position}</span>)}{item.requires_valid_passport && <span className="rounded border border-white/10 px-2 py-0.5 text-[10px] text-white/55">Passport required</span>}</div>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
                {item.can_manage ? <><button type="button" onClick={() => editOpportunity(item)} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-white/75 hover:bg-white/5"><Pencil size={13} />Edit</button><button type="button" onClick={() => toggleApplications(item)} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-white/75 hover:bg-white/5"><Users size={14} />{item.application_count} applications<ChevronDown size={13} /></button><button type="button" onClick={() => toggleActive(item)} className="rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-white/60 hover:bg-white/5">{item.is_active ? "Close listing" : "Reopen"}</button></>
                  : <span className="rounded-md border border-white/10 px-3 py-2 text-[11px] text-white/45">Open opportunity</span>}
              </div>
            </div>
            {expandedId === item.opportunity_id && <div className="border-t border-white/[0.08] bg-black/10 p-4 sm:p-5">
              <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-white/55">Applications</h4>
              {applicationLoading === item.opportunity_id ? <p className="text-xs text-white/45">Loading applications…</p>
                : applications[item.opportunity_id]?.length ? <div className="space-y-3">{applications[item.opportunity_id].map((application) => (
                  <div key={application.submission_id} className="grid gap-3 rounded-lg border border-white/[0.08] bg-white/[0.025] p-3 md:grid-cols-[1fr_auto] md:items-start">
                    <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><Link href={`/athletes/${application.public_slug || application.athlete_id}`} className="text-sm font-semibold text-white hover:text-[#13C978]">{application.full_name}</Link><span className="text-[10px] text-white/40">{[application.nationality_code, application.primary_position, application.height_cm ? `${application.height_cm} cm` : null, application.current_trust_tier].filter(Boolean).join(" · ")}</span><span className="text-[10px] text-[#13C978]">{application.eligibility_match_score}% match</span></div><label className="mt-2 block text-[10px] font-medium uppercase tracking-wider text-white/40">Private review note<textarea defaultValue={application.scout_notes || ""} maxLength={4000} rows={2} onBlur={(event) => { const value = event.target.value; if (value !== (application.scout_notes || "")) saveReview(application, "notes", value); }} className="mt-1 w-full resize-y rounded-md border border-white/10 bg-[#07111F] px-2.5 py-2 text-xs normal-case tracking-normal text-white outline-none focus:border-[#13C978]" /></label></div>
                    <label className="text-[10px] font-semibold uppercase tracking-wider text-white/40">Status<select value={application.stage} disabled={reviewSaving === `${application.submission_id}:stage`} onChange={(event) => saveReview(application, "stage", event.target.value)} className="mt-1 block rounded-md border border-white/10 bg-[#07111F] px-2.5 py-2 text-xs font-medium text-white outline-none focus:border-[#13C978]">{REVIEW_STAGES.map((stage) => <option key={stage} value={stage}>{pretty(stage)}</option>)}</select></label>
                  </div>
                ))}</div> : <p className="rounded-lg border border-dashed border-white/10 py-6 text-center text-xs text-white/40">No applications have been submitted.</p>}
            </div>}
          </article>
        ))}</div>}
    </section>
  );
}

function GraduationCapIcon() {
  return <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg bg-[#13C978]/10 text-[#13C978]"><GraduationCap size={19} /></div>;
}
