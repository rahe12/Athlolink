"use client";

import { useState, useEffect } from "react";
import PageShell from "../../components/PageShell";
import { useTheme } from "../../components/ThemeProvider";
import { useAuth } from "../../components/AuthProvider";
import Link from "next/link";
import {
  ShieldCheck,
  Lock,
  FileText,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  Eye,
  KeyRound,
  FileCheck,
  RefreshCw,
  Loader2,
  ShieldAlert,
} from "lucide-react";

const DOC_TYPES = [
  { value: "passport", label: "International Passport" },
  { value: "national_id", label: "National ID Card" },
  { value: "birth_certificate", label: "Birth Certificate" },
  { value: "school_transcript", label: "Official School Transcript" },
  { value: "guardian_consent", label: "Guardian Consent Form (U18)" },
];

export default function KycVaultPage() {
  const { theme } = useTheme();
  const { user, loading: authLoading } = useAuth();
  const dark = theme === "dark";

  const [docType, setDocType] = useState("passport");
  const [docNumber, setDocNumber] = useState("");
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState("");
  const [uploadError, setUploadError] = useState("");

  const [documents, setDocuments] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [reviewDoc, setReviewDoc] = useState(null);
  const [reviewDecision, setReviewDecision] = useState("verified");
  const [reviewNotes, setReviewNotes] = useState("");
  const [verifiedDob, setVerifiedDob] = useState("");
  const [passportExpiryYear, setPassportExpiryYear] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [ocrFieldsByDoc, setOcrFieldsByDoc] = useState({});
  const [ocrLoadingId, setOcrLoadingId] = useState(null);

  // Styling helpers
  const cardBg = dark ? "bg-[#0F0F0F] border-white/10" : "bg-white border-black/8 shadow-md";
  const headColor = dark ? "text-white" : "text-[#0A1A0A]";
  const subColor = dark ? "text-white/50" : "text-black/50";
  const inputBg = dark
    ? "bg-white/5 border-white/10 text-white placeholder-white/25 focus:border-[#1DB954]"
    : "bg-black/3 border-black/10 text-black placeholder-black/30 focus:border-[#1DB954]";

  const fetchDocuments = async () => {
    if (!user) return;
    setLoadingDocs(true);
    try {
      const res = await fetch("/api/kyc");
      if (res.ok) {
        const data = await res.json();
        setDocuments(data.documents || []);
      }
    } catch (err) {
      console.error("Failed to load vaulted documents:", err);
    } finally {
      setLoadingDocs(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchDocuments();
    }
  }, [user]);

  const handleUpload = async (e) => {
    e.preventDefault();
    setUploadError("");
    setUploadSuccess("");

    if (!file) {
      setUploadError("Please select a document file to upload.");
      return;
    }

    if (!docNumber || docNumber.trim().length < 4) {
      setUploadError("Please enter a valid document identification number.");
      return;
    }

    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("docType", docType);
      formData.append("docNumber", docNumber.trim());

      const res = await fetch("/api/kyc/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to encrypt and vault document.");
      }

      setUploadSuccess(`Document encrypted and uploaded. OCR: ${data.document?.ocrStatus || 'pending'}. It is pending manual review; OCR does not verify identity.`);
      setDocNumber("");
      setFile(null);
      fetchDocuments();
    } catch (err) {
      setUploadError(err.message || "An error occurred during secure vault upload.");
    } finally {
      setUploading(false);
    }
  };

  const handleDecryptPreview = async (docId, fileName) => {
    try {
      const res = await fetch(`/api/kyc/${docId}/decrypt`);
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Decryption failed");
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      window.open(url, "_blank");
    } catch (err) {
      alert(`Decryption Error: ${err.message}`);
    }
  };

  const showOcrFields = async (docId) => {
    if (ocrFieldsByDoc[docId]) {
      setOcrFieldsByDoc((current) => ({ ...current, [docId]: null }));
      return;
    }
    setOcrLoadingId(docId);
    try {
      const res = await fetch(`/api/kyc/${docId}/ocr`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load extracted fields.');
      setOcrFieldsByDoc((current) => ({ ...current, [docId]: data.fields || {} }));
    } catch (err) { setUploadError(err.message); }
    finally { setOcrLoadingId(null); }
  };

  const handleVerify = async (docId, decision) => {
    setReviewDoc(documents.find((doc) => doc.kycDocId === docId));
    setReviewDecision(decision);
    setReviewNotes("");
    setVerifiedDob("");
    setPassportExpiryYear("");
  };

  const submitReview = async (event) => {
    event.preventDefault();
      if (!reviewDoc) return;
    if (reviewNotes.trim().length < 5) return alert("Add at least 5 characters of review notes.");
    setReviewing(true);
    try {
      const res = await fetch(`/api/kyc/${reviewDoc.kycDocId}/verify`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision: reviewDecision, notes: reviewNotes, verifiedDob: verifiedDob || undefined, passportExpiryYear: passportExpiryYear || undefined }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Verification failed");

      setReviewDoc(null);
      fetchDocuments();
    } catch (err) {
      alert(`Action Error: ${err.message}`);
    } finally {
      setReviewing(false);
    }
  };

  return (
    <PageShell
      badge="AES-256 Security"
      title={
        <>
          Encrypted PII &amp; KYC <br />
          <span className="text-[#1DB954]">Identity Document Vault</span>
        </>
      }
      subtitle="Identity documents are encrypted before storage. Local OCR can read document text to support an administrator review; every submission still requires a human decision."
    >
      <div className={`py-12 px-5 max-w-6xl mx-auto`}>
        {/* Security Architecture Header Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
          <div className={`p-5 rounded-2xl border ${cardBg}`}>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2.5 rounded-xl bg-[#1DB954]/10 text-[#1DB954]">
                <Lock size={20} />
              </div>
              <span className={`font-black text-sm uppercase tracking-wide ${headColor}`}>AES-256-GCM Envelope</span>
            </div>
            <p className={`text-xs ${subColor}`}>
              Individual payload encryption with 96-bit initialization vectors and 128-bit authentication integrity tags.
            </p>
          </div>

          <div className={`p-5 rounded-2xl border ${cardBg}`}>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2.5 rounded-xl bg-[#1DB954]/10 text-[#1DB954]">
                <KeyRound size={20} />
              </div>
              <span className={`font-black text-sm uppercase tracking-wide ${headColor}`}>Zero-Plaintext Blind Index</span>
            </div>
            <p className={`text-xs ${subColor}`}>
              National IDs and passports are never stored in plaintext. Keyed HMAC-SHA256 prevents duplicate accounts.
            </p>
          </div>

          <div className={`p-5 rounded-2xl border ${cardBg}`}>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2.5 rounded-xl bg-[#1DB954]/10 text-[#1DB954]">
                <ShieldCheck size={20} />
              </div>
              <span className={`font-black text-sm uppercase tracking-wide ${headColor}`}>Cryptographic Audit Log</span>
            </div>
            <p className={`text-xs ${subColor}`}>
              Document review and access events are recorded in the platform audit log.
            </p>
          </div>
        </div>

        {!user ? (
          <div className={`p-8 rounded-2xl border text-center ${cardBg} max-w-xl mx-auto my-12`}>
            <ShieldAlert className="mx-auto text-[#1DB954] mb-4" size={48} />
            <h3 className={`text-xl font-bold mb-2 ${headColor}`}>Authentication Required</h3>
            <p className={`text-sm mb-6 ${subColor}`}>
              Sign in with your AthloLink account to access your encrypted document vault or submit identification for verification.
            </p>
            <div className="flex justify-center gap-4">
              <Link
                href="/login"
                className="px-6 py-2.5 rounded-xl bg-[#1DB954] text-black font-bold text-sm hover:brightness-110 transition-all"
              >
                Sign In
              </Link>
              <Link
                href="/signup"
                className={`px-6 py-2.5 rounded-xl border border-white/20 font-bold text-sm hover:bg-white/5 transition-all ${headColor}`}
              >
                Create Account
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Upload Section */}
            <div className="lg:col-span-5">
              <div className={`p-6 rounded-2xl border ${cardBg}`}>
                <div className="flex items-center gap-2.5 mb-6">
                  <UploadCloud className="text-[#1DB954]" size={22} />
                  <h3 className={`text-lg font-black uppercase tracking-tight ${headColor}`}>
                    Vault New Document
                  </h3>
                </div>

                {uploadSuccess && (
                  <div className="mb-5 p-4 rounded-xl bg-[#1DB954]/15 border border-[#1DB954]/30 text-[#1DB954] text-xs flex items-center gap-2.5">
                    <CheckCircle2 size={16} className="shrink-0" />
                    <span>{uploadSuccess}</span>
                  </div>
                )}

                {uploadError && (
                  <div className="mb-5 p-4 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400 text-xs flex items-center gap-2.5">
                    <AlertCircle size={16} className="shrink-0" />
                    <span>{uploadError}</span>
                  </div>
                )}

                <form onSubmit={handleUpload} className="space-y-4">
                  <div>
                    <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${subColor}`}>
                      Document Category
                    </label>
                    <select
                      value={docType}
                      onChange={(e) => setDocType(e.target.value)}
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition-all ${inputBg}`}
                    >
                      {DOC_TYPES.map((dt) => (
                        <option key={dt.value} value={dt.value} className="text-black bg-white">
                          {dt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${subColor}`}>
                      Identification / Document Number
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. PC-19828472 or 1 1999 8 00412"
                      value={docNumber}
                      onChange={(e) => setDocNumber(e.target.value)}
                      required
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition-all ${inputBg}`}
                    />
                    <span className="text-[10px] text-[#1DB954] mt-1 block">
                      🔒 Normalized and hashed via HMAC-SHA256 blind index. Never stored in plaintext.
                    </span>
                  </div>

                  <div>
                    <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${subColor}`}>
                      Document File (PDF, PNG, JPEG)
                    </label>
                    <div
                      className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all ${
                        dark
                          ? "border-white/10 hover:border-[#1DB954]/50 bg-white/3"
                          : "border-black/10 hover:border-[#1DB954]/50 bg-black/2"
                      }`}
                      onClick={() => document.getElementById("kyc-file-input").click()}
                    >
                      <input
                        id="kyc-file-input"
                        type="file"
                        accept="application/pdf,image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => setFile(e.target.files[0] || null)}
                      />
                      <FileCheck className="mx-auto mb-2 text-[#1DB954]" size={28} />
                      <p className={`text-xs font-medium ${headColor}`}>
                        {file ? file.name : "Click to select or drop document here"}
                      </p>
                      <span className={`text-[11px] ${subColor}`}>Max 15MB. Encrypted before cloud ingestion.</span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={uploading}
                    className="w-full mt-2 py-3 px-4 rounded-xl bg-[#1DB954] text-black font-black text-sm tracking-wide uppercase hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="animate-spin" size={18} />
                        Encrypting &amp; Vaulting...
                      </>
                    ) : (
                      <>
                        <Lock size={16} />
                        Encrypt &amp; Vault Document
                      </>
                    )}
                  </button>
                </form>
              </div>
            </div>

            {/* Vault Inventory Section */}
            <div className="lg:col-span-7">
              <div className={`p-6 rounded-2xl border ${cardBg}`}>
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-2.5">
                    <FileText className="text-[#1DB954]" size={22} />
                    <h3 className={`text-lg font-black uppercase tracking-tight ${headColor}`}>
                      Vaulted Identity Documents
                    </h3>
                  </div>
                  <button
                    onClick={fetchDocuments}
                    disabled={loadingDocs}
                    className="p-2 rounded-lg border border-white/10 hover:bg-white/5 transition-all text-xs flex items-center gap-1.5"
                  >
                    <RefreshCw size={13} className={loadingDocs ? "animate-spin" : ""} />
                    Refresh
                  </button>
                </div>

                {loadingDocs ? (
                  <div className="py-12 text-center">
                    <Loader2 className="animate-spin mx-auto text-[#1DB954] mb-3" size={32} />
                    <p className={`text-xs ${subColor}`}>Loading encrypted vault records...</p>
                  </div>
                ) : documents.length === 0 ? (
                  <div className="py-12 text-center">
                    <ShieldCheck className="mx-auto text-[#1DB954]/40 mb-3" size={40} />
                    <p className={`text-sm font-bold ${headColor}`}>No Documents Vaulted Yet</p>
                    <p className={`text-xs mt-1 ${subColor}`}>
                      Upload a passport or national ID for manual L1 identity review. L2 requires separate, confirmed performance records.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {documents.map((doc) => {
                      const isVerified = doc.status === "verified";
      const canReview = ["pending", "flagged_review"].includes(doc.status);

                      return (
                        <div
                          key={doc.kycDocId}
                          className={`p-4 rounded-xl border transition-all ${
                            dark ? "bg-white/3 border-white/10" : "bg-black/2 border-black/8"
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                <span className={`text-xs font-black uppercase tracking-wide ${headColor}`}>
                                  {doc.docType.replace(/_/g, " ")}
                                </span>
                                <span
                                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                                    isVerified
                                      ? "bg-[#1DB954]/20 text-[#1DB954] border border-[#1DB954]/30"
                                      : canReview
                                      ? "bg-amber-400/20 text-amber-300 border border-amber-400/30"
                                      : "bg-red-500/20 text-red-300 border border-red-500/30"
                                  }`}
                                >
                                  {doc.status}
                                </span>
                              </div>

                              <p className={`text-xs font-mono ${subColor}`}>
                                Blind Index Mask: <span className="text-[#1DB954]">{doc.maskedNumber}</span>
                              </p>
                              <p className={`mt-1 text-[11px] ${subColor}`}>Local OCR: {doc.analysisStatus === 'complete' ? `text detected · ${doc.extractedFieldCount} fields extracted` : doc.analysisStatus?.replace(/_/g, ' ') || 'not run'} · administrator review required</p>
                              {doc.analysisStatus === 'complete' && <button type="button" onClick={() => showOcrFields(doc.kycDocId)} disabled={!!ocrLoadingId} className="mt-2 text-xs font-bold text-[#1DB954] hover:underline disabled:opacity-50">{ocrLoadingId === doc.kycDocId ? 'Loading…' : ocrFieldsByDoc[doc.kycDocId] ? 'Hide extracted details' : 'View extracted details'}</button>}
                              {ocrFieldsByDoc[doc.kycDocId] && <div className={`mt-2 rounded-xl border p-3 text-xs ${dark ? 'border-white/10 bg-black/20 text-white/70' : 'border-black/10 bg-black/[0.02] text-black/70'}`}>
                                {ocrFieldsByDoc[doc.kycDocId].full_name && <p>Name: {ocrFieldsByDoc[doc.kycDocId].full_name}</p>}
                                {ocrFieldsByDoc[doc.kycDocId].date_of_birth && <p>Date of birth: {ocrFieldsByDoc[doc.kycDocId].date_of_birth}</p>}
                                {ocrFieldsByDoc[doc.kycDocId].nationality && <p>Nationality: {ocrFieldsByDoc[doc.kycDocId].nationality}</p>}
                                {ocrFieldsByDoc[doc.kycDocId].expiry_date && <p>Expiry date: {ocrFieldsByDoc[doc.kycDocId].expiry_date}</p>}
                                <p className="mt-1 text-amber-300">Check these values against your document. OCR may make mistakes.</p>
                              </div>}
                              {doc.reviewNotes && <p className={`mt-2 max-w-xl text-xs ${subColor}`}>Review note: {doc.reviewNotes}{doc.reviewerName ? ` · ${doc.reviewerName}` : ""}</p>}
                              {doc.status === "rejected" && <p className="mt-2 text-xs text-amber-300">This document was rejected. You can upload it again after correcting the issue in the review note.</p>}

                              <div className="flex items-center gap-3 mt-1.5 text-[11px] text-white/40">
                                <span>🔒 AES-256-GCM Vault</span>
                                {doc.fileName && <span>• {doc.fileName}</span>}
                                <span>• {new Date(doc.createdAt).toLocaleDateString()}</span>
                              </div>
                            </div>

                            {/* Actions */}
                            <div className="flex items-center gap-2">
                              {/* Decrypt & Preview Button */}
                              {(user.role === "platform_admin" || user.athleteId === doc.athleteId) && (
                                <button
                                  onClick={() => handleDecryptPreview(doc.kycDocId, doc.fileName)}
                                  className="px-3 py-1.5 rounded-lg border border-[#1DB954]/40 hover:bg-[#1DB954]/10 text-[#1DB954] text-xs font-bold flex items-center gap-1.5 transition-all"
                                  title="Decrypts in-memory and audits access"
                                >
                                  <Eye size={13} />
                                  Decrypt JIT
                                </button>
                              )}

                              {/* Admin Verification Controls */}
                              {user.role === "platform_admin" && canReview && (
                                <>
                                  <button
                                    onClick={() => handleVerify(doc.kycDocId, "verified")}
                                    className="px-3 py-1.5 rounded-lg bg-[#1DB954] text-black text-xs font-black hover:brightness-110 transition-all"
                                  >
                                    Review &amp; Verify
                                  </button>
                                  <button
                                    onClick={() => handleVerify(doc.kycDocId, "rejected")}
                                    className="px-2.5 py-1.5 rounded-lg bg-red-500/20 text-red-300 text-xs font-bold hover:bg-red-500/30 transition-all"
                                  >
                                    Reject
                                  </button>
                                  <button
                                    onClick={() => handleVerify(doc.kycDocId, "flagged_review")}
                                    className="px-2.5 py-1.5 rounded-lg border border-amber-400/30 text-amber-300 text-xs font-bold hover:bg-amber-400/10 transition-all"
                                  >
                                    Flag
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
        {reviewDoc && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-labelledby="kyc-review-title">
            <form onSubmit={submitReview} className={`w-full max-w-lg rounded-2xl border p-6 space-y-4 ${cardBg}`}>
              <div>
                <h2 id="kyc-review-title" className={`text-xl font-black ${headColor}`}>{reviewDecision === "verified" ? "Verify document" : reviewDecision === "rejected" ? "Reject document" : "Flag for follow-up"}</h2>
                <p className={`mt-1 text-sm ${subColor}`}>Review {reviewDoc.docType.replace(/_/g, " ")} submitted on {new Date(reviewDoc.createdAt).toLocaleDateString()}.</p>
              </div>
              {reviewDecision === "verified" && reviewDoc.docType === "passport" && <label className={`block text-sm ${subColor}`}>Passport expiry year <input required type="number" min={new Date().getFullYear()} max={new Date().getFullYear() + 20} value={passportExpiryYear} onChange={(e) => setPassportExpiryYear(e.target.value)} className={`mt-1 w-full rounded-xl border px-3 py-2 ${inputBg}`} /></label>}
              {reviewDecision === "verified" && <label className={`block text-sm ${subColor}`}>Verified date of birth (optional) <input type="date" value={verifiedDob} onChange={(e) => setVerifiedDob(e.target.value)} className={`mt-1 w-full rounded-xl border px-3 py-2 ${inputBg}`} /></label>}
              <label className={`block text-sm ${subColor}`}>{reviewDecision === "verified" ? "Review notes (required)" : reviewDecision === "rejected" ? "Reason for rejection (required)" : "Follow-up needed (required)"}<textarea required minLength={5} maxLength={1000} rows={3} value={reviewNotes} onChange={(e) => setReviewNotes(e.target.value)} className={`mt-1 w-full rounded-xl border px-3 py-2 ${inputBg}`} /></label>
              <div className="flex justify-end gap-3"><button type="button" onClick={() => setReviewDoc(null)} className={`rounded-xl border px-4 py-2 text-sm font-bold ${headColor}`}>Cancel</button><button type="submit" disabled={reviewing} className={`rounded-xl px-4 py-2 text-sm font-black ${reviewDecision === "verified" ? "bg-[#1DB954] text-black" : reviewDecision === "rejected" ? "bg-red-500 text-white" : "bg-amber-400 text-black"}`}>{reviewing ? "Saving…" : reviewDecision === "verified" ? "Confirm verification" : reviewDecision === "rejected" ? "Confirm rejection" : "Flag for follow-up"}</button></div>
            </form>
          </div>
        )}
      </div>
    </PageShell>
  );
}
