"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useTheme } from "../../components/ThemeProvider";
import { useAuth } from "../../components/AuthProvider";
import { Eye, EyeOff, ArrowRight, Shield, Loader2 } from "lucide-react";

export default function LoginPage() {
  const { theme } = useTheme();
  const { login } = useAuth();
  const router = useRouter();

  const dark = theme === "dark";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const bg       = dark ? "bg-[#060D06]" : "bg-[#F0F7F0]";
  const cardBg   = dark ? "bg-[#0F0F0F] border-white/10" : "bg-white border-black/8 shadow-xl";
  const head     = dark ? "text-white" : "text-[#0A1A0A]";
  const sub      = dark ? "text-white/40" : "text-black/40";
  const inputBg  = dark ? "bg-white/5 border-white/10 text-white placeholder-white/20 focus:border-[#1DB954]/50" : "bg-black/3 border-black/10 text-black placeholder-black/25 focus:border-[#1DB954]/60";
  const labelC   = dark ? "text-white/60" : "text-black/60";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);

    try {
      await login(email, password);
      const redirect = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("redirect") : null;
      router.push(redirect || "/dashboard");
    } catch (err) {
      setErrorMsg(err.message || "Failed to sign in. Please verify your credentials.");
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
          <h1 className={`text-3xl font-black tracking-tighter mb-2 ${head}`}>Welcome back.</h1>
          <p className={`text-sm ${sub}`}>Sign in to continue your AthloLink journey.</p>
        </div>

        {/* Card */}
        <div className={`rounded-3xl border p-8 ${cardBg}`}>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className={`block text-[11px] font-black uppercase tracking-widest mb-2 ${labelC}`}>Email Address</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className={`w-full rounded-xl border px-4 py-3.5 text-sm outline-none transition-colors ${inputBg}`}
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className={`text-[11px] font-black uppercase tracking-widest ${labelC}`}>Password</label>
                <button type="button" className="text-[11px] text-[#1DB954] font-bold hover:underline">Forgot password?</button>
              </div>
              <div className="relative">
                <input
                  required
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Your password"
                  autoComplete="current-password"
                  className={`w-full rounded-xl border px-4 py-3.5 pr-11 text-sm outline-none transition-colors ${inputBg}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className={`absolute right-3.5 top-1/2 -translate-y-1/2 ${sub}`}
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-3.5">
                <p className="text-xs text-red-500 font-medium">{errorMsg}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-[#1DB954] py-4 text-[11px] font-black uppercase tracking-[0.2em] text-black hover:bg-[#17a34a] transition-all hover:shadow-[0_0_28px_rgba(29,185,84,0.3)] active:scale-95 flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 size={15} className="animate-spin" /> Signing In...
                </>
              ) : (
                <>
                  Sign In <ArrowRight size={13} />
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-4 my-6">
            <div className={`flex-1 h-px ${dark ? "bg-white/8" : "bg-black/8"}`} />
            <span className={`text-[10px] font-bold uppercase tracking-widest ${sub}`}>or</span>
            <div className={`flex-1 h-px ${dark ? "bg-white/8" : "bg-black/8"}`} />
          </div>

          {/* Trust indicator */}
          <div className={`rounded-xl border p-4 flex items-center gap-3 ${dark ? "border-white/8 bg-white/3" : "border-black/8 bg-black/3"}`}>
            <div className="h-9 w-9 rounded-full bg-[#1DB954]/15 flex items-center justify-center shrink-0">
              <Shield size={16} className="text-[#1DB954]" />
            </div>
            <div>
              <p className={`text-[11px] font-bold ${head}`}>Verification-first security</p>
              <p className={`text-[10px] ${sub}`}>Your identity is cryptographically protected by AthloLink's L0–L4 trust system.</p>
            </div>
          </div>
        </div>

        <p className={`mt-6 text-center text-sm ${sub}`}>
          New to AthloLink?{" "}
          <Link href="/signup" className="text-[#1DB954] font-bold hover:underline">Create a free account</Link>
        </p>

        <p className={`mt-4 text-center text-xs ${sub}`}>
          <Link href="/" className="hover:text-[#1DB954] transition-colors">← Back to homepage</Link>
        </p>
      </div>
    </div>
  );
}
