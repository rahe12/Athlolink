"use client";

import { useState } from "react";
import {
  Activity, Award, Bell, Building2, Calendar, ChevronDown,
  ClipboardList, CreditCard, Crosshair, Dumbbell, Eye, FileText, Gauge,
  GraduationCap, KeyRound, LayoutDashboard, Menu, MessageSquare,
  Search, ShieldAlert, ShieldCheck,
  Target, Trophy, User, Users, Video, X, Zap, LogOut, Settings,
} from "lucide-react";
import { useAuth } from "../AuthProvider";

const NAVIGATION = {
  athlete: [
    { title: "Home", items: [["overview", "Overview", LayoutDashboard]] },
    { title: "Profile & proof", items: [["passport", "My Profile", User], ["benchmarks", "Performance Metrics", Gauge], ["combine", "ProClips & Combine", Video], ["kyc", "Verification", ShieldCheck], ["stats", "Season Statistics", Activity]] },
    { title: "Recruiting", items: [["opportunities", "Opportunities", GraduationCap], ["applications", "Applications", ClipboardList], ["discover_scouts", "Discover Scouts", Search], ["discover_academies", "Discover Academies", Building2]] },
    { title: "Development", items: [["training", "Training & Goals", Target], ["achievements", "Achievements & Events", Award], ["shotchart", "Shot Chart", Crosshair]] },
    { title: "Account", items: [["settings", "Settings", Settings]] },
  ],
  scout: [
    { title: "Recruiting", items: [["pipeline", "Discover & Pipeline", ClipboardList], ["opportunities", "Opportunities", GraduationCap]] },
    { title: "Engagement", items: [["inquiries", "Inquiries", MessageSquare], ["messages", "Messages", MessageSquare]] },
    { title: "Account", items: [["settings", "Settings", Settings]] },
  ],
  academy_admin: [
    { title: "People", items: [["roster", "Athlete Roster", Users], ["coaches", "Coaching Staff", User]] },
    { title: "Network", items: [["discover_athletes", "Discover Athletes", Search], ["discover_scouts", "Discover Scouts", Building2], ["inbox", "Scout Engagement", MessageSquare], ["messages", "Messages", MessageSquare]] },
    { title: "Operations", items: [["trust", "Verification & Trust", ShieldCheck], ["metric_reviews", "Measurement Reviews", ClipboardList], ["opportunities", "Opportunities", GraduationCap], ["events", "Competition Schedule", Calendar], ["billing", "Academy Account", Building2]] },
    { title: "Engagement", items: [["messages", "Messages", MessageSquare]] },
    { title: "Account", items: [["settings", "Settings", Settings]] },
  ],
  coach: [
    { title: "Team", items: [["roster", "Athlete Roster", Users], ["readiness", "Player Readiness", Activity]] },
    { title: "Development", items: [["goals", "Development Goals", Target], ["sessions", "Training Sessions", Dumbbell], ["metric_reviews", "Measurement Reviews", ClipboardList]] },
    { title: "Scouting", items: [["scouting", "Opponent Scouting", Crosshair]] },
    { title: "Engagement", items: [["messages", "Messages", MessageSquare]] },
    { title: "Account", items: [["settings", "Settings", Settings]] },
  ],
  platform_admin: [
    { title: "Overview", items: [["overview", "Dashboard Overview", LayoutDashboard], ["analytics", "Analytics & Reports", Activity]] },
    { title: "Platform operations", items: [["users", "Users", Users], ["opportunities", "Opportunities", GraduationCap], ["entitlements", "Entitlements", KeyRound], ["financials", "Financials", CreditCard]] },
    { title: "Trust & integrity", items: [["kyc", "Verification Queue", ShieldCheck], ["metric_reviews", "Measurement Reviews", ClipboardList], ["fraud", "Moderation & Integrity", ShieldAlert], ["audit", "Audit Logs", FileText]] },
    { title: "Network", items: [["dispatch", "Scout Dispatches", MessageSquare], ["competitions", "Competitions", Trophy], ["messages", "Messages", MessageSquare]] },
    { title: "Account", items: [["settings", "Settings", Settings]] },
  ],
};

const ROLE_LABELS = {
  athlete: "Athlete", scout: "Scout", academy_admin: "Academy",
  coach: "Coach", platform_admin: "Platform Admin",
};

export default function DashboardLayout({
  children, role, roles = [], section, onSectionChange, onRoleChange,
  user, unreadCount = 0, onOpenNotifications,
  onOpenSearch, onRefresh, refreshing = false,
}) {
  const { logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const navigationGroups = NAVIGATION[role] || NAVIGATION.athlete;
  const initials = (user?.fullName || user?.full_name || user?.email || "A").trim().slice(0, 1).toUpperCase();

  const sidebar = (
    <div className="flex h-full flex-col bg-[#091522] text-white">
      <div className="flex h-[72px] items-center justify-between border-b border-white/[0.08] px-5">
        <a href="/dashboard" className="text-lg font-extrabold tracking-tight" aria-label="AthloLink dashboard home">
          Athlo<span className="text-[#13C978]">Link</span>
        </a>
        <button type="button" onClick={() => setMobileOpen(false)} className="rounded-lg p-2 text-white/60 hover:bg-white/10 lg:hidden" aria-label="Close navigation">
          <X size={18} />
        </button>
      </div>

      <div className="border-b border-white/[0.08] px-4 py-4">
        {roles.length > 1 ? (
          <label className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40">
            Workspace
            <span className="relative mt-2 block">
              <select value={role} onChange={(event) => onRoleChange?.(event.target.value)} className="w-full appearance-none rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2.5 pr-8 text-sm font-medium text-white outline-none focus:border-[#13C978]">
                {roles.map((item) => <option key={item} value={item} className="bg-[#091522]">{ROLE_LABELS[item] || item}</option>)}
              </select>
              <ChevronDown size={15} className="pointer-events-none absolute right-3 top-3 text-white/45" />
            </span>
          </label>
        ) : (
          <div className="flex items-center gap-3 rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#13C978]/10 text-[#13C978]"><ShieldCheck size={16} /></span>
            <span><span className="block text-[10px] uppercase tracking-wider text-white/40">Workspace</span><span className="text-sm font-semibold">{ROLE_LABELS[role] || role}</span></span>
          </div>
        )}
      </div>

      <nav aria-label={`${ROLE_LABELS[role] || "Dashboard"} navigation`} className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
        {navigationGroups.map((group) => (
          <div key={group.title}>
            <p className="mb-1.5 px-3 text-[9px] font-bold uppercase tracking-[0.18em] text-white/35">{group.title}</p>
            <div className="space-y-0.5">
              {group.items.map(([id, label, Icon]) => {
                const active = section === id;
                return (
                  <button key={id} type="button" onClick={() => { onSectionChange?.(id); setMobileOpen(false); }} aria-current={active ? "page" : undefined}
                    className={`group flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left text-[12px] font-medium transition ${active ? "border-[#13C978]/15 bg-[#13C978]/10 text-[#6FE0A4]" : "border-transparent text-white/60 hover:bg-white/[0.05] hover:text-white"}`}>
                    <Icon size={15} className={active ? "text-[#13C978]" : "text-white/35 group-hover:text-white/70"} />
                    <span className="truncate">{label}</span>
                    {active && <span className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-[#13C978] shadow-[0_0_8px_rgba(19,201,120,0.75)]" />}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/[0.08] p-3">
        <div className="flex items-center gap-3 rounded-lg bg-white/[0.035] p-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-[#13C978]/10 text-sm font-bold text-[#13C978]">
            {user?.avatarUrl || user?.avatar_url ? <img src={user.avatarUrl || user.avatar_url} alt="" className="h-full w-full object-cover" /> : initials}
          </span>
          <span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold text-white">{user?.fullName || user?.full_name || "AthloLink member"}</span><span className="block truncate text-[10px] text-white/40">{ROLE_LABELS[role] || role}</span></span>
          <button type="button" onClick={logout} aria-label="Sign out" title="Sign out" className="rounded-md p-2 text-white/40 hover:bg-white/10 hover:text-white"><LogOut size={15} /></button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#07111F] text-white lg:flex">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] border-r border-white/[0.08] lg:block">{sidebar}</aside>
      {mobileOpen && <button aria-label="Close navigation overlay" className="fixed inset-0 z-40 bg-black/60 lg:hidden" onClick={() => setMobileOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-50 w-[280px] transform border-r border-white/[0.08] transition-transform duration-200 lg:hidden ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}>{sidebar}</aside>

      <main className="min-w-0 flex-1 lg:ml-[248px]">
        <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#07111F]/95 backdrop-blur-xl">
          <div className="flex h-[68px] items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button type="button" onClick={() => setMobileOpen(true)} aria-label="Open navigation" className="rounded-lg border border-white/10 p-2 text-white/70 hover:bg-white/5 lg:hidden"><Menu size={18} /></button>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white/80">{ROLE_LABELS[role] || "AthloLink"} workspace</p>
              <p className="hidden truncate text-[10px] text-white/40 sm:block">Recruitment and development platform</p>
            </div>
            <button type="button" onClick={onOpenSearch} className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-white/55 hover:bg-white/[0.05] hover:text-white" aria-label="Open global search"><Search size={15} /><span className="hidden md:inline">Search</span><kbd className="hidden rounded border border-white/10 px-1.5 py-0.5 text-[9px] md:inline">⌘K</kbd></button>
            <button type="button" onClick={onOpenNotifications} aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`} className="relative rounded-lg border border-white/10 p-2 text-white/60 hover:bg-white/[0.05] hover:text-white"><Bell size={16} />{unreadCount > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#13C978] px-1 text-[9px] font-bold text-[#07111F]">{unreadCount > 9 ? "9+" : unreadCount}</span>}</button>
            <button type="button" onClick={onRefresh} disabled={refreshing} aria-label="Refresh dashboard" className="hidden rounded-lg border border-white/10 p-2 text-white/60 hover:bg-white/[0.05] hover:text-white disabled:opacity-40 sm:block"><Activity size={16} className={refreshing ? "animate-pulse text-[#13C978]" : ""} /></button>
            <div className="relative">
              <button type="button" onClick={() => setProfileOpen((open) => !open)} aria-expanded={profileOpen} aria-label="Open profile menu" className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-white/[0.06]">
                <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-[#13C978]/10 text-xs font-bold text-[#13C978]">{user?.avatarUrl || user?.avatar_url ? <img src={user.avatarUrl || user.avatar_url} alt="" className="h-full w-full object-cover" /> : initials}</span>
                <ChevronDown size={14} className="hidden text-white/45 sm:block" />
              </button>
              {profileOpen && <div role="menu" className="absolute right-0 top-12 w-48 rounded-xl border border-white/10 bg-[#0D1A29] p-1.5 shadow-xl">
                <div className="border-b border-white/[0.08] px-3 py-2"><p className="truncate text-xs font-semibold">{user?.fullName || user?.full_name || "AthloLink member"}</p><p className="truncate text-[10px] text-white/40">{user?.email || ""}</p></div>
                <button role="menuitem" type="button" onClick={() => { setProfileOpen(false); onSectionChange?.("settings"); }} className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-white/70 hover:bg-white/[0.06]"><Settings size={14} /> Settings</button>
                <button role="menuitem" type="button" onClick={logout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-white/70 hover:bg-white/[0.06]"><LogOut size={14} /> Sign out</button>
              </div>}
            </div>
          </div>
        </header>

        <div className="mx-auto w-full max-w-[1600px] px-4 pb-12 pt-6 sm:px-6 lg:px-8">
          {children}
        </div>
      </main>
    </div>
  );
}
