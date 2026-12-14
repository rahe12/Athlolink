"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Check, ChevronRight, CircleUserRound, FileText, KeyRound, Loader2, ShieldCheck, Trash2 } from "lucide-react";

const OPTIONAL_DETAILS = [
  { id: "headline", label: "Profile headline", description: "Your short introduction to recruiters.", payload: { headline: null }, read: (profile) => profile?.headline },
  { id: "secondaryPosition", label: "Secondary position", description: "Additional playing position.", payload: { secondaryPosition: null }, read: (profile) => profile?.secondary_position },
  { id: "playstyleArchetype", label: "Playstyle archetype", description: "Your tactical role or archetype on the court.", payload: { playstyleArchetype: null }, read: (profile) => profile?.playstyle_archetype },
  { id: "academics", label: "School & academic standing", description: "School name, graduation year, and GPA or standing.", payload: { schoolName: null, graduationYear: null, gpaOrStanding: null }, read: (profile) => profile?.school_name || profile?.graduation_year || profile?.gpa_or_standing },
  { id: "eligibility", label: "Dual nationality & federation ID", description: "Age bracket, dual nationality, and FIBA/federation ID.", payload: { ageBracket: null, dualNationalityCode: null, fibaOrFifaId: null }, read: (profile) => profile?.age_bracket || profile?.dual_nationality_code || profile?.fiba_or_fifa_id },
  { id: "measurements", label: "Physical measurements", description: "Height, weight, wingspan, standing reach, and dominant hand.", payload: { heightCm: null, weightKg: null, wingspanCm: null, standingReachCm: null, dominantHand: null }, read: (profile) => profile?.height_cm || profile?.weight_kg || profile?.wingspan_cm || profile?.standing_reach_cm || profile?.dominant_hand },
  { id: "story", label: "Basketball story and goals", description: "Biography, playing philosophy, and career goals.", payload: { bioStory: null, playingPhilosophy: null, careerGoals: null }, read: (profile) => profile?.bio_story || profile?.playing_philosophy || profile?.career_goals },
];

export default function AccountSettings({ role, user, athlete, organization, dark, onEditProfile, onAvatarUpload, onOrganizationLogoUpload, onClearDetails, onChangePassword }) {
  const [selected, setSelected] = useState([]);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const isAthlete = role === "athlete";
  const canUploadOrganizationLogo = ["academy_admin", "scout"].includes(role);
  const surface = dark ? "border-white/10 bg-[#0F110F]" : "border-black/8 bg-white shadow-sm";
  const muted = dark ? "text-white/50" : "text-black/50";
  const heading = dark ? "text-white" : "text-[#0A1A0A]";
  const availableDetails = useMemo(() => OPTIONAL_DETAILS.filter((item) => Boolean(item.read(athlete))), [athlete]);

  async function clearSelectedDetails() {
    const payload = Object.assign({}, ...availableDetails.filter((item) => selected.includes(item.id)).map((item) => item.payload));
    if (!Object.keys(payload).length) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await onClearDetails(payload);
      setSelected([]);
      setConfirming(false);
      setMessage("Selected optional details were cleared from your profile.");
    } catch (err) {
      setError(err.message || "Could not clear the selected details.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#13C978]">Account</p>
        <h2 className={`mt-1 text-2xl font-black tracking-tight ${heading}`}>Settings</h2>
        <p className={`mt-1 text-sm ${muted}`}>Manage your profile details, images, and optional information.</p>
      </div>

      <section className={`rounded-2xl border p-5 sm:p-6 ${surface}`} aria-labelledby="settings-profile-heading">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#13C978]/25 bg-[#13C978]/10 text-lg font-black text-[#13C978]">
              {user?.avatarUrl ? <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" /> : (user?.fullName?.[0]?.toUpperCase() || <CircleUserRound size={24} />)}
            </div>
            <div className="min-w-0">
              <h3 id="settings-profile-heading" className={`truncate text-base font-bold ${heading}`}>{user?.fullName || "Your profile"}</h3>
              <p className={`mt-0.5 truncate text-xs ${muted}`}>{user?.email || "Email address not available"}</p>
              <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-[#13C978]">{role.replaceAll("_", " ")}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={onEditProfile} className={`rounded-xl border px-4 py-2.5 text-xs font-semibold transition hover:bg-white/5 ${dark ? "border-white/15 text-white" : "border-black/15 text-black"}`}>
              Edit profile details
            </button>
            {onAvatarUpload}
            {canUploadOrganizationLogo && onOrganizationLogoUpload}
          </div>
        </div>
        {organization?.name && (
          <div className={`mt-5 flex items-center justify-between gap-3 border-t pt-4 ${dark ? "border-white/8" : "border-black/8"}`}>
            <div className="min-w-0">
              <p className={`text-[9px] font-bold uppercase tracking-wider ${muted}`}>Organization</p>
              <p className={`mt-1 truncate text-sm font-semibold ${heading}`}>{organization.name}</p>
            </div>
            <button type="button" onClick={onEditProfile} className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#13C978] hover:underline">Edit <ChevronRight size={13} /></button>
          </div>
        )}
      </section>

      {isAthlete && (
        <section className={`rounded-2xl border p-5 sm:p-6 ${surface}`} aria-labelledby="clear-profile-details-heading">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/10 text-amber-300"><Trash2 size={17} /></span>
            <div>
              <h3 id="clear-profile-details-heading" className={`text-base font-bold ${heading}`}>Clear optional profile details</h3>
              <p className={`mt-1 max-w-2xl text-xs leading-5 ${muted}`}>Choose details to remove from your athlete profile. Your name and account will remain. You can add these details again later.</p>
            </div>
          </div>

          {availableDetails.length ? (
            <div className="mt-5 divide-y divide-white/[0.07]">
              {availableDetails.map((item) => (
                <label key={item.id} className="flex cursor-pointer items-start gap-3 py-3 first:pt-0 last:pb-0">
                  <input type="checkbox" checked={selected.includes(item.id)} onChange={(event) => setSelected((current) => event.target.checked ? [...current, item.id] : current.filter((id) => id !== item.id))} className="mt-1 h-4 w-4 accent-[#13C978]" />
                  <span>
                    <span className={`block text-sm font-semibold ${heading}`}>{item.label}</span>
                    <span className={`mt-0.5 block text-xs ${muted}`}>{item.description}</span>
                  </span>
                </label>
              ))}
            </div>
          ) : (
            <p className={`mt-5 rounded-xl border border-dashed p-4 text-sm ${muted} ${dark ? "border-white/10" : "border-black/10"}`}>There are no optional details available to clear.</p>
          )}

          {error && <p role="alert" className="mt-4 rounded-xl border border-red-500/25 bg-red-500/10 p-3 text-xs text-red-300">{error}</p>}
          {message && <p role="status" className="mt-4 flex items-center gap-2 rounded-xl border border-[#13C978]/25 bg-[#13C978]/10 p-3 text-xs text-[#75E6A8]"><Check size={14} />{message}</p>}

          <div className={`mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4 ${dark ? "border-white/8" : "border-black/8"}`}>
            <p className={`text-[10px] ${muted}`}><ShieldCheck size={12} className="mr-1 inline text-[#13C978]" />Your identity records and verification history are not affected.</p>
            <button type="button" disabled={!selected.length || busy} onClick={() => setConfirming(true)} className="inline-flex items-center gap-2 rounded-xl border border-amber-400/25 bg-amber-400/10 px-4 py-2.5 text-xs font-bold text-amber-200 transition hover:bg-amber-400/15 disabled:cursor-not-allowed disabled:opacity-40">
              <Trash2 size={13} /> Clear selected details
            </button>
          </div>

          {confirming && (
            <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
              <section role="alertdialog" aria-modal="true" aria-labelledby="clear-details-confirm-title" className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl ${dark ? "border-white/10 bg-[#101820]" : "border-black/10 bg-white"}`}>
                <AlertTriangle size={22} className="text-amber-400" />
                <h4 id="clear-details-confirm-title" className={`mt-3 text-lg font-black ${heading}`}>Clear selected details?</h4>
                <p className={`mt-2 text-sm leading-6 ${muted}`}>This removes {selected.length} selected item{selected.length === 1 ? "" : "s"} from your athlete profile. You can enter them again later.</p>
                <div className="mt-5 flex justify-end gap-2">
                  <button type="button" disabled={busy} onClick={() => setConfirming(false)} className={`rounded-xl border px-4 py-2.5 text-xs font-semibold ${dark ? "border-white/10 text-white/70" : "border-black/10 text-black/70"}`}>Cancel</button>
                  <button type="button" disabled={busy} onClick={clearSelectedDetails} className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-black text-[#211500] disabled:opacity-60">{busy ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={13} />}{busy ? "Clearing…" : "Clear details"}</button>
                </div>
              </section>
            </div>
          )}
        </section>
      )}

      <section className={`rounded-2xl border p-5 sm:p-6 ${surface}`}>
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#13C978]/10 text-[#13C978]"><FileText size={17} /></span>
          <div>
            <h3 className={`text-sm font-bold ${heading}`}>Identity and verification records</h3>
            <p className={`mt-1 text-xs leading-5 ${muted}`}>Identity documents, verification decisions, and biometric checks are managed separately from profile details.</p>
          </div>
        </div>
      </section>

      <section className={`flex flex-col gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6 ${surface}`}>
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-400/10 text-blue-300"><KeyRound size={17} /></span>
          <div>
            <h3 className={`text-sm font-bold ${heading}`}>Sign-in security</h3>
            <p className={`mt-1 text-xs leading-5 ${muted}`}>Change your password. Your current password is required to confirm the change.</p>
          </div>
        </div>
        <button type="button" onClick={onChangePassword} className={`shrink-0 rounded-xl border px-4 py-2.5 text-xs font-semibold transition hover:bg-white/5 ${dark ? "border-white/15 text-white" : "border-black/15 text-black"}`}>Change password</button>
      </section>
    </div>
  );
}
