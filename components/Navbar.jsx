"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { useTheme } from "./ThemeProvider";
import { useAuth } from "./AuthProvider";
import {
  Menu,
  X,
  ChevronDown,
  GraduationCap,
  Newspaper,
  Building2,
  Shield,
  Eye,
  UserCheck,
  CheckCircle2,
  Sun,
  Moon,
  Users,
  Zap,
  Trophy,
  LogOut,
  User,
  Lock,
  LayoutDashboard,
  Sliders,
  ShieldAlert,
} from "lucide-react";

const solutionLinks = [
  {
    icon: Users,
    title: "For Athletes",
    desc: "Build your verified digital passport",
    href: "/athletes",
  },
  {
    icon: Building2,
    title: "For Academies",
    desc: "Manage & showcase your talent roster",
    href: "/academies",
  },
  {
    icon: UserCheck,
    title: "For Coaches",
    desc: "Scout & recruit verified prospects",
    href: "/scouts",
  },
  {
    icon: Eye,
    title: "Scouting Network",
    desc: "Global exposure & deal dispatch",
    href: "/scouts",
  },
];

const resourceLinks = [
  {
    icon: Shield,
    title: "Trust Ladder (L0–L2 available)",
    desc: "How manual review and unavailable tiers work",
    href: "/trust",
  },
  {
    icon: Lock,
    title: "KYC Document Vault",
    desc: "AES-256 encrypted identity vault",
    href: "/kyc",
  },
  {
    icon: Zap,
    title: "CV Combine Engine",
    desc: "Smartphone-based athletic proof",
    href: "/combine",
  },
  {
    icon: GraduationCap,
    title: "Scholarships & Trials",
    desc: "Eligibility-gated opportunities",
    href: "/scholarships",
  },
  {
    icon: Newspaper,
    title: "News & Insights",
    desc: "African basketball recruitment trends",
    href: "/news",
  },
];

const authenticatedLinks = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "CV Combine", href: "/combine", icon: Zap },
  { label: "Scouting Feed", href: "/athletes", icon: Eye },
  { label: "KYC Vault", href: "/kyc", icon: Lock },
  { label: "Opportunities", href: "/scholarships", icon: GraduationCap },
];

// Role label map for the single role badge
const ROLE_LABELS = {
  athlete: "Athlete",
  coach: "Coach",
  scout: "Scout",
  academy_admin: "Academy",
  platform_admin: "Admin",
};

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const dark = theme === "dark";

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobileOpen]);

  const headerBg = scrolled
    ? dark
      ? "border-white/10 bg-[#060D06]/95 backdrop-blur-xl h-16 shadow-lg shadow-black/40"
      : "border-black/10 bg-white/95 backdrop-blur-xl h-16 shadow-lg shadow-black/5"
    : dark
    ? "border-white/5 bg-[#060D06]/80 backdrop-blur-md h-20"
    : "border-transparent bg-transparent h-20";

  const textColor = dark ? "text-white/60" : "text-black/60";
  const textHover = dark ? "hover:text-white" : "hover:text-black";
  const dropdownBg = dark ? "bg-[#0b100e] border-white/10" : "bg-white border-black/10 shadow-2xl";
  const dropdownItemHover = dark ? "hover:bg-white/5" : "hover:bg-black/5";
  const logoText = dark ? "text-white" : "text-black";

  // User's single role label for the badge
  const userRole = user?.role || "athlete";
  const roleLabel = ROLE_LABELS[userRole] || userRole;

  return (
    <header className={`fixed inset-x-0 top-0 z-[999] transition-all duration-300 border-b ${headerBg}`}>
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">

        {/* LOGO */}
        <Link href="/" className="flex items-center gap-2.5 transition-transform hover:scale-[1.02] active:scale-95 shrink-0">
          <div className="relative h-8 w-8 lg:h-9 lg:w-9">
            <Image
              src="/logos/athlolink-icon.png"
              alt="AthloLink Logo"
              fill
              priority
              className="object-contain rounded-lg"
            />
          </div>
          <span className={`text-xl font-black tracking-tighter uppercase ${logoText}`}>
            Athlo<span className="text-[#1DB954]">Link</span>
          </span>
        </Link>

        {/* DESKTOP NAV: Scope toggles between Public and App-Focused */}
        {user ? (
          /* AUTHENTICATED APP-FOCUSED NAV */
          <nav className="hidden items-center gap-1.5 md:flex">
            {authenticatedLinks.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    isActive
                      ? "bg-[#1DB954]/15 text-[#1DB954] border border-[#1DB954]/30 shadow-sm"
                      : "text-white/60 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <Icon size={14} className={isActive ? "text-[#1DB954]" : "text-white/40"} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        ) : (
          /* PUBLIC MARKETING NAV */
          <nav className={`hidden items-center gap-8 text-[11px] font-bold uppercase tracking-[0.18em] ${textColor} lg:flex`}>
            {/* SOLUTIONS */}
            <div className="group relative py-6">
              <button className={`flex items-center gap-1.5 transition ${textHover}`}>
                Solutions
                <ChevronDown size={11} className="transition-transform duration-200 group-hover:rotate-180" />
              </button>
              <div className={`invisible absolute left-0 top-[100%] w-[310px] rounded-2xl border ${dropdownBg} p-2 opacity-0 shadow-2xl transition-all duration-200 group-hover:visible group-hover:opacity-100`}>
                {solutionLinks.map((item) => (
                  <a key={item.title} href={item.href} className={`flex gap-3 rounded-xl p-3 ${dropdownItemHover} transition`}>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1DB954]/10 text-[#1DB954]">
                      <item.icon size={17} />
                    </span>
                    <div>
                      <span className={`block text-[13px] font-bold normal-case ${dark ? "text-white" : "text-black"}`}>{item.title}</span>
                      <span className={`block text-[11px] normal-case font-medium ${dark ? "text-white/40" : "text-black/40"}`}>{item.desc}</span>
                    </div>
                  </a>
                ))}
              </div>
            </div>

            <Link href="/combine" className={`transition ${textHover}`}>CV Combine</Link>

            {/* RESOURCES */}
            <div className="group relative py-6">
              <button className={`flex items-center gap-1.5 transition ${textHover}`}>
                Resources
                <ChevronDown size={11} className="transition-transform duration-200 group-hover:rotate-180" />
              </button>
              <div className={`invisible absolute left-0 top-[100%] w-[310px] rounded-2xl border ${dropdownBg} p-2 opacity-0 shadow-2xl transition-all duration-200 group-hover:visible group-hover:opacity-100`}>
                {resourceLinks.map((item) => (
                  <a key={item.title} href={item.href} className={`flex gap-3 rounded-xl p-3 ${dropdownItemHover} transition`}>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1DB954]/10 text-[#1DB954]">
                      <item.icon size={17} />
                    </span>
                    <div>
                      <span className={`flex items-center gap-1.5 text-[13px] font-bold normal-case ${dark ? "text-white" : "text-black"}`}>
                        {item.title}
                        {item.title.includes("Trust") && <CheckCircle2 size={11} className="text-[#1DB954]" />}
                      </span>
                      <span className={`block text-[11px] normal-case font-medium ${dark ? "text-white/40" : "text-black/40"}`}>{item.desc}</span>
                    </div>
                  </a>
                ))}
              </div>
            </div>

            <Link href="/mission" className={`transition ${textHover}`}>Mission</Link>
            <Link href="/pricing" className={`transition ${textHover}`}>Pricing</Link>
          </nav>
        )}

        {/* RIGHT: SINGLE-SOURCE IDENTITY + COMPACT ROLE SWITCHER + THEME */}
        <div className="hidden items-center gap-3 lg:flex">
          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className={`flex h-8 w-8 items-center justify-center rounded-xl border transition-all ${
              dark
                ? "border-white/10 text-white/50 hover:text-white hover:border-white/20"
                : "border-black/10 text-black/50 hover:text-black hover:border-black/20"
            }`}
          >
            {dark ? <Sun size={14} /> : <Moon size={14} />}
          </button>

          {user ? (
            <div className="flex items-center gap-2.5">
              {/* ROLE BADGE — shows user's single assigned role */}
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg border border-[#1DB954]/30 bg-[#1DB954]/10 text-[#1DB954]">
                {roleLabel}
              </span>

              {/* SINGLE-SOURCE IDENTITY PILL */}
              <div className="flex items-center gap-2.5 px-3 py-1 rounded-full border border-white/10 bg-white/[0.02]">
                <div className="h-7 w-7 rounded-full bg-gradient-to-br from-[#1DB954] to-emerald-700 text-black font-black text-xs flex items-center justify-center shadow-sm shadow-[#1DB954]/20">
                  {user.full_name ? user.full_name.charAt(0).toUpperCase() : "U"}
                </div>
                <div className="text-left leading-tight">
                  <span className={`block text-xs font-bold ${dark ? "text-white" : "text-black"}`}>
                    {user.full_name || user.email}
                  </span>
                  <span className="block text-[9px] font-mono text-white/40">
                    ID: #{user.user_id ? user.user_id.slice(0, 8) : "00000000"}
                  </span>
                </div>
              </div>

              {/* LOGOUT BUTTON */}
              <button
                onClick={logout}
                title="Sign Out"
                className="p-2 rounded-xl border border-white/10 text-white/50 hover:text-red-400 hover:border-red-400/30 hover:bg-red-400/10 transition-all"
              >
                <LogOut size={14} />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link
                href="/login"
                className={`text-[11px] font-bold uppercase tracking-[0.2em] transition ${dark ? "text-white/50 hover:text-white" : "text-black/50 hover:text-black"}`}
              >
                Sign In
              </Link>

              <Link
                href="/signup"
                className="rounded-full bg-[#1DB954] px-5 py-2 text-[10px] font-black uppercase tracking-[0.2em] text-black hover:bg-[#17a34a] transition-all hover:shadow-[0_0_20px_rgba(29,185,84,0.35)] active:scale-95"
              >
                Get Verified
              </Link>
            </div>
          )}
        </div>

        {/* MOBILE: theme + hamburger */}
        <div className="flex items-center gap-3 lg:hidden">
          <button
            onClick={toggleTheme}
            className={`flex h-9 w-9 items-center justify-center rounded-full border ${dark ? "border-white/10 text-white/60" : "border-black/10 text-black/60"}`}
          >
            {dark ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className={`flex h-10 w-10 items-center justify-center rounded-xl border ${dark ? "border-white/10 text-white" : "border-black/10 text-black"}`}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* MOBILE MENU */}
      <div
        className={`fixed inset-0 top-16 overflow-y-auto transition-all duration-300 lg:hidden ${
          mobileOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        } ${dark ? "bg-[#060D06]" : "bg-white"}`}
      >
        <div className="flex flex-col gap-6 px-6 py-8">
          {user ? (
            <div className="space-y-4 pb-6 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-[#1DB954] text-black font-black text-sm flex items-center justify-center">
                  {user.full_name ? user.full_name.charAt(0).toUpperCase() : "U"}
                </div>
                <div>
                  <p className="text-sm font-bold text-white">{user.full_name}</p>
                  <p className="text-[11px] font-mono text-white/40">ID: #{user.user_id?.slice(0, 8)}</p>
                </div>
              </div>

              {/* Role badge only — no switcher */}
              <span className="inline-block text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg border border-[#1DB954]/30 bg-[#1DB954]/10 text-[#1DB954]">
                {roleLabel}
              </span>

              <div className="space-y-2 pt-2">
                {authenticatedLinks.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 py-2 text-sm font-bold text-white/80 hover:text-white"
                  >
                    <item.icon size={16} className="text-[#1DB954]" />
                    {item.label}
                  </Link>
                ))}
              </div>

              <button
                onClick={() => {
                  logout();
                  setMobileOpen(false);
                }}
                className="w-full mt-4 flex items-center justify-center gap-2 py-2.5 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 text-xs font-bold uppercase"
              >
                <LogOut size={14} /> Sign Out
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="block text-center py-2.5 rounded-xl border border-white/10 text-xs font-bold uppercase text-white"
              >
                Sign In
              </Link>
              <Link
                href="/signup"
                onClick={() => setMobileOpen(false)}
                className="block text-center py-2.5 rounded-xl bg-[#1DB954] text-black text-xs font-black uppercase"
              >
                Get Verified
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
