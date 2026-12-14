"use client";

import { useEffect, useState } from 'react';
import { BookOpen, Check, Loader2, Plus, Ruler, Sparkles, User, X } from 'lucide-react';

const POSITIONS = ['PG', 'SG', 'SF', 'PF', 'C'];
const AGE_BRACKETS = ['U16', 'U18', 'U21', 'Senior'];
const AVAILABILITY_OPTIONS = [
  { value: 'open_to_offers', label: 'Open to offers' },
  { value: 'actively_recruiting', label: 'Actively recruiting' },
  { value: 'committed', label: 'Committed' },
  { value: 'signed', label: 'Signed' },
  { value: 'not_available', label: 'Not available' },
];
const ARCHETYPE_SUGGESTIONS = [
  'Two-Way Wing',
  'Floor General',
  '3-and-D Guard',
  'Stretch Four',
  'Rim-Protecting Big',
  'Shot Creator',
  'Slasher / Finisher',
];
const LANGUAGE_PRESETS = ['English', 'French', 'Swahili', 'Kinyarwanda', 'Arabic', 'Portuguese', 'Spanish'];
const EDITOR_TABS = [
  { id: 'identity', label: 'Identity & Basketball', icon: User },
  { id: 'physicals', label: 'Physicals', icon: Ruler },
  { id: 'academics', label: 'Academics & Recruiting', icon: BookOpen },
  { id: 'story', label: 'Story & Goals', icon: Sparkles },
];

export default function ProfileDetailsEditor({ isOpen, onClose, onSaved, user, role, athlete, organization, dark }) {
  const [activeTab, setActiveTab] = useState('identity');
  const [fullName, setFullName] = useState('');
  const [headline, setHeadline] = useState('');
  const [position, setPosition] = useState('PG');
  const [secondaryPosition, setSecondaryPosition] = useState('');
  const [playstyleArchetype, setPlaystyleArchetype] = useState('');
  const [ageBracket, setAgeBracket] = useState('');
  const [nationalityCode, setNationalityCode] = useState('');
  const [dualNationalityCode, setDualNationalityCode] = useState('');
  const [fibaOrFifaId, setFibaOrFifaId] = useState('');

  const [heightCm, setHeightCm] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [wingspanCm, setWingspanCm] = useState('');
  const [standingReachCm, setStandingReachCm] = useState('');
  const [dominantHand, setDominantHand] = useState('');

  const [schoolName, setSchoolName] = useState('');
  const [graduationYear, setGraduationYear] = useState('');
  const [gpaOrStanding, setGpaOrStanding] = useState('');
  const [availabilityStatus, setAvailabilityStatus] = useState('open_to_offers');
  const [languages, setLanguages] = useState([]);
  const [languageInput, setLanguageInput] = useState('');

  const [bioStory, setBioStory] = useState('');
  const [playingPhilosophy, setPlayingPhilosophy] = useState('');
  const [careerGoals, setCareerGoals] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab('identity');
    setFullName(user?.fullName || '');
    setHeadline(athlete?.headline || '');
    setPosition(athlete?.primary_position || 'PG');
    setSecondaryPosition(athlete?.secondary_position || '');
    setPlaystyleArchetype(athlete?.playstyle_archetype || '');
    setAgeBracket(athlete?.age_bracket || '');
    setNationalityCode(athlete?.nationality_code || '');
    setDualNationalityCode(athlete?.dual_nationality_code || '');
    setFibaOrFifaId(athlete?.fiba_or_fifa_id || '');

    setHeightCm(athlete?.height_cm ?? '');
    setWeightKg(athlete?.weight_kg ?? '');
    setWingspanCm(athlete?.wingspan_cm ?? '');
    setStandingReachCm(athlete?.standing_reach_cm ?? '');
    setDominantHand(athlete?.dominant_hand || '');

    setSchoolName(athlete?.school_name || '');
    setGraduationYear(athlete?.graduation_year || '');
    setGpaOrStanding(athlete?.gpa_or_standing || '');
    setAvailabilityStatus(athlete?.availability_status || 'open_to_offers');
    setLanguages(Array.isArray(athlete?.languages) ? athlete.languages : []);
    setLanguageInput('');

    setBioStory(athlete?.bio_story || '');
    setPlayingPhilosophy(athlete?.playing_philosophy || '');
    setCareerGoals(athlete?.career_goals || '');
    setOrganizationName(organization?.name || '');
    setError('');
    setSaved(false);
  }, [isOpen, user, athlete, organization]);

  if (!isOpen) return null;
  const isAthlete = role === 'athlete';
  const canEditOrganization = ['academy_admin', 'scout'].includes(role);
  const inputClass = `w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-[#1DB954] ${dark ? 'border-white/10 bg-white/5 text-white placeholder:text-white/30' : 'border-black/10 bg-white text-black placeholder:text-black/30'}`;
  const mutedClass = dark ? 'text-white/55' : 'text-black/55';
  const chipClass = dark ? 'border-white/10 bg-white/5 text-white/80 hover:border-[#1DB954]/50' : 'border-black/10 bg-black/[0.03] text-black/80 hover:border-[#1DB954]/60';

  const parsedHeight = Number(heightCm);
  const parsedWingspan = Number(wingspanCm);
  const heightImperial = Number.isFinite(parsedHeight) && parsedHeight >= 100
    ? `${Math.floor(parsedHeight / 30.48)}'${Math.round((parsedHeight % 30.48) / 2.54)}"`
    : null;
  const apeIndex = Number.isFinite(parsedHeight) && parsedHeight >= 100 && Number.isFinite(parsedWingspan) && parsedWingspan >= 100
    ? (parsedWingspan - parsedHeight).toFixed(1)
    : null;

  function addLanguage(raw) {
    const cleaned = String(raw || '').trim().slice(0, 40);
    if (!cleaned) return;
    if (languages.some((item) => item.toLowerCase() === cleaned.toLowerCase())) {
      setLanguageInput('');
      return;
    }
    if (languages.length >= 10) return;
    setLanguages((current) => [...current, cleaned]);
    setLanguageInput('');
  }

  function removeLanguage(target) {
    setLanguages((current) => current.filter((item) => item !== target));
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const payload = { fullName };
      if (isAthlete) {
        Object.assign(payload, {
          headline,
          primaryPosition: position,
          secondaryPosition,
          playstyleArchetype,
          ageBracket,
          nationalityCode,
          dualNationalityCode,
          fibaOrFifaId,
          heightCm,
          weightKg,
          wingspanCm,
          standingReachCm,
          dominantHand,
          schoolName,
          graduationYear,
          gpaOrStanding,
          availabilityStatus,
          languages,
          bioStory,
          playingPhilosophy,
          careerGoals,
        });
      }
      if (canEditOrganization) payload.organizationName = organizationName;
      const response = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not save changes.');
      setSaved(true);
      onSaved?.(data);
      window.setTimeout(onClose, 650);
    } catch (err) {
      setError(err.message || 'Could not save changes. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="profile-editor-title" className={`my-auto max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border p-5 shadow-2xl sm:p-7 ${dark ? 'border-white/10 bg-[#101410] text-white' : 'border-black/10 bg-white text-[#101810]'}`}>
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#1DB954]">Account settings</p>
            <h2 id="profile-editor-title" className="mt-1 text-xl font-bold">Edit profile details</h2>
            <p className={`mt-1 text-sm ${mutedClass}`}>Keep your information current for your team and recruiting network.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close profile editor" className={`rounded-lg p-2 ${dark ? 'text-white/60 hover:bg-white/10' : 'text-black/60 hover:bg-black/5'}`}><X size={18} /></button>
        </div>

        {isAthlete && (
          <div role="tablist" aria-label="Profile editor sections" className={`mb-5 flex gap-1.5 overflow-x-auto rounded-2xl border p-1.5 ${dark ? 'border-white/10 bg-white/[0.03]' : 'border-black/8 bg-black/[0.03]'}`}>
            {EDITOR_TABS.map((tab) => {
              const Icon = tab.icon;
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                    selected
                      ? 'bg-[#1DB954] text-black shadow-sm'
                      : `${mutedClass} hover:text-[#1DB954]`
                  }`}
                >
                  <Icon size={13} />
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}

        <form onSubmit={submit} className="space-y-4">
          {(!isAthlete || activeTab === 'identity') && (
            <div className="space-y-4">
              <label className="block text-xs font-semibold">
                Full name
                <input required minLength={2} maxLength={180} value={fullName} onChange={(event) => setFullName(event.target.value)} className={`${inputClass} mt-1.5`} />
              </label>

              {isAthlete && (
                <>
                  <label className="block text-xs font-semibold">
                    Profile headline <span className="font-normal opacity-60">(optional)</span>
                    <input maxLength={160} value={headline} onChange={(event) => setHeadline(event.target.value)} placeholder="e.g. 6'5 Two-Way Wing | Class of 2027 | Kigali" className={`${inputClass} mt-1.5`} />
                  </label>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-xs font-semibold">
                      Primary position
                      <select value={position} onChange={(event) => setPosition(event.target.value)} className={`${inputClass} mt-1.5`}>
                        {POSITIONS.map((item) => <option key={item} value={item} className="bg-white text-black">{item}</option>)}
                      </select>
                    </label>
                    <label className="block text-xs font-semibold">
                      Secondary position <span className="font-normal opacity-60">(optional)</span>
                      <select value={secondaryPosition} onChange={(event) => setSecondaryPosition(event.target.value)} className={`${inputClass} mt-1.5`}>
                        <option value="" className="bg-white text-black">Not listed</option>
                        {POSITIONS.filter((item) => item !== position).map((item) => <option key={item} value={item} className="bg-white text-black">{item}</option>)}
                      </select>
                    </label>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold">
                      Playstyle archetype <span className="font-normal opacity-60">(optional)</span>
                      <input maxLength={80} value={playstyleArchetype} onChange={(event) => setPlaystyleArchetype(event.target.value)} placeholder="e.g. Two-Way Wing" className={`${inputClass} mt-1.5`} />
                    </label>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {ARCHETYPE_SUGGESTIONS.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setPlaystyleArchetype(item)}
                          className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                            playstyleArchetype === item ? 'border-[#1DB954] bg-[#1DB954]/15 text-[#1DB954]' : chipClass
                          }`}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-xs font-semibold">
                      Age bracket <span className="font-normal opacity-60">(optional)</span>
                      <select value={ageBracket} onChange={(event) => setAgeBracket(event.target.value)} className={`${inputClass} mt-1.5`}>
                        <option value="" className="bg-white text-black">Not listed</option>
                        {AGE_BRACKETS.map((item) => <option key={item} value={item} className="bg-white text-black">{item}</option>)}
                      </select>
                    </label>
                    <label className="block text-xs font-semibold">
                      FIBA / Federation ID <span className="font-normal opacity-60">(optional)</span>
                      <input maxLength={64} value={fibaOrFifaId} onChange={(event) => setFibaOrFifaId(event.target.value)} placeholder="e.g. FIBA-RWA-2026-0142" className={`${inputClass} mt-1.5`} />
                    </label>
                    <label className="block text-xs font-semibold">
                      Nationality (2-letter ISO)
                      <input maxLength={2} value={nationalityCode} onChange={(event) => setNationalityCode(event.target.value.toUpperCase())} placeholder="RW" className={`${inputClass} mt-1.5 uppercase`} />
                    </label>
                    <label className="block text-xs font-semibold">
                      Dual nationality <span className="font-normal opacity-60">(optional)</span>
                      <input maxLength={2} value={dualNationalityCode} onChange={(event) => setDualNationalityCode(event.target.value.toUpperCase())} placeholder="KE" className={`${inputClass} mt-1.5 uppercase`} />
                    </label>
                  </div>
                </>
              )}

              {canEditOrganization && (
                <label className="block text-xs font-semibold">
                  Organization name
                  <input required minLength={2} maxLength={200} value={organizationName} onChange={(event) => setOrganizationName(event.target.value)} className={`${inputClass} mt-1.5`} />
                </label>
              )}
            </div>
          )}

          {isAthlete && activeTab === 'physicals' && (
            <fieldset className="space-y-4 rounded-2xl border border-current/10 p-4">
              <legend className="px-1.5 text-xs font-semibold">Physical measurements <span className="font-normal opacity-60">(self-reported unless separately verified)</span></legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs font-medium">
                  Height (cm)
                  <input type="number" min="100" max="250" step="0.1" value={heightCm} onChange={(event) => setHeightCm(event.target.value)} className={`${inputClass} mt-1.5`} />
                </label>
                <label className="block text-xs font-medium">
                  Weight (kg)
                  <input type="number" min="25" max="250" step="0.1" value={weightKg} onChange={(event) => setWeightKg(event.target.value)} className={`${inputClass} mt-1.5`} />
                </label>
                <label className="block text-xs font-medium">
                  Wingspan (cm)
                  <input type="number" min="100" max="300" step="0.1" value={wingspanCm} onChange={(event) => setWingspanCm(event.target.value)} className={`${inputClass} mt-1.5`} />
                </label>
                <label className="block text-xs font-medium">
                  Standing reach (cm)
                  <input type="number" min="100" max="400" step="0.1" value={standingReachCm} onChange={(event) => setStandingReachCm(event.target.value)} className={`${inputClass} mt-1.5`} />
                </label>
                <label className="block text-xs font-medium sm:col-span-2">
                  Dominant hand
                  <select value={dominantHand} onChange={(event) => setDominantHand(event.target.value)} className={`${inputClass} mt-1.5`}>
                    <option value="" className="bg-white text-black">Not listed</option>
                    <option value="right" className="bg-white text-black">Right</option>
                    <option value="left" className="bg-white text-black">Left</option>
                    <option value="ambidextrous" className="bg-white text-black">Ambidextrous</option>
                  </select>
                </label>
              </div>
              {(heightImperial || apeIndex) && (
                <div className={`flex flex-wrap gap-4 rounded-xl border px-3.5 py-2.5 text-xs ${dark ? 'border-white/10 bg-white/[0.03]' : 'border-black/10 bg-black/[0.02]'}`}>
                  {heightImperial && <span>Imperial height: <strong className="text-[#1DB954]">{heightImperial}</strong></span>}
                  {apeIndex && <span>Ape index: <strong className="text-[#1DB954]">{Number(apeIndex) >= 0 ? `+${apeIndex}` : apeIndex} cm</strong></span>}
                </div>
              )}
            </fieldset>
          )}

          {isAthlete && activeTab === 'academics' && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-xs font-semibold sm:col-span-2">
                  School or academy <span className="font-normal opacity-60">(optional)</span>
                  <input maxLength={180} value={schoolName} onChange={(event) => setSchoolName(event.target.value)} placeholder="e.g. Lycée de Kigali / NBA Academy Africa" className={`${inputClass} mt-1.5`} />
                </label>
                <label className="block text-xs font-semibold">
                  Graduation year <span className="font-normal opacity-60">(optional)</span>
                  <input type="number" min="1980" max="2100" value={graduationYear} onChange={(event) => setGraduationYear(event.target.value)} placeholder="2028" className={`${inputClass} mt-1.5`} />
                </label>
                <label className="block text-xs font-semibold">
                  GPA or academic standing <span className="font-normal opacity-60">(optional)</span>
                  <input maxLength={40} value={gpaOrStanding} onChange={(event) => setGpaOrStanding(event.target.value)} placeholder="e.g. 3.7 GPA / Honor Roll" className={`${inputClass} mt-1.5`} />
                </label>
                <label className="block text-xs font-semibold sm:col-span-2">
                  Recruitment availability
                  <select value={availabilityStatus} onChange={(event) => setAvailabilityStatus(event.target.value)} className={`${inputClass} mt-1.5`}>
                    {AVAILABILITY_OPTIONS.map((item) => (
                      <option key={item.value} value={item.value} className="bg-white text-black">{item.label}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-semibold">Languages spoken <span className="font-normal opacity-60">(up to 10)</span></span>
                <div className="flex gap-2">
                  <input
                    maxLength={40}
                    value={languageInput}
                    onChange={(event) => setLanguageInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        addLanguage(languageInput);
                      }
                    }}
                    placeholder="Add a language and press Enter"
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={() => addLanguage(languageInput)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#1DB954]/40 bg-[#1DB954]/10 px-3.5 text-xs font-bold text-[#1DB954] hover:bg-[#1DB954]/20"
                  >
                    <Plus size={14} /> Add
                  </button>
                </div>
                {languages.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {languages.map((lang) => (
                      <span key={lang} className="inline-flex items-center gap-1.5 rounded-full border border-[#1DB954]/40 bg-[#1DB954]/15 px-3 py-1 text-xs font-semibold text-[#1DB954]">
                        {lang}
                        <button type="button" onClick={() => removeLanguage(lang)} aria-label={`Remove ${lang}`} className="hover:opacity-75"><X size={12} /></button>
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {LANGUAGE_PRESETS.filter((preset) => !languages.some((l) => l.toLowerCase() === preset.toLowerCase())).map((preset) => (
                    <button key={preset} type="button" onClick={() => addLanguage(preset)} className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${chipClass}`}>
                      + {preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {isAthlete && activeTab === 'story' && (
            <div className="space-y-4">
              <label className="block text-xs font-semibold">
                <span className="flex items-center justify-between">
                  <span>Basketball biography</span>
                  <span className="font-normal opacity-50">{bioStory.length}/5000</span>
                </span>
                <textarea maxLength={5000} rows={4} value={bioStory} onChange={(event) => setBioStory(event.target.value)} placeholder="Share your basketball background and experience." className={`${inputClass} mt-1.5 resize-y`} />
              </label>
              <label className="block text-xs font-semibold">
                <span className="flex items-center justify-between">
                  <span>Playing philosophy</span>
                  <span className="font-normal opacity-50">{playingPhilosophy.length}/3000</span>
                </span>
                <textarea maxLength={3000} rows={3} value={playingPhilosophy} onChange={(event) => setPlayingPhilosophy(event.target.value)} placeholder="How you impact the game on both ends of the floor." className={`${inputClass} mt-1.5 resize-y`} />
              </label>
              <label className="block text-xs font-semibold">
                <span className="flex items-center justify-between">
                  <span>Career goals</span>
                  <span className="font-normal opacity-50">{careerGoals.length}/3000</span>
                </span>
                <textarea maxLength={3000} rows={3} value={careerGoals} onChange={(event) => setCareerGoals(event.target.value)} placeholder="Target leagues, scholarships, or academic-athletic goals." className={`${inputClass} mt-1.5 resize-y`} />
              </label>
            </div>
          )}

          {error && <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">{error}</p>}
          {saved && <p role="status" className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-500"><Check size={16} /> Profile saved.</p>}
          <div className="flex justify-end gap-3 border-t border-current/10 pt-4">
            <button type="button" onClick={onClose} className={`rounded-xl border px-4 py-2.5 text-sm font-semibold ${dark ? 'border-white/10 text-white/70 hover:bg-white/5' : 'border-black/10 text-black/70 hover:bg-black/5'}`}>Cancel</button>
            <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-[#1DB954] px-5 py-2.5 text-sm font-bold text-black hover:brightness-105 disabled:opacity-60">{busy ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}{busy ? 'Saving…' : 'Save changes'}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
