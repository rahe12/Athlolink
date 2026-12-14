"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useTheme } from "../../components/ThemeProvider";
import { useAuth } from "../../components/AuthProvider";
import { Eye, EyeOff, ArrowRight, Users, Building2, UserCheck, Shield, CheckCircle2, Loader2, Award, ImagePlus } from "lucide-react";

const roles = [
  { value: "athlete", label: "Athlete", desc: "Get verified and get discovered globally.", icon: Users },
  { value: "coach", label: "Coach", desc: "Train athletes, record performance & endorse stats.", icon: Award },
  { value: "academy_admin", label: "Club / Academy / School", desc: "Manage your talent roster and host official events.", icon: Building2 },
  { value: "scout", label: "Scout / Recruiter", desc: "Find and recruit verified African talent.", icon: UserCheck },
];

const countries = [
  { code: "RW", name: "Rwanda" },
  { code: "KE", name: "Kenya" },
  { code: "UG", name: "Uganda" },
  { code: "NG", name: "Nigeria" },
  { code: "GH", name: "Ghana" },
  { code: "SN", name: "Senegal" },
  { code: "SS", name: "South Sudan" },
  { code: "ZA", name: "South Africa" },
  { code: "US", name: "United States" },
  { code: "FR", name: "France" },
  { code: "ES", name: "Spain" },
];

const basketballPositions = [
  { code: "PG", label: "Point Guard (PG)" },
  { code: "SG", label: "Shooting Guard (SG)" },
  { code: "SF", label: "Small Forward (SF)" },
  { code: "PF", label: "Power Forward (PF)" },
  { code: "C", label: "Center (C)" },
];

export default function SignupPage() {
  const { theme } = useTheme();
  const { register } = useAuth();
  const router = useRouter();

  const dark = theme === "dark";
  const [role, setRole] = useState("athlete");
  const [step, setStep] = useState(1);
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Form State
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [countryCode, setCountryCode] = useState("RW");
  const [primaryPosition, setPrimaryPosition] = useState("PG");
  const [organizationName, setOrganizationName] = useState("");
  const [coachRole, setCoachRole] = useState("Head Coach");
  const [profileImage, setProfileImage] = useState(null);
  const [profilePreview, setProfilePreview] = useState("");
  const [organizationLogo, setOrganizationLogo] = useState(null);
  const [logoPreview, setLogoPreview] = useState("");

  const chooseImage = (file, setFile, setPreview) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg("Images must be 5 MB or smaller.");
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorMsg("Choose a JPG, PNG, or WebP image.");
      return;
    }
    setErrorMsg("");
    setFile(file);
    setPreview(URL.createObjectURL(file));
  };

  const bg      = dark ? "bg-[#060D06]" : "bg-[#F0F7F0]";
  const cardBg  = dark ? "bg-[#0F0F0F] border-white/10" : "bg-white border-black/8 shadow-xl";
  const head    = dark ? "text-white" : "text-[#0A1A0A]";
  const sub     = dark ? "text-white/40" : "text-black/40";
  const inputBg = dark ? "bg-white/5 border-white/10 text-white placeholder-white/20 focus:border-[#1DB954]/50" : "bg-black/3 border-black/10 text-black placeholder-black/25 focus:border-[#1DB954]/60";
  const labelC  = dark ? "text-white/60" : "text-black/60";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);

    try {
      const fullName = `${firstName.trim()} ${lastName.trim()}`;
      await register({
        fullName,
        email,
        password,
        role,
        countryCode,
        primaryPosition: role === "athlete" ? primaryPosition : undefined,
        organizationName: ["academy_admin", "scout", "coach"].includes(role) ? organizationName : undefined,
        coachRole: role === "coach" ? coachRole : undefined,
      });

      const uploadImage = async (kind, file) => {
        if (!file) return;
        const form = new FormData();
        form.append("kind", kind);
        form.append("file", file);
        const response = await fetch("/api/profile/media", { method: "POST", body: form });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Image upload failed");
      };
      try {
        await uploadImage("avatar", profileImage);
        await uploadImage("organization_logo", organizationLogo);
      } catch (uploadError) {
        setErrorMsg(`Your account was created, but an image could not be uploaded: ${uploadError.message}. You can upload it from your dashboard.`);
        setTimeout(() => router.push("/dashboard"), 2200);
        return;
      }

      router.push("/dashboard");
    } catch (err) {
      setErrorMsg(err.message || "Failed to create account. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`min-h-screen flex items-center justify-center ${bg} px-5 py-12 relative overflow-hidden`}>
      {/* Neon glow */}
      <div className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(ellipse 60% 50% at 50% 0%, rgba(29,185,84,0.10) 0%, transparent 65%)" }} />
      {/* Dot grid */}
      <div className="pointer-events-none absolute inset-0"
        style={{ backgroundImage: "radial-gradient(circle, rgba(29,185,84,0.05) 1px, transparent 1px)", backgroundSize: "36px 36px" }} />

      <div className="relative w-full max-w-md">
        {/* Logo */}
        <div className="mb-8 text-center">
          <Link href="/" className="inline-flex items-center gap-3 mb-6">
            <div className="relative h-9 w-9">
              <Image src="/logos/athlolink-icon.png" alt="AthloLink" fill className="object-contain" />
            </div>
            <span className={`text-2xl font-black tracking-tighter uppercase ${head}`}>
              Athlo<span className="text-[#1DB954]">Link</span>
            </span>
          </Link>
          <h1 className={`text-3xl font-black tracking-tighter mb-2 ${head}`}>Create your account.</h1>
          <p className={`text-sm ${sub}`}>Create your account and set up your profile.</p>
        </div>

        {/* Progress bar */}
        <div className="flex gap-2 mb-8">
          {[1, 2].map((s) => (
            <div key={s} className="flex-1 h-1 rounded-full overflow-hidden" style={{ background: dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)" }}>
              <div className="h-full rounded-full bg-[#1DB954] transition-all duration-500"
                style={{ width: step >= s ? "100%" : "0%" }} />
            </div>
          ))}
        </div>

        <div className={`rounded-3xl border p-8 ${cardBg}`}>
          {step === 1 && (
            <div>
              <p className={`text-[11px] font-black uppercase tracking-[0.3em] mb-6 ${sub}`}>Step 1 of 2 — Choose your role</p>
              <div className="flex flex-col gap-3 mb-8">
                {roles.map(({ value, label, desc, icon: Icon }) => (
                  <button key={value} type="button" onClick={() => setRole(value)}
                    className={`flex items-center gap-4 rounded-2xl border p-4 text-left transition-all ${
                      role === value
                        ? "border-[#1DB954]/50 bg-[#1DB954]/8"
                        : dark ? "border-white/8 hover:border-white/15" : "border-black/8 hover:border-black/15"
                    }`}>
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${role === value ? "bg-[#1DB954]/20" : dark ? "bg-white/5" : "bg-black/5"}`}>
                      <Icon size={18} className={role === value ? "text-[#1DB954]" : sub.split(" ")[0]} />
                    </div>
                    <div>
                      <p className={`text-sm font-bold ${head}`}>{label}</p>
                      <p className={`text-xs ${sub}`}>{desc}</p>
                    </div>
                    {role === value && <CheckCircle2 size={18} className="text-[#1DB954] ml-auto shrink-0" />}
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => setStep(2)}
                className="w-full rounded-full bg-[#1DB954] py-4 text-[11px] font-black uppercase tracking-[0.2em] text-black hover:bg-[#17a34a] transition-all flex items-center justify-center gap-2">
                Continue <ArrowRight size={13} />
              </button>
            </div>
          )}

          {step === 2 && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className={`text-[11px] font-black uppercase tracking-[0.3em] mb-6 ${sub}`}>Step 2 of 2 — Your details</p>

              <div className={`rounded-2xl border p-4 ${dark ? 'border-white/10 bg-white/[0.03]' : 'border-black/10 bg-black/[0.02]'}`}>
                <p className={`mb-3 text-xs font-bold ${head}`}>Make your account easy to recognize <span className={sub}>(optional)</span></p>
                <div className="flex flex-wrap gap-4">
                  <label className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-xs font-semibold ${dark ? 'border-white/10 text-white/80 hover:bg-white/5' : 'border-black/10 text-black/80 hover:bg-black/5'}`}>
                    <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-[#1DB954]/15 text-[#1DB954]">
                      {profilePreview ? <img src={profilePreview} alt="Profile photo preview" className="h-full w-full object-cover" /> : <ImagePlus size={17} />}
                    </span>
                    <span>Profile photo<span className={`mt-0.5 block text-[10px] font-normal ${sub}`}>{profileImage?.name || 'Add a photo'}</span></span>
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => chooseImage(e.target.files?.[0], setProfileImage, setProfilePreview)} />
                  </label>
                  {(role === 'academy_admin' || role === 'scout') && <label className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-xs font-semibold ${dark ? 'border-white/10 text-white/80 hover:bg-white/5' : 'border-black/10 text-black/80 hover:bg-black/5'}`}>
                    <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-[#1DB954]/15 text-[#1DB954]">
                      {logoPreview ? <img src={logoPreview} alt="Organization logo preview" className="h-full w-full object-cover" /> : <ImagePlus size={17} />}
                    </span>
                    <span>Organization logo<span className={`mt-0.5 block text-[10px] font-normal ${sub}`}>{organizationLogo?.name || 'Add a logo'}</span></span>
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => chooseImage(e.target.files?.[0], setOrganizationLogo, setLogoPreview)} />
                  </label>}
                </div>
                <p className={`mt-2 text-[10px] ${sub}`}>JPG, PNG, WebP · maximum 5 MB</p>
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`block text-[11px] font-black uppercase tracking-widest mb-2 ${labelC}`}>First Name</label>
                  <input
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="First name"
                    className={`w-full rounded-xl border px-3 py-3 text-sm outline-none transition-colors ${inputBg}`}
                  />
                </div>
                <div>
                  <label className={`block text-[11px] font-black uppercase tracking-widest mb-2 ${labelC}`}>Last Name</label>
                  <input
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Last name"
                    className={`w-full rounded-xl border px-3 py-3 text-sm outline-none transition-colors ${inputBg}`}
                  />
                </div>
              </div>

              <div>
                <label className={`block text-[11px] font-black uppercase tracking-widest mb-2 ${labelC}`}>Email Address</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={`w-full rounded-xl border px-4 py-3.5 text-sm outline-none transition-colors ${inputBg}`}
                />
              </div>

              <div>
                <label className={`block text-[11px] font-black uppercase tracking-widest mb-2 ${labelC}`}>Password</label>
                <div className="relative">
                  <input
                    required
                    type={showPw ? "text" : "password"}
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className={`w-full rounded-xl border px-4 py-3.5 pr-11 text-sm outline-none transition-colors ${inputBg}`}
                  />
                  <button type="button" onClick={() => setShowPw(!showPw)} className={`absolute right-3.5 top-1/2 -translate-y-1/2 ${sub}`}>
                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`block text-[11px] font-black uppercase tracking-widest mb-2 ${labelC}`}>Country</label>
                  <select
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-3 text-sm outline-none transition-colors ${inputBg}`}
                  >
                    {countries.map((c) => (
                      <option key={c.code} value={c.code} className={dark ? "bg-[#1A1A1A] text-white" : "bg-white text-black"}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                {role === "athlete" && (
                  <div>
                    <label className={`block text-[11px] font-black uppercase tracking-widest mb-2 ${labelC}`}>Position</label>
                    <select
                      value={primaryPosition}
                      onChange={(e) => setPrimaryPosition(e.target.value)}
                      className={`w-full rounded-xl border px-3 py-3 text-sm outline-none transition-colors ${inputBg}`}
                    >
                      {basketballPositions.map((pos) => (
                        <option key={pos.code} value={pos.code} className={dark ? "bg-[#1A1A1A] text-white" : "bg-white text-black"}>
                          {pos.code}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {role === "coach" && (
                  <div>
                    <label className={`block text-[11px] font-black uppercase tracking-widest mb-2 ${labelC}`}>Role</label>
                    <select
                      value={coachRole}
                      onChange={(e) => setCoachRole(e.target.value)}
                      className={`w-full rounded-xl border px-3 py-3 text-sm outline-none transition-colors ${inputBg}`}
                    >
                      <option value="Head Coach">Head Coach</option>
                      <option value="Assistant Coach">Assistant Coach</option>
                      <option value="Development Coach">Development Coach</option>
                      <option value="Strength & Conditioning">Strength Coach</option>
                    </select>
                  </div>
                )}

                {(role === "academy_admin" || role === "scout") && (
                  <div>
                    <label className={`block text-[11px] font-black uppercase tracking-widest mb-2 ${labelC}`}>
                      {role === "academy_admin" ? "Organization / Club" : "Agency / Program"}
                    </label>
                    <input
                      required
                      placeholder={role === "academy_admin" ? "e.g. Kigali Tigers BBC" : "e.g. NBA Africa / NCAA D1"}
                      value={organizationName}
                      onChange={(e) => setOrganizationName(e.target.value)}
                      className={`w-full rounded-xl border px-3 py-3 text-sm outline-none transition-colors ${inputBg}`}
                    />
                  </div>
                )}
              </div>

              <label className={`flex gap-2.5 text-xs leading-5 cursor-pointer ${sub}`}>
                <input required type="checkbox" className="mt-0.5 accent-[#1DB954] shrink-0" />
                I agree to the{" "}
                <Link href="/privacy" className="text-[#1DB954] hover:underline font-bold">Terms of Service and Privacy Policy</Link>
              </label>

              {errorMsg && (
                <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-3.5">
                  <p className="text-xs text-red-500 font-medium">{errorMsg}</p>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setStep(1)}
                  className={`flex-1 rounded-full border py-4 text-[11px] font-black uppercase tracking-widest transition-all ${dark ? "border-white/10 text-white/50 hover:text-white" : "border-black/10 text-black/50 hover:text-black"}`}>
                  Back
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-[2] rounded-full bg-[#1DB954] py-4 text-[11px] font-black uppercase tracking-[0.2em] text-black hover:bg-[#17a34a] transition-all flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 size={15} className="animate-spin" /> Creating account &amp; uploading...
                    </>
                  ) : (
                    <>
                      Create Account <ArrowRight size={13} />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* Trust indicator */}
          <div className={`mt-6 rounded-xl border p-4 flex items-center gap-3 ${dark ? "border-white/8 bg-white/3" : "border-black/8 bg-black/3"}`}>
            <div className="h-8 w-8 rounded-full bg-[#1DB954]/15 flex items-center justify-center shrink-0">
              <Shield size={14} className="text-[#1DB954]" />
            </div>
            <p className={`text-[10px] leading-relaxed ${sub}`}>
              <span className={`font-bold ${head}`}>Create your athlete profile.</span> Identity documents are reviewed manually; biometric and computer-vision verification are not currently available.
            </p>
          </div>
        </div>

        <p className={`mt-6 text-center text-sm ${sub}`}>
          Already have an account?{" "}
          <Link href="/login" className="text-[#1DB954] font-bold hover:underline">Sign in</Link>
        </p>
        <p className={`mt-4 text-center text-xs ${sub}`}>
          <Link href="/" className="hover:text-[#1DB954] transition-colors">← Back to homepage</Link>
        </p>
      </div>
    </div>
  );
}
