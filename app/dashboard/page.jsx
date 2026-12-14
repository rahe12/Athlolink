"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import PageShell from "../../components/PageShell";
import { useTheme } from "../../components/ThemeProvider";
import { useAuth } from "../../components/AuthProvider";
import AthleteDashboard from "../../components/dashboard/AthleteDashboard";
import ScoutDashboard from "../../components/dashboard/ScoutDashboard";
import AcademyDashboard from "../../components/dashboard/AcademyDashboard";
import CoachDashboard from "../../components/dashboard/CoachDashboard";
import PlatformAdminDashboard from "../../components/dashboard/PlatformAdminDashboard";
import ProfileImageUpload from "../../components/dashboard/ProfileImageUpload";
import ProfileDetailsEditor from "../../components/dashboard/ProfileDetailsEditor";
import GlobalNotificationCenter from "../../components/dashboard/GlobalNotificationCenter";
import CommandPalette from "../../components/dashboard/CommandPalette";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import AccountSettings from "../../components/dashboard/AccountSettings";
import MetricVerificationPanel from "../../components/dashboard/MetricVerificationPanel";
import MessagesInbox from "../../components/dashboard/MessagesInbox";
import {
  Loader2,
  RefreshCw,
  User,
  Shield,
  ShieldCheck,
  AlertCircle,
  Building2,
  Eye,
  Sliders,
  Sparkles,
  Zap,
  KeyRound,
  CheckCircle2,
  X,
  Compass,
  Bell,
  Search,
  Users,
  Dumbbell,
  ShieldAlert,
} from "lucide-react";

export default function DashboardPage() {
  const { theme } = useTheme();
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const dark = theme === "dark";

  const [stats, setStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [error, setError] = useState("");
  const [selectedRoleOverride, setSelectedRoleOverride] = useState(null);
  const [activeSection, setActiveSection] = useState("overview");
  const [showProfileEditor, setShowProfileEditor] = useState(false);

  // Notifications and Command Palette
  const [showNotifications, setShowNotifications] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);

  // Password change modal state
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  const cardBg = dark ? "bg-[#0F110F] border-white/10" : "bg-white border-black/8 shadow-sm";
  const headColor = dark ? "text-white" : "text-[#0A1A0A]";
  const subColor = dark ? "text-white/50" : "text-black/50";

  const effectiveRole = selectedRoleOverride || stats?.role || user?.role || "athlete";
  const defaultSection = {
    athlete: "overview", scout: "pipeline", academy_admin: "roster",
    coach: "roster", platform_admin: "overview",
  };

  useEffect(() => {
    setActiveSection(defaultSection[effectiveRole] || "overview");
  }, [effectiveRole]);

  const fetchStats = useCallback(async (targetRole = null) => {
    setLoadingStats(true);
    setError("");
    try {
      const roleParam = targetRole || selectedRoleOverride || user?.role || "athlete";
      const url = `/api/dashboard/stats?role=${encodeURIComponent(roleParam)}`;
      const res = await fetch(url);
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to load dashboard metrics");
      }
      const data = await res.json();
      setStats(data.stats);
      if (targetRole) {
        setSelectedRoleOverride(targetRole);
      }

      if (data.stats?.user?.mustChangePassword) {
        setShowPasswordModal(true);
      }
    } catch (err) {
      console.error("Dashboard error:", err);
      setError(err.message || "Failed to load dashboard data");
    } finally {
      setLoadingStats(false);
    }
  }, [user, selectedRoleOverride]);

  // Load stats once user authentication is ready
  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push("/login?redirect=/dashboard");
        return;
      }
      fetchStats();
    }
  }, [user, authLoading, router, fetchStats]);

  // Fetch unread notifications count
  useEffect(() => {
    fetch("/api/notifications")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.unreadCount !== undefined) {
          setUnreadNotificationsCount(data.unreadCount);
        }
      })
      .catch(() => {});
  }, []);

  // Listen for Ctrl+K / Cmd+K Command Palette shortcut
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setShowCommandPalette((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleChangePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");

    if (newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match.");
      return;
    }

    setChangingPassword(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update password");
      }
      setPasswordSuccess("Password updated successfully!");
      setTimeout(() => {
        setShowPasswordModal(false);
        setPasswordSuccess("");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        fetchStats();
      }, 1500);
    } catch (err) {
      setPasswordError(err.message || "An error occurred");
    } finally {
      setChangingPassword(false);
    }
  };

  const clearOptionalProfileDetails = async (fields) => {
    const response = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName: stats?.user?.fullName || user?.full_name, ...fields }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not clear profile details.");
    await fetchStats();
  };

  if (authLoading || (loadingStats && !stats)) {
    return (
      <PageShell dashboardMode>
        <div className="py-24 text-center">
          <Loader2 className="animate-spin mx-auto text-[#1DB954] mb-3" size={36} />
          <p className={`text-xs ${subColor}`}>Authenticating session and aggregating analytics...</p>
        </div>
      </PageShell>
    );
  }

  if (error) {
    return (
      <PageShell dashboardMode>
        <div className={`p-8 rounded-3xl border ${cardBg} max-w-lg mx-auto my-12 text-center`}>
          <AlertCircle className="mx-auto text-red-400 mb-3" size={36} />
          <h3 className={`text-lg font-bold mb-1 ${headColor}`}>Failed to Load Dashboard</h3>
          <p className={`text-xs mb-5 ${subColor}`}>{error}</p>
          <button
            onClick={() => fetchStats()}
            className="px-5 py-2.5 rounded-xl bg-[#1DB954] text-black text-xs font-bold uppercase tracking-wider hover:brightness-110 transition-all"
          >
            Retry Connection
          </button>
        </div>
      </PageShell>
    );
  }

  const availableRoles = stats?.roles || (user?.roles ? user.roles : [effectiveRole]);

  return (
    <PageShell dashboardMode>
      <DashboardLayout
        role={effectiveRole}
        roles={availableRoles}
        section={activeSection}
        onSectionChange={setActiveSection}
        onRoleChange={(role) => fetchStats(role)}
        user={stats?.user}
        unreadCount={unreadNotificationsCount}
        onOpenNotifications={() => setShowNotifications(true)}
        onOpenSearch={() => setShowCommandPalette(true)}
        onRefresh={() => fetchStats()}
        refreshing={loadingStats}
      >
      <div className="py-6 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
        {/* Security Alert if Password Change is Required */}
        {stats?.user?.mustChangePassword && !showPasswordModal && (
          <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <KeyRound className="text-amber-400 shrink-0" size={20} />
              <div>
                <p className="text-xs font-bold text-amber-300">Initial Password Change Required</p>
                <p className="text-[11px] text-white/60">Please set a permanent password for your administrator account.</p>
              </div>
            </div>
            <button
              onClick={() => setShowPasswordModal(true)}
              className="px-4 py-2 rounded-xl bg-amber-400 text-black text-xs font-black uppercase tracking-wider hover:brightness-110 shrink-0"
            >
              Update Password
            </button>
          </div>
        )}

        <ProfileDetailsEditor
          isOpen={showProfileEditor}
          onClose={() => setShowProfileEditor(false)}
          role={effectiveRole}
          user={stats?.user}
          athlete={stats?.athlete?.profile}
          organization={effectiveRole === 'academy_admin' ? stats?.academy?.organization : stats?.scout?.organization}
          dark={dark}
          onSaved={(data) => setStats((current) => ({
            ...current,
            user: { ...current?.user, fullName: data.fullName },
            ...(data.athleteProfile ? { athlete: { ...current?.athlete, profile: { ...current?.athlete?.profile, ...data.athleteProfile } } } : {}),
            ...(data.organization && effectiveRole === 'academy_admin' ? { academy: { ...current?.academy, organization: { ...current?.academy?.organization, ...data.organization } } } : {}),
            ...(data.organization && effectiveRole === 'scout' ? { scout: { ...current?.scout, organization: { ...current?.scout?.organization, ...data.organization } } } : {}),
          }))}
        />

        {/* Dynamic Role-Adaptive View */}
        <div className={`transition-opacity duration-200 ${loadingStats ? "opacity-60 pointer-events-none" : "opacity-100"}`}>
          {activeSection === "messages" ? (
            <MessagesInbox theme={theme} role={effectiveRole} />
          ) : activeSection === "metric_reviews" ? (
            <MetricVerificationPanel theme={theme} reviewer />
          ) : activeSection === "settings" ? (
            <AccountSettings
              role={effectiveRole}
              user={stats?.user}
              athlete={stats?.athlete?.profile}
              organization={effectiveRole === "academy_admin" ? stats?.academy?.organization : effectiveRole === "scout" ? stats?.scout?.organization : null}
              dark={dark}
              onEditProfile={() => setShowProfileEditor(true)}
              onAvatarUpload={<ProfileImageUpload kind="avatar" currentUrl={stats?.user?.avatarUrl} dark={dark} onUploaded={(url) => {
                setStats((current) => ({ ...current, user: { ...current?.user, avatarUrl: url } }));
                fetchStats();
              }} />}
              onOrganizationLogoUpload={effectiveRole === "academy_admin" || effectiveRole === "scout" ? <ProfileImageUpload kind="organization_logo" currentUrl={effectiveRole === "academy_admin" ? stats?.academy?.organization?.logo_url : stats?.scout?.organization?.logo_url} dark={dark} onUploaded={(url) => {
                const key = effectiveRole === "academy_admin" ? "academy" : "scout";
                setStats((current) => ({ ...current, [key]: { ...current?.[key], organization: { ...current?.[key]?.organization, logo_url: url } } }));
                fetchStats();
              }} /> : null}
              onClearDetails={clearOptionalProfileDetails}
              onChangePassword={() => setShowPasswordModal(true)}
            />
          ) : effectiveRole === "platform_admin" ? (
            <PlatformAdminDashboard stats={stats} theme={theme} onRefresh={() => fetchStats()} activeSection={activeSection} onSectionChange={setActiveSection} hideTabs />
          ) : effectiveRole === "scout" ? (
            <ScoutDashboard stats={stats} theme={theme} onRefresh={() => fetchStats()} activeSection={activeSection} onSectionChange={setActiveSection} hideTabs />
          ) : effectiveRole === "coach" ? (
            <CoachDashboard stats={stats} theme={theme} onRefresh={() => fetchStats()} activeSection={activeSection} onSectionChange={setActiveSection} hideTabs />
          ) : effectiveRole === "academy_admin" ? (
            <AcademyDashboard stats={stats} theme={theme} onRefresh={() => fetchStats()} activeSection={activeSection} onSectionChange={setActiveSection} hideTabs />
          ) : (
            <AthleteDashboard stats={stats} theme={theme} onRefresh={() => fetchStats()} activeSection={activeSection} onSectionChange={setActiveSection} onEditProfile={() => setShowProfileEditor(true)} hideTabs />
          )}
        </div>
      </div>

      {/* Global Slide-Over Notification Center */}
      <GlobalNotificationCenter
        isOpen={showNotifications}
        onClose={() => setShowNotifications(false)}
        theme={theme}
      />

      {/* Keyboard Command Palette */}
      <CommandPalette
        isOpen={showCommandPalette}
        onClose={() => setShowCommandPalette(false)}
        onNavigate={setActiveSection}
      />

      {/* Password Change Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className={`p-6 sm:p-8 rounded-3xl border ${cardBg} max-w-md w-full relative shadow-2xl`}>
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <KeyRound className="text-[#1DB954]" size={20} />
                <h3 className={`text-base font-black ${headColor}`}>{stats?.user?.mustChangePassword ? "Set Permanent Password" : "Change Password"}</h3>
              </div>
              <button
                onClick={() => setShowPasswordModal(false)}
                className="text-white/40 hover:text-white p-1 rounded-lg"
              >
                <X size={18} />
              </button>
            </div>

            <p className={`text-xs ${subColor} mb-5`}>
              {stats?.user?.mustChangePassword ? "Set a strong, permanent password for your AthloLink account. It must be at least 8 characters." : "Enter your current password and choose a new password with at least 8 characters."}
            </p>

            <form onSubmit={handleChangePasswordSubmit} className="space-y-4">
              <div>
                <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1.5 ${subColor}`}>
                  Current / Temporary Password
                </label>
                <input
                  type="password"
                  required={!stats?.user?.mustChangePassword}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder={stats?.user?.mustChangePassword ? "Enter current password if set" : "Enter current password"}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs outline-none focus:border-[#1DB954] transition-colors ${
                    dark ? "bg-white/5 border-white/10 text-white placeholder-white/30" : "bg-white border-black/10 text-black placeholder-black/30"
                  }`}
                />
              </div>

              <div>
                <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1.5 ${subColor}`}>
                  New Permanent Password
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs outline-none focus:border-[#1DB954] transition-colors ${
                    dark ? "bg-white/5 border-white/10 text-white placeholder-white/30" : "bg-white border-black/10 text-black placeholder-black/30"
                  }`}
                />
              </div>

              <div>
                <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1.5 ${subColor}`}>
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs outline-none focus:border-[#1DB954] transition-colors ${
                    dark ? "bg-white/5 border-white/10 text-white placeholder-white/30" : "bg-white border-black/10 text-black placeholder-black/30"
                  }`}
                />
              </div>

              {passwordError && (
                <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400 text-xs">
                  {passwordError}
                </div>
              )}

              {passwordSuccess && (
                <div className="p-3 rounded-xl bg-[#1DB954]/15 border border-[#1DB954]/30 text-[#1DB954] text-xs flex items-center gap-2">
                  <CheckCircle2 size={14} /> {passwordSuccess}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPasswordModal(false)}
                  className={`px-4 py-2.5 rounded-xl border border-white/10 hover:bg-white/5 text-xs font-bold ${headColor}`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={changingPassword}
                  className="px-5 py-2.5 rounded-xl bg-[#1DB954] text-black text-xs font-black uppercase tracking-wider hover:brightness-110 transition-all flex items-center gap-2"
                >
                  {changingPassword ? <Loader2 size={14} className="animate-spin" /> : null}
                  Save Permanent Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </DashboardLayout>
    </PageShell>
  );
}
