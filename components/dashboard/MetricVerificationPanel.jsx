"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Loader2, UploadCloud, CheckCircle2, XCircle } from "lucide-react";

const METRICS = [
  ["height_cm", "Height", "cm"], ["weight_kg", "Weight", "kg"],
  ["wingspan_cm", "Wingspan", "cm"], ["standing_reach_cm", "Standing reach", "cm"],
];

export default function MetricVerificationPanel({ theme, reviewer = false }) {
  const dark = theme === "dark";
  const [requests, setRequests] = useState([]);
  const [metricKey, setMetricKey] = useState(METRICS[0][0]);
  const [value, setValue] = useState("");
  const [file, setFile] = useState(null);
  const [notes, setNotes] = useState({});
  const [evidenceUrls, setEvidenceUrls] = useState({});
  const [evidenceOpened, setEvidenceOpened] = useState({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const text = dark ? "text-white" : "text-[#0A1A0A]";
  const muted = dark ? "text-white/55" : "text-black/55";
  const card = dark ? "bg-white/[0.03] border-white/10" : "bg-black/[0.02] border-black/10";
  const input = dark ? "bg-white/5 border-white/10 text-white" : "bg-white border-black/10 text-black";

  const load = async () => {
    const response = await fetch("/api/metric-verifications");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load verification requests.");
    setRequests(data.requests || []);
  };
  useEffect(() => { load().catch((e) => setError(e.message)); }, []);

  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      if (!file || file.size > 10 * 1024 * 1024) throw new Error("Choose a JPG, PNG, or PDF under 10 MB.");
      const signedResponse = await fetch("/api/metric-verifications/upload-url", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentType: file.type, fileName: file.name }),
      });
      const signed = await signedResponse.json();
      if (!signedResponse.ok) throw new Error(signed.error || "Could not prepare evidence upload.");
      const upload = await fetch(signed.uploadUrl, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
      if (!upload.ok) throw new Error("Evidence upload failed. Please try again.");
      const response = await fetch("/api/metric-verifications", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ metricKey, value, evidenceKey: signed.storageKey }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not submit the request.");
      setValue(""); setFile(null); setMessage("Evidence submitted for coach or academy review."); await load();
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  const openEvidence = async (requestId) => {
    try {
      const response = await fetch(`/api/metric-verifications/${requestId}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not open evidence.");
      setEvidenceUrls((current) => ({ ...current, [requestId]: data.url }));
    } catch (e) { setError(e.message); }
  };

  const decide = async (requestId, status) => {
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/metric-verifications/${requestId}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, reviewerNotes: notes[requestId] || "" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not review request.");
      setMessage("Review decision saved."); await load();
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  return <section className={`rounded-3xl border p-5 sm:p-7 ${card}`}>
    <div className="mb-5">
      <h3 className={`text-base font-black ${text}`}>{reviewer ? "Measurement evidence review" : "Request measurement verification"}</h3>
      <p className={`mt-1 text-xs ${muted}`}>{reviewer ? "Review evidence from athletes in your organization. Approved measurements update the athlete passport." : "Submit a physical measurement and supporting photo or document. Identity verification does not verify measurements."}</p>
    </div>

    {!reviewer && <form onSubmit={submit} className={`mb-6 grid gap-3 rounded-2xl border p-4 sm:grid-cols-2 ${card}`}>
      <label className={`text-xs font-bold ${text}`}>Measurement
        <select value={metricKey} onChange={(e) => setMetricKey(e.target.value)} className={`mt-1.5 w-full rounded-xl border px-3 py-2.5 text-sm ${input}`}>
          {METRICS.map(([key, label, unit]) => <option key={key} value={key}>{label} ({unit})</option>)}
        </select>
      </label>
      <label className={`text-xs font-bold ${text}`}>Value
        <input type="number" min="0.1" max="500" step="0.1" required value={value} onChange={(e) => setValue(e.target.value)} className={`mt-1.5 w-full rounded-xl border px-3 py-2.5 text-sm ${input}`} />
      </label>
      <label className={`text-xs font-bold ${text}`}>Evidence file (JPG, PNG, PDF; max 10 MB)
        <input type="file" accept="image/jpeg,image/png,application/pdf" required onChange={(e) => setFile(e.target.files?.[0] || null)} className={`mt-1.5 w-full rounded-xl border px-3 py-2 text-xs ${input}`} />
      </label>
      <div className="flex items-end"><button disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-[#1DB954] px-4 py-2.5 text-xs font-black text-black disabled:opacity-50"><UploadCloud size={15} />Submit evidence</button></div>
    </form>}

    {message && <p role="status" className="mb-3 text-xs text-[#1DB954]">{message}</p>}
    {error && <p role="alert" className="mb-3 text-xs text-red-400">{error}</p>}
    {requests.length === 0 ? <p className={`rounded-xl border border-dashed p-6 text-center text-xs ${muted}`}>{reviewer ? "No measurement requests are waiting for review." : "No measurement proof requests yet."}</p> :
      <div className="space-y-3">{requests.map((item) => <article key={item.request_id} className={`rounded-2xl border p-4 ${card}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className={`text-sm font-bold ${text}`}>{reviewer && item.athlete_name ? `${item.athlete_name} · ` : ""}{METRICS.find(([key]) => key === item.metric_key)?.[1] || item.metric_key}: {item.submitted_value} {item.unit}</p>
            <p className={`mt-1 text-[11px] ${muted}`}>{new Date(item.requested_at).toLocaleString()} · <span className="capitalize">{item.status}</span>{item.reviewer_notes ? ` · ${item.reviewer_notes}` : ""}</p>
          </div>
          {evidenceUrls[item.request_id]
            ? <a href={evidenceUrls[item.request_id]} target="_blank" rel="noreferrer" onClick={() => setEvidenceOpened((current) => ({ ...current, [item.request_id]: true }))} className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-xs font-bold text-[#1DB954]"><ExternalLink size={13} />Open secure evidence</a>
            : <button type="button" onClick={() => openEvidence(item.request_id)} className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-xs font-bold text-[#1DB954]"><ExternalLink size={13} />Prepare evidence link</button>}
        </div>
        {reviewer && <div className="mt-3 flex flex-wrap gap-2">
          <div className="w-full text-[11px] text-amber-300">Open the evidence and add a review note before deciding.</div>
          <input required minLength={5} value={notes[item.request_id] || ""} onChange={(e) => setNotes((current) => ({ ...current, [item.request_id]: e.target.value }))} placeholder="Required review note (at least 5 characters)" className={`min-w-48 flex-1 rounded-lg border px-3 py-2 text-xs ${input}`} />
          <button type="button" disabled={busy || !evidenceOpened[item.request_id] || (notes[item.request_id] || "").trim().length < 5} onClick={() => decide(item.request_id, "verified")} className="inline-flex items-center gap-1 rounded-lg bg-[#1DB954] px-3 py-2 text-xs font-bold text-black disabled:opacity-40"><CheckCircle2 size={14} />Verify</button>
          <button type="button" disabled={busy || !evidenceOpened[item.request_id] || (notes[item.request_id] || "").trim().length < 5} onClick={() => decide(item.request_id, "rejected")} className="inline-flex items-center gap-1 rounded-lg border border-red-400/30 px-3 py-2 text-xs font-bold text-red-400 disabled:opacity-40"><XCircle size={14} />Reject</button>
        </div>}
      </article>)}</div>}
    {busy && <Loader2 aria-label="Saving" className="mt-3 animate-spin text-[#1DB954]" size={16} />}
  </section>;
}
