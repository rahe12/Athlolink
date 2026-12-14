"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  ShieldAlert,
  Users,
  Lock,
  Building2,
  FileText,
  Eye,
  CheckCircle2,
  XCircle,
  ExternalLink,
  ArrowRight,
  Activity,
  KeyRound,
  ShieldCheck,
  RefreshCw,
  Search,
  Filter,
  UserX,
  UserCheck,
  Trophy,
  Calendar,
  Settings,
  HelpCircle,
  SlidersHorizontal,
  ChevronDown,
  AlertTriangle,
  Award,
  CreditCard,
  Mail,
  Send,
  Plus,
  Loader2,
  DollarSign,
  AlertOctagon,
  Sparkles,
  Check,
  X,
  Trash2,
  Edit3,
  UserPlus,
  ShieldOff,
  Globe,
  GraduationCap,
} from "lucide-react";
import OpportunityManager from "./OpportunityManager";

export default function PlatformAdminDashboard({ stats, theme, onRefresh, activeSection, onSectionChange, hideTabs = false }) {
  const dark = theme === "dark";
  const [activeTab, setActiveTabState] = useState("overview"); // 'overview' | 'users' | 'entitlements' | 'financials' | 'kyc' | 'fraud' | 'dispatch' | 'competitions' | 'audit'
  const setActiveTab = (section) => {
    setActiveTabState(section);
    onSectionChange?.(section);
  };
  useEffect(() => {
    if (["overview", "users", "opportunities", "entitlements", "financials", "kyc", "fraud", "analytics", "dispatch", "competitions", "audit"].includes(activeSection)) setActiveTabState(activeSection);
  }, [activeSection]);

  // Admin Data from Props
  const adminData = stats?.platformAdmin || {};
  const totalUsers = adminData.totalUsers ?? 0;
  const totalAthletes = adminData.totalAthletes ?? 0;
  const pendingKycCount = adminData.pendingKycCount || 0;
  const totalOrgs = adminData.totalOrgs ?? 0;
  const pendingDocs = adminData.pendingDocuments || [];
  const auditLogs = adminData.recentAuditLogs || [];
  const competitions = adminData.competitions || [];
  const financials = adminData.financials || { currencies: [], transactions: [] };
  const emailDispatches = adminData.emailDispatches || [];
  const entitlements = adminData.entitlements || [];
  const analytics = adminData.analytics || { activeOpportunities: 0, totalApplications: 0, userGrowthByMonth: [], usersByCountry: [], applicationsByMonth: [] };

  // Users State (loaded on demand)
  const [usersList, setUsersList] = useState([]);
  const [userMetrics, setUserMetrics] = useState(null);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userFilterRole, setUserFilterRole] = useState("all");
  const [userFilterStatus, setUserFilterStatus] = useState("all");
  const [userSearch, setUserSearch] = useState("");
  const [actionLoading, setActionLoading] = useState(null);
  const [userActionMessage, setUserActionMessage] = useState("");
  const [kycActionLoading, setKycActionLoading] = useState(null);
  const [kycMessage, setKycMessage] = useState("");
  const [ocrFieldsByDoc, setOcrFieldsByDoc] = useState({});
  const [ocrLoadingId, setOcrLoadingId] = useState(null);

  // Create User Modal
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserName, setNewUserName] = useState("");
  const [newUserRole, setNewUserRole] = useState("athlete");
  const [newUserCountry, setNewUserCountry] = useState("RW");
  const [creatingUser, setCreatingUser] = useState(false);
  const [createUserResult, setCreateUserResult] = useState(null);
  const [createUserError, setCreateUserError] = useState("");

  // Edit User Modal
  const [showEditUserModal, setShowEditUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [editFullName, setEditFullName] = useState("");
  const [editCountryCode, setEditCountryCode] = useState("");
  const [editNewRole, setEditNewRole] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState("");

  // VIP Entitlement Grant Modal
  const [showGrantModal, setShowGrantModal] = useState(false);
  const [targetUserId, setTargetUserId] = useState("");
  const [selectedPlan, setSelectedPlan] = useState("scout_pro");
  const [grantReason, setGrantReason] = useState("");
  const [grantingEntitlement, setGrantingEntitlement] = useState(false);

  // Email Digest Dispatch Modal
  const [showDispatchModal, setShowDispatchModal] = useState(false);
  const [dispatchEmail, setDispatchEmail] = useState("");
  const [dispatchSubject, setDispatchSubject] = useState("AthloLink Weekly Talent Digest: Top U18 Prospects");
  const [dispatchSummary, setDispatchSummary] = useState("A curated athlete profile for your recruiting review.");
  const [dispatchingEmail, setDispatchingEmail] = useState(false);
  const [availableAthletes, setAvailableAthletes] = useState([]);
  const [selectedAthleteId, setSelectedAthleteId] = useState("");
  const [dispatchError, setDispatchError] = useState("");

  useEffect(() => {
    if (!showDispatchModal) return;
    fetch('/api/athletes?limit=100')
      .then((res) => res.ok ? res.json() : Promise.reject(new Error('Could not load athletes')))
      .then((data) => setAvailableAthletes(data.athletes || []))
      .catch(() => setDispatchError('Athlete list could not be loaded. Close and reopen this form to retry.'));
  }, [showDispatchModal]);

  const cardBg = dark ? "bg-[#0F110F] border-white/10" : "bg-white border-black/8 shadow-sm";
  const innerCard = dark ? "bg-white/[0.03] border-white/8" : "bg-black/[0.02] border-black/8";
  const headColor = dark ? "text-white" : "text-[#0A1A0A]";
  const subColor = dark ? "text-white/50" : "text-black/50";
  const inputBg = dark ? "bg-white/5 border-white/10 text-white placeholder-white/30" : "bg-white border-black/10 text-black placeholder-black/30";

  // Fetch users when switching to the users tab
  const fetchUsers = async () => {
    setLoadingUsers(true);
    try {
      const res = await fetch(
        `/api/admin/users?role=${userFilterRole}&status=${userFilterStatus}&q=${encodeURIComponent(userSearch)}`
      );
      const data = await res.json();
      if (res.ok) {
        setUsersList(data.users || []);
        setUserMetrics(data.metrics || null);
      }
    } catch (err) {
      console.error("Failed to load admin users:", err);
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    if (activeTab === "users") {
      fetchUsers();
    }
  }, [activeTab, userFilterRole, userFilterStatus, userSearch]);

  // ── Create User ──────────────────────────────────────────────────────────
  const handleCreateUser = async (e) => {
    e.preventDefault();
    setCreatingUser(true);
    setCreateUserError("");
    setCreateUserResult(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: newUserEmail,
          fullName: newUserName,
          role: newUserRole,
          countryCode: newUserCountry,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create user.");
      setCreateUserResult(data);
      fetchUsers();
    } catch (err) {
      setCreateUserError(err.message);
    } finally {
      setCreatingUser(false);
    }
  };

  const closeCreateUserModal = () => {
    setShowCreateUserModal(false);
    setCreateUserResult(null);
    setCreateUserError("");
    setNewUserEmail("");
    setNewUserName("");
    setNewUserRole("athlete");
    setNewUserCountry("RW");
  };

  // ── Toggle Suspend / Activate ─────────────────────────────────────────────
  const handleToggleActive = async (userId) => {
    setActionLoading(userId + "_toggle");
    setUserActionMessage("");
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUserId: userId, action: "toggle_active" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed.");
      setUserActionMessage(data.message || "Status updated.");
      fetchUsers();
    } catch (err) {
      setUserActionMessage(err.message);
    } finally {
      setActionLoading(null);
    }
  };

  // ── Delete User ──────────────────────────────────────────────────────────
  const handleDeleteUser = async (userId, name) => {
    if (!window.confirm(`Permanently delete account for "${name}"? This cannot be undone.`)) return;
    setActionLoading(userId + "_delete");
    setUserActionMessage("");
    try {
      const res = await fetch(`/api/admin/users?userId=${encodeURIComponent(userId)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed.");
      setUserActionMessage("Account deleted.");
      fetchUsers();
    } catch (err) {
      setUserActionMessage(err.message);
    } finally {
      setActionLoading(null);
    }
  };

  // ── Open / Save Edit User ─────────────────────────────────────────────────
  const openEditUser = (u) => {
    setEditingUser(u);
    setEditFullName(u.full_name);
    setEditCountryCode(u.country_code || "");
    setEditNewRole(u.role);
    setEditError("");
    setShowEditUserModal(true);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSavingEdit(true);
    setEditError("");
    try {
      // Update profile (name + country)
      const r1 = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetUserId: editingUser.user_id,
          action: "update_profile",
          fullName: editFullName,
          countryCode: editCountryCode,
        }),
      });
      const d1 = await r1.json();
      if (!r1.ok) throw new Error(d1.error || "Profile update failed.");

      // Assign new primary role if changed
      if (editNewRole && editNewRole !== editingUser.role) {
        const r2 = await fetch("/api/admin/users", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            targetUserId: editingUser.user_id,
            action: "assign_role",
            newRole: editNewRole,
          }),
        });
        const d2 = await r2.json();
        if (!r2.ok) throw new Error(d2.error || "Role update failed.");
      }

      setShowEditUserModal(false);
      setEditingUser(null);
      setUserActionMessage("User updated successfully.");
      fetchUsers();
    } catch (err) {
      setEditError(err.message);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleGrantPlan = async (e) => {
    e.preventDefault();
    if (!targetUserId) return;
    setGrantingEntitlement(true);
    try {
      const res = await fetch("/api/admin/entitlements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetUserId,
          plan: selectedPlan,
          grantReason: grantReason || "Granted from Platform Admin Workspace",
        }),
      });
      if (res.ok) {
        setShowGrantModal(false);
        setTargetUserId("");
        setGrantReason("");
        if (onRefresh) onRefresh();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setGrantingEntitlement(false);
    }
  };

  const handleDispatchDigest = async (e) => {
    e.preventDefault();
    if (!dispatchEmail || !selectedAthleteId) return;
    setDispatchingEmail(true);
    setDispatchError("");
    try {
      const res = await fetch("/api/admin/email-dispatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientEmail: dispatchEmail,
          emailSubject: dispatchSubject,
          aiScoutingSummary: dispatchSummary,
          athleteIds: [selectedAthleteId],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Dispatch failed.');
      if (res.ok) {
        setShowDispatchModal(false);
        setDispatchEmail("");
        setSelectedAthleteId("");
        if (onRefresh) onRefresh();
      }
    } catch (e) {
      setDispatchError(e.message || 'Dispatch failed. Please try again.');
    } finally {
      setDispatchingEmail(false);
    }
  };

  const reviewKyc = async (document, decision) => {
    const notes = window.prompt(`${decision === 'verified' ? 'Review notes' : decision === 'rejected' ? 'Reason for rejection' : 'Follow-up required'} (at least 5 characters):`, '');
    if (!notes || notes.trim().length < 5) return;
    let passportExpiryYear;
    if (decision === 'verified' && document.doc_type === 'passport') {
      const enteredYear = window.prompt('Enter the passport expiry year to verify:', '');
      passportExpiryYear = Number(enteredYear);
      if (!Number.isInteger(passportExpiryYear) || passportExpiryYear < new Date().getFullYear()) return;
    }
    const documentId = document.kyc_doc_id;
    setKycActionLoading(documentId);
    setKycMessage("");
    try {
      const response = await fetch(`/api/kyc/${documentId}/verify`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, notes: notes.trim(), passportExpiryYear }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not update KYC status.');
      setKycMessage(`Document marked ${decision}.`);
      onRefresh?.();
    } catch (error) {
      setKycMessage(error.message || 'Could not update KYC status.');
    } finally {
      setKycActionLoading(null);
    }
  };

  const loadKycOcr = async (documentId) => {
    if (ocrFieldsByDoc[documentId]) {
      setOcrFieldsByDoc((current) => ({ ...current, [documentId]: null }));
      return;
    }
    setOcrLoadingId(documentId);
    try {
      const response = await fetch(`/api/kyc/${documentId}/ocr`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not read OCR results.');
      setOcrFieldsByDoc((current) => ({ ...current, [documentId]: data.fields || {} }));
    } catch (error) {
      setKycMessage(error.message);
    } finally {
      setOcrLoadingId(null);
    }
  };

  const tabs = [
    { id: "overview", label: "Executive Overview", icon: Activity },
    { id: "users", label: "User Governance", icon: Users, count: totalUsers },
    { id: "opportunities", label: "Opportunity Management", icon: GraduationCap },
    { id: "entitlements", label: "Entitlements & VIP", icon: KeyRound, count: entitlements.length },
    { id: "financials", label: "Multi-Currency Revenue", icon: CreditCard },
    { id: "kyc", label: "KYC Compliance Queue", icon: ShieldCheck, count: pendingKycCount },
    { id: "fraud", label: "Fraud & Integrity", icon: AlertOctagon },
    { id: "analytics", label: "Platform Analytics", icon: Activity },
    { id: "dispatch", label: "Scout Digest Records", icon: Mail, count: emailDispatches.length },
    { id: "competitions", label: "Competitions", icon: Trophy, count: competitions.length },
    { id: "audit", label: "Audit Logs", icon: FileText, count: auditLogs.length },
  ];

  return (
    <div className="space-y-6">
      {/* 1. HERO ADMIN BANNER & CORE PLATFORM KPIS */}
      <div className={`p-6 sm:p-8 rounded-3xl border ${cardBg}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-white/8">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-2 rounded-xl bg-red-500/15 text-red-400">
                <ShieldAlert size={18} />
              </span>
              <h2 className={`text-xl font-black ${headColor}`}>Platform Administrator Console</h2>
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-red-500/20 text-red-400 border border-red-500/30">
                Administrator workspace
              </span>
            </div>
            <p className={`text-xs ${subColor}`}>
              Enterprise security auditing, KYC passport verification, subscription entitlements, and mobile money revenue.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowGrantModal(true)}
              className="px-4 py-2 rounded-xl bg-[#1DB954] text-black text-xs font-black uppercase tracking-wider hover:brightness-110 flex items-center gap-1.5 shadow"
            >
              <KeyRound size={14} /> Grant VIP Plan
            </button>
            <button
              onClick={() => setShowDispatchModal(true)}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-black uppercase tracking-wider flex items-center gap-1.5 border border-white/10"
            >
              <Mail size={14} className="text-[#1DB954]" /> Dispatch Digest
            </button>
          </div>
        </div>

        {/* Global KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className={`p-4 rounded-2xl border ${innerCard}`}>
            <span className={`text-[10px] uppercase font-bold tracking-wider ${subColor}`}>Total Platform Users</span>
            <p className={`text-2xl font-black mt-1 ${headColor}`}>{totalUsers}</p>
            <span className="text-[10px] text-white/45">Registered accounts</span>
          </div>

          <div className={`p-4 rounded-2xl border ${innerCard}`}>
            <span className={`text-[10px] uppercase font-bold tracking-wider ${subColor}`}>Athletes Enrolled</span>
            <p className={`text-2xl font-black mt-1 ${headColor}`}>{totalAthletes}</p>
            <span className="text-[10px] text-blue-400">Digital Passports</span>
          </div>

          <div className={`p-4 rounded-2xl border ${innerCard}`}>
            <span className={`text-[10px] uppercase font-bold tracking-wider ${subColor}`}>Pending KYC Audits</span>
            <p className={`text-2xl font-black mt-1 text-amber-300`}>{pendingKycCount}</p>
            <span className="text-[10px] text-amber-300">Action Required</span>
          </div>

          <div className={`p-4 rounded-2xl border ${innerCard}`}>
            <span className={`text-[10px] uppercase font-bold tracking-wider ${subColor}`}>Organizations</span>
            <p className={`text-2xl font-black mt-1 ${headColor}`}>{totalOrgs}</p>
            <span className="text-[10px] text-purple-400">Across the platform</span>
          </div>

          <div className={`p-4 rounded-2xl border ${innerCard}`}>
            <span className={`text-[10px] uppercase font-bold tracking-wider ${subColor}`}>Entitlements listed</span>
            <p className={`text-2xl font-black mt-1 ${headColor}`}>{entitlements.length}</p>
            <span className="text-[10px] text-[#1DB954]">Entitlements Live</span>
          </div>
        </div>
      </div>

      {/* 2. SUB-WORKSPACE NAVIGATION TABS */}
      {!hideTabs && <div className="flex items-center gap-1.5 sm:gap-2 border-b border-white/8 pb-2 overflow-x-auto no-scrollbar scroll-smooth w-full">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 whitespace-nowrap shrink-0 transition-all ${
                isActive
                  ? "bg-[#1DB954] text-black shadow-md shadow-[#1DB954]/20"
                  : "border border-white/10 text-white/70 hover:bg-white/5"
              }`}
            >
              <Icon size={14} />
              {tab.label}
              {tab.count !== undefined && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                    isActive ? "bg-black/20 text-black" : "bg-white/10 text-white/60"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>}

      {/* TAB 1: EXECUTIVE OVERVIEW */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Multi-Currency Revenue Snapshot */}
            <div className="lg:col-span-7">
              <div className={`p-6 sm:p-7 rounded-3xl border ${cardBg} space-y-4`}>
                <div className="flex items-center justify-between pb-3 border-b border-white/8">
                  <div className="flex items-center gap-2">
                    <CreditCard size={18} className="text-[#1DB954]" />
                    <h3 className={`text-sm font-black uppercase ${headColor}`}>Multi-Currency Revenue Summary</h3>
                  </div>
                  <span className="text-[10px] font-mono text-[#1DB954] bg-[#1DB954]/10 px-2.5 py-0.5 rounded-full border border-[#1DB954]/30">
                    Neon DB Transactions
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  {financials.currencies.map((curr) => (
                    <div key={curr.currency} className={`p-4 rounded-2xl border ${innerCard}`}>
                      <span className="text-[10px] uppercase font-bold text-white/40 block">{curr.currency} Total</span>
                      <p className="text-xl font-black text-white mt-1">
                        {parseFloat(curr.total_amount).toLocaleString()}
                      </p>
                      <span className="text-[10px] font-mono text-[#1DB954] block mt-0.5">
                        {curr.tx_count} Transactions
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Compliance & KYC Queue Quick View */}
            <div className="lg:col-span-5">
              <div className={`p-6 sm:p-7 rounded-3xl border ${cardBg} space-y-3`}>
                <div className="flex items-center justify-between pb-3 border-b border-white/8">
                  <div className="flex items-center gap-2">
                    <ShieldCheck size={18} className="text-amber-400" />
                    <h3 className={`text-sm font-black uppercase ${headColor}`}>Compliance Audit Status</h3>
                  </div>
                  <button onClick={() => setActiveTab("kyc")} className="text-xs text-[#1DB954] font-bold hover:underline">
                    View All ({pendingDocs.length})
                  </button>
                </div>

                <div className="space-y-2.5">
                  {pendingDocs.slice(0, 3).map((doc) => (
                    <div key={doc.kyc_doc_id} className={`p-3 rounded-xl border ${innerCard} flex items-center justify-between text-xs`}>
                      <div>
                        <span className="font-bold text-white block">{doc.athlete_name}</span>
                        <span className="text-[10px] text-white/40 uppercase font-mono">{doc.doc_type?.replace(/_/g, " ")}</span>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-400/10 text-amber-300 border border-amber-400/20">
                        {doc.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: USER GOVERNANCE */}
      {activeTab === "users" && (
        <div className={`p-6 sm:p-7 rounded-3xl border ${cardBg} space-y-5`}>
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/8">
            <div>
              <h3 className={`text-base font-black uppercase ${headColor}`}>Platform User Accounts &amp; Roles</h3>
              <p className={`text-xs mt-0.5 ${subColor}`}>Manage accounts, roles, and access status across the platform.</p>
            </div>
            <button
              onClick={() => { setShowCreateUserModal(true); setCreateUserResult(null); setCreateUserError(""); }}
              className="px-4 py-2 rounded-xl bg-[#1DB954] text-black text-xs font-black uppercase tracking-wider hover:brightness-110 flex items-center gap-1.5 shadow shrink-0"
            >
              <UserPlus size={14} /> Create Account
            </button>
          </div>

          {/* Metrics Bar */}
          {userMetrics && (
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {[
                { label: "Total", val: userMetrics.total_users, color: "text-white" },
                { label: "Athletes", val: userMetrics.total_athletes, color: "text-blue-400" },
                { label: "Coaches", val: userMetrics.total_coaches, color: "text-purple-400" },
                { label: "Scouts", val: userMetrics.total_scouts, color: "text-amber-400" },
                { label: "Academies", val: userMetrics.total_academies, color: "text-[#1DB954]" },
                { label: "Suspended", val: userMetrics.total_suspended, color: "text-red-400" },
              ].map(({ label, val, color }) => (
                <div key={label} className={`p-3 rounded-2xl border ${innerCard} text-center`}>
                  <p className={`text-lg font-black ${color}`}>{val ?? 0}</p>
                  <span className={`text-[10px] uppercase font-bold ${subColor}`}>{label}</span>
                </div>
              ))}
            </div>
          )}

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs ${inputBg} flex-1 min-w-[180px]`}>
              <Search size={13} className="opacity-40 shrink-0" />
              <input
                type="text"
                placeholder="Search by name or email…"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="bg-transparent outline-none w-full"
              />
            </div>
            <select
              value={userFilterRole}
              onChange={(e) => setUserFilterRole(e.target.value)}
              className={`px-3 py-1.5 rounded-xl text-xs border outline-none font-bold ${inputBg}`}
            >
              <option value="all">All Roles</option>
              <option value="athlete">Athlete</option>
              <option value="scout">Scout</option>
              <option value="coach">Coach</option>
              <option value="academy_admin">Academy Admin</option>
              <option value="platform_admin">Platform Admin</option>
            </select>
            <select
              value={userFilterStatus}
              onChange={(e) => setUserFilterStatus(e.target.value)}
              className={`px-3 py-1.5 rounded-xl text-xs border outline-none font-bold ${inputBg}`}
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
            <button
              onClick={fetchUsers}
              className={`p-2 rounded-xl border ${inputBg} hover:opacity-80`}
              title="Refresh"
            >
              <RefreshCw size={13} />
            </button>
          </div>

          {/* Action feedback */}
          {userActionMessage && (
            <p role="status" className="rounded-xl border border-white/10 px-4 py-2.5 text-xs text-white/80 bg-white/5">
              {userActionMessage}
            </p>
          )}

          {/* Table */}
          <div className="overflow-x-auto">
            {loadingUsers ? (
              <div className="flex items-center justify-center py-12 gap-2 text-white/40 text-xs">
                <Loader2 size={16} className="animate-spin" /> Loading accounts…
              </div>
            ) : usersList.length === 0 ? (
              <div className={`rounded-2xl border p-8 text-center ${innerCard} ${subColor}`}>
                <Users size={28} className="mx-auto mb-2 opacity-30" />
                <p className="text-sm font-bold">No accounts match your filters.</p>
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-white/50 uppercase font-mono text-[10px]">
                    <th className="pb-3">User</th>
                    <th className="pb-3">Primary Role</th>
                    <th className="pb-3">All Roles</th>
                    <th className="pb-3">Country</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {usersList.map((u) => {
                    const isTogglingThis = actionLoading === u.user_id + "_toggle";
                    const isDeletingThis = actionLoading === u.user_id + "_delete";
                    return (
                      <tr key={u.user_id} className="hover:bg-white/[0.02] group">
                        <td className="py-3 pr-4">
                          <div className="font-bold text-white">{u.full_name}</div>
                          <span className="text-[10px] text-white/40 font-mono">{u.email}</span>
                          {u.organization_name && (
                            <span className="text-[10px] text-purple-400 block mt-0.5">{u.organization_name}</span>
                          )}
                        </td>
                        <td className="py-3 pr-3">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-white/10 text-white">
                            {u.role}
                          </span>
                        </td>
                        <td className="py-3 pr-3">
                          <div className="flex flex-wrap gap-1">
                            {u.roles?.map((r) => (
                              <span key={r} className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/5 text-white/60 border border-white/5">
                                {r}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="py-3 pr-3">
                          <span className="text-white/70 font-mono flex items-center gap-1">
                            <Globe size={10} className="opacity-40" />
                            {u.country_code || "—"}
                          </span>
                        </td>
                        <td className="py-3 pr-3">
                          {u.is_active ? (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#1DB954]/15 text-[#1DB954] border border-[#1DB954]/30">
                              Active
                            </span>
                          ) : (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-red-500/15 text-red-400 border border-red-500/30">
                              Suspended
                            </span>
                          )}
                        </td>
                        <td className="py-3 text-right">
                          <div className="flex items-center justify-end gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                            {/* Edit */}
                            <button
                              onClick={() => openEditUser(u)}
                              className="p-1.5 rounded-lg border border-white/10 hover:bg-white/10 text-white/60 hover:text-white"
                              title="Edit user"
                            >
                              <Edit3 size={12} />
                            </button>
                            {/* Suspend / Activate */}
                            <button
                              onClick={() => handleToggleActive(u.user_id)}
                              disabled={!!actionLoading}
                              className={`p-1.5 rounded-lg border border-white/10 hover:bg-white/10 ${
                                u.is_active ? "text-amber-400 hover:text-amber-300" : "text-[#1DB954] hover:text-green-300"
                              } disabled:opacity-40`}
                              title={u.is_active ? "Suspend account" : "Activate account"}
                            >
                              {isTogglingThis ? <Loader2 size={12} className="animate-spin" /> : u.is_active ? <ShieldOff size={12} /> : <UserCheck size={12} />}
                            </button>
                            {/* Delete */}
                            <button
                              onClick={() => handleDeleteUser(u.user_id, u.full_name)}
                              disabled={!!actionLoading}
                              className="p-1.5 rounded-lg border border-red-500/20 hover:bg-red-500/10 text-red-400 hover:text-red-300 disabled:opacity-40"
                              title="Delete account"
                            >
                              {isDeletingThis ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
          <p className={`text-[10px] font-mono ${subColor}`}>
            Showing {usersList.length} account{usersList.length !== 1 ? "s" : ""} (max 200 per query).
          </p>
        </div>
      )}

      {/* TAB 3: ENTITLEMENTS & VIP OVERRIDES */}
      {activeTab === "opportunities" && (
        <OpportunityManager role="platform_admin" userId={stats?.user?.userId} country={stats?.user?.countryCode} />
      )}

      {activeTab === "entitlements" && (
        <div className={`p-6 sm:p-7 rounded-3xl border ${cardBg} space-y-4`}>
          <div className="flex items-center justify-between pb-4 border-b border-white/8">
            <div>
              <h3 className={`text-base font-black uppercase ${headColor}`}>Active Entitlements &amp; VIP Comp Grants</h3>
              <p className={`text-xs ${subColor}`}>Enterprise subscription engine controlling feature access.</p>
            </div>
            <button
              onClick={() => setShowGrantModal(true)}
              className="px-4 py-2 rounded-xl bg-[#1DB954] text-black text-xs font-black uppercase tracking-wider hover:brightness-110 flex items-center gap-1.5 shadow"
            >
              <Plus size={14} /> Grant Plan
            </button>
          </div>

          <div className="divide-y divide-white/5">
            {entitlements.map((e) => (
              <div key={e.entitlement_id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-xs">{e.user_name}</span>
                    <span className="text-[10px] text-white/40 font-mono">({e.user_email})</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-[#1DB954]/20 text-[#1DB954]">
                      {e.plan?.replace(/_/g, " ")}
                    </span>
                  </div>
                  <p className={`text-[11px] ${subColor}`}>
                    Reason: {e.grant_reason || "VIP Comp Grant"} • Starts: {new Date(e.starts_at).toLocaleDateString()}
                  </p>
                </div>

                <span className="px-3 py-1 rounded-full text-[10px] font-mono font-bold bg-[#1DB954]/10 text-[#1DB954] border border-[#1DB954]/30 shrink-0">
                  {e.is_vip_override ? "VIP Override" : "Standard Plan"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: FINANCIALS & MOMO */}
      {activeTab === "financials" && (
        <div className={`p-6 sm:p-7 rounded-3xl border ${cardBg} space-y-6`}>
          <div className="flex items-center justify-between pb-4 border-b border-white/8">
            <div>
              <h3 className={`text-base font-black uppercase ${headColor}`}>Platform Revenue &amp; Mobile Money Audit</h3>
              <p className={`text-xs ${subColor}`}>Processed via MTN MoMo, Airtel Money, Paystack, and Stripe.</p>
            </div>
          </div>

          {/* Currency Summary Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {financials.currencies.map((c) => (
              <div key={c.currency} className={`p-5 rounded-2xl border ${innerCard}`}>
                <span className="text-[10px] uppercase font-bold text-white/40 block">{c.currency} Gross Revenue</span>
                <p className="text-2xl font-black text-white mt-1">{parseFloat(c.total_amount).toLocaleString()} {c.currency}</p>
                <span className="text-xs font-mono text-[#1DB954] mt-1 block">{c.tx_count} Completed Payments</span>
              </div>
            ))}
          </div>

          {/* Transactions Table */}
          <div className="overflow-x-auto pt-4 border-t border-white/5">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-white/50 uppercase font-mono text-[10px]">
                  <th className="pb-3">Customer</th>
                  <th className="pb-3">Provider</th>
                  <th className="pb-3">Transaction Ref</th>
                  <th className="pb-3">Amount</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {financials.transactions.map((tx) => (
                  <tr key={tx.tx_id} className="hover:bg-white/[0.02]">
                    <td className="py-3">
                      <div className="font-bold text-white">{tx.customer_name}</div>
                      <span className="text-[10px] text-white/40 font-mono">{tx.customer_email}</span>
                    </td>
                    <td className="py-3 capitalize text-white/70">{tx.provider?.replace(/_/g, " ")}</td>
                    <td className="py-3 font-mono text-white/50 text-[11px]">{tx.provider_tx_ref}</td>
                    <td className="py-3 font-black text-white">{parseFloat(tx.amount).toLocaleString()} {tx.currency}</td>
                    <td className="py-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                        tx.status === "succeeded" ? "bg-[#1DB954]/15 text-[#1DB954]" : "bg-red-500/15 text-red-400"
                      }`}>
                        {tx.status}
                      </span>
                    </td>
                    <td className="py-3 text-right text-white/40 font-mono">{new Date(tx.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: KYC COMPLIANCE QUEUE */}
      {activeTab === "kyc" && (
        <div className={`p-6 sm:p-7 rounded-3xl border ${cardBg} space-y-4`}>
          <div className="flex items-center justify-between pb-4 border-b border-white/8">
            <div>
              <h3 className={`text-base font-black uppercase ${headColor}`}>KYC Identity Vault Compliance Queue</h3>
              <p className={`text-xs ${subColor}`}>Review locally extracted identity details against the encrypted document, then record a manual decision. OCR does not verify identity.</p>
            </div>
          </div>

          {kycMessage && <p role="status" className="rounded-xl border border-white/10 px-4 py-3 text-sm text-white/80">{kycMessage}</p>}
          <div className="space-y-3">
            {pendingDocs.map((doc) => (
              <div key={doc.kyc_doc_id} className={`p-4 rounded-2xl border ${innerCard} flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-xs">{doc.athlete_name}</span>
                    <span className="text-[10px] font-mono text-white/40 uppercase">({doc.doc_type?.replace(/_/g, " ")})</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-400/10 text-amber-300">
                      {doc.ocr_extracted_json?.analysis_status === 'complete' ? `OCR · ${doc.ocr_extracted_json?.extracted_field_count || 0} fields` : doc.ocr_extracted_json?.analysis_status === 'unavailable' ? 'OCR engine unavailable' : doc.ocr_extracted_json?.analysis_status === 'no_text' ? 'No text detected' : doc.ocr_extracted_json?.analysis_status === 'failed' ? 'OCR processing failed' : 'OCR pending'}
                    </span>
                    {doc.status === 'flagged_review' && <span className="text-[10px] font-bold uppercase text-amber-300">Flagged for follow-up</span>}
                  </div>
                  <p className="text-[11px] text-white/50">
                    MRZ Checksum: {doc.mrz_checksum_valid === true ? "Valid" : doc.mrz_checksum_valid === false ? "Invalid" : "Not checked"} • Uploaded: {new Date(doc.created_at).toLocaleDateString()}
                  </p>
                  {ocrFieldsByDoc[doc.kyc_doc_id] && <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 rounded-xl border border-white/8 bg-black/10 p-3 text-[11px] text-white/60">
                    {ocrFieldsByDoc[doc.kyc_doc_id].full_name && <span>Name: <strong className="text-white">{ocrFieldsByDoc[doc.kyc_doc_id].full_name}</strong></span>}
                    {ocrFieldsByDoc[doc.kyc_doc_id].date_of_birth && <span>Date of birth: <strong className="text-white">{ocrFieldsByDoc[doc.kyc_doc_id].date_of_birth}</strong></span>}
                    {ocrFieldsByDoc[doc.kyc_doc_id].nationality && <span>Nationality: <strong className="text-white">{ocrFieldsByDoc[doc.kyc_doc_id].nationality}</strong></span>}
                    {ocrFieldsByDoc[doc.kyc_doc_id].expiry_date && <span>Expiry: <strong className="text-white">{ocrFieldsByDoc[doc.kyc_doc_id].expiry_date}</strong></span>}
                  </div>}
                </div>

                <div className="flex items-center gap-2">
                  {doc.ocr_extracted_json?.analysis_status === 'complete' && <button onClick={() => loadKycOcr(doc.kyc_doc_id)} disabled={!!ocrLoadingId} className="px-3 py-1.5 rounded-xl border border-sky-400/25 text-sky-300 text-xs font-bold hover:bg-sky-400/10 disabled:opacity-50">{ocrLoadingId === doc.kyc_doc_id ? 'Loading…' : ocrFieldsByDoc[doc.kyc_doc_id] ? 'Hide OCR' : 'View OCR fields'}</button>}
                  <button onClick={() => reviewKyc(doc, 'verified')} disabled={!!kycActionLoading} className="px-3 py-1.5 rounded-xl bg-[#1DB954] text-black text-xs font-black uppercase hover:brightness-110 disabled:opacity-50">
                    {kycActionLoading === doc.kyc_doc_id ? 'Saving…' : 'Mark verified'}
                  </button>
                  <button onClick={() => window.open(`/api/kyc/${doc.kyc_doc_id}/decrypt`, '_blank', 'noopener,noreferrer')} className="px-3 py-1.5 rounded-xl border border-white/10 hover:bg-white/5 text-white text-xs font-bold">
                    Inspect document
                  </button>
                  <button onClick={() => reviewKyc(doc, 'rejected')} disabled={!!kycActionLoading} className="px-3 py-1.5 rounded-xl border border-red-400/25 text-red-300 text-xs font-bold hover:bg-red-400/10 disabled:opacity-50">Reject</button>
                  <button onClick={() => reviewKyc(doc, 'flagged_review')} disabled={!!kycActionLoading} className="px-3 py-1.5 rounded-xl border border-amber-400/25 text-amber-300 text-xs font-bold hover:bg-amber-400/10 disabled:opacity-50">Flag</button>
                </div>
              </div>
            ))}
          </div>
          {pendingDocs.length === 0 && <p className={`rounded-xl border p-4 text-sm ${innerCard} ${subColor}`}>There are no pending documents in this queue.</p>}
        </div>
      )}

      {/* TAB 6: FRAUD & BIOMETRIC INTEGRITY */}
      {activeTab === "fraud" && (
        <div className={`p-6 sm:p-7 rounded-3xl border ${cardBg} space-y-4`}>
          <div className="flex items-center justify-between pb-4 border-b border-white/8">
            <div>
              <h3 className={`text-base font-black uppercase ${headColor}`}>Fraud &amp; Biometric Integrity Center</h3>
              <p className={`text-xs ${subColor}`}>Duplicate document fingerprints and local OCR checks are available. EXIF tampering and biometric anomaly analysis are not configured.</p>
            </div>
            <span className="text-xs font-mono text-[#1DB954] bg-[#1DB954]/10 border border-[#1DB954]/30 px-3 py-1 rounded-full">
              Local OCR enabled
            </span>
          </div>

          <div className={`rounded-2xl border border-amber-400/25 bg-amber-400/5 p-5 text-sm ${subColor}`}>
            <p className="font-semibold text-amber-300">Uploaded documents are awaiting manual review.</p>
            <p className="mt-1">OCR reads supported text and passport MRZ fields locally, and checks available MRZ checksums. It can make mistakes and does not establish identity. Review the encrypted original before deciding. Image tamper detection and biometric liveness remain unavailable.</p>
            <button onClick={() => setActiveTab('kyc')} className="mt-3 inline-flex items-center gap-2 font-semibold text-[#1DB954] hover:underline">Open KYC review queue <ArrowRight size={14} /></button>
          </div>
        </div>
      )}

      {activeTab === "analytics" && (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className={`rounded-2xl border p-5 ${cardBg}`}><p className={`text-xs uppercase tracking-wider ${subColor}`}>Active opportunities</p><p className={`mt-2 text-3xl font-black ${headColor}`}>{analytics.activeOpportunities}</p></div>
            <div className={`rounded-2xl border p-5 ${cardBg}`}><p className={`text-xs uppercase tracking-wider ${subColor}`}>Applications recorded</p><p className={`mt-2 text-3xl font-black ${headColor}`}>{analytics.totalApplications}</p></div>
          </div>
          <div className="grid gap-5 xl:grid-cols-3">
            {[
              { title: 'New user registrations by month', rows: analytics.userGrowthByMonth, label: (row) => row.month },
              { title: 'AthloLink users by country', rows: analytics.usersByCountry, label: (row) => row.country_code },
              { title: 'Applications by month', rows: analytics.applicationsByMonth, label: (row) => row.month },
            ].map((chart) => {
              const maximum = Math.max(1, ...chart.rows.map((row) => Number(row.count) || 0));
              return <section key={chart.title} className={`rounded-2xl border p-5 ${cardBg}`}><h3 className={`mb-4 text-sm font-bold ${headColor}`}>{chart.title}</h3>
                {chart.rows.length ? <div className="space-y-3">{chart.rows.map((row, index) => { const value = Number(row.count) || 0; const width = Math.max(value ? 4 : 0, value / maximum * 100); return <div key={`${chart.title}-${chart.label(row)}-${index}`}><div className="mb-1 flex justify-between gap-2 text-[11px]"><span className={subColor}>{chart.label(row)}</span><span className={headColor}>{value}</span></div><div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#13C978]" style={{ width: `${width}%` }} /></div></div>; })}</div>
                  : <p className="py-8 text-center text-xs text-white/45">No matching records yet.</p>}
              </section>;
            })}
          </div>
          <p className="text-[11px] text-white/40">Charts use recorded user registration, country, and application rows. Months with no rows are not synthesized.</p>
        </div>
      )}

      {/* TAB 7: AI SCOUT EMAIL DISPATCH */}
      {activeTab === "dispatch" && (
        <div className={`p-6 sm:p-7 rounded-3xl border ${cardBg} space-y-4`}>
          <div className="flex items-center justify-between pb-4 border-b border-white/8">
            <div>
              <h3 className={`text-base font-black uppercase ${headColor}`}>AI Scout Email Digest Dispatcher</h3>
              <p className={`text-xs ${subColor}`}>Manage curated scouting digest records. Email delivery requires a configured provider.</p>
            </div>
            <button
              onClick={() => setShowDispatchModal(true)}
              className="px-4 py-2 rounded-xl bg-[#1DB954] text-black text-xs font-black uppercase tracking-wider hover:brightness-110 flex items-center gap-1.5 shadow"
            >
              <Send size={14} /> Create digest
            </button>
          </div>

          <div className="divide-y divide-white/5">
            {emailDispatches.map((disp) => (
              <div key={disp.dispatch_id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-xs">{disp.email_subject}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-blue-500/15 text-blue-400">
                      Record created · delivery not configured
                    </span>
                  </div>
                  <p className="text-[11px] text-white/50">
                    Recipient: <strong className="text-white">{disp.recipient_email}</strong> ({disp.scout_name || "International Scout"})
                  </p>
                </div>

                <div className="text-right text-xs font-mono text-white/40">
                  {new Date(disp.created_at).toLocaleDateString()}
                  {disp.opened_at && <span className="text-[#1DB954] block text-[10px]">Record opened</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 8: COMPETITIONS */}
      {activeTab === "competitions" && (
        <div className={`p-6 sm:p-7 rounded-3xl border ${cardBg} space-y-4`}>
          <h3 className={`text-base font-black uppercase mb-4 ${headColor}`}>Recorded competitions</h3>
          <div className="space-y-3">
            {competitions.map((c) => (
              <div key={c.id} className={`p-4 rounded-2xl border ${innerCard} flex items-center justify-between`}>
                <div>
                  <h4 className="text-xs font-bold text-white">{c.title}</h4>
                  <p className="text-[11px] text-white/50">{c.dates} • {c.country}</p>
                </div>
                <span className="text-[10px] font-mono text-[#1DB954] bg-[#1DB954]/10 px-2.5 py-1 rounded-lg">
                  {c.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 9: AUDIT LOGS */}
      {activeTab === "audit" && (
        <div className={`p-6 sm:p-7 rounded-3xl border ${cardBg} space-y-4`}>
          <div className="flex items-center gap-2 pb-3 border-b border-white/8">
            <Activity className="text-[#1DB954]" size={18} />
            <h3 className={`text-base font-black uppercase ${headColor}`}>Cryptographic System Audit Trail</h3>
          </div>

          <div className="space-y-2.5 font-mono text-xs">
            {auditLogs.map((log) => (
              <div key={log.log_id} className={`p-3.5 rounded-xl border ${innerCard}`}>
                <div className="flex items-center justify-between">
                  <span className="text-[#1DB954] font-bold">{log.action_type}</span>
                  <span className="text-white/40 text-[10px]">{new Date(log.created_at).toLocaleString()}</span>
                </div>
                <p className="text-[11px] text-white/60 mt-1">
                  Table: <span className="text-white font-bold">{log.target_table}</span> • ID: {log.target_id}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Grant VIP Plan Modal */}
      {showGrantModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className={`w-full max-w-md p-6 rounded-3xl border ${cardBg} shadow-2xl relative space-y-4`}>
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="text-base font-black text-white">Grant VIP Entitlement Plan</h3>
              <button onClick={() => setShowGrantModal(false)} className="text-white/40 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleGrantPlan} className="space-y-3">
              <div>
                <label className="text-[11px] font-bold uppercase text-white/50 block mb-1">Select User</label>
                <select
                  required
                  value={targetUserId}
                  onChange={(e) => setTargetUserId(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border text-xs outline-none ${inputBg}`}
                >
                  <option value="">Choose account...</option>
                  {usersList.map((u) => (
                    <option key={u.user_id} value={u.user_id} className="bg-[#0F110F]">
                      {u.full_name} ({u.email}) - {u.role}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-white/50 block mb-1">Entitlement Plan</label>
                <select
                  value={selectedPlan}
                  onChange={(e) => setSelectedPlan(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border text-xs outline-none ${inputBg}`}
                >
                  <option value="scout_pro" className="bg-[#0F110F]">Scout Pro</option>
                  <option value="scout_vip_comp" className="bg-[#0F110F]">Scout VIP Comp (Lifetime)</option>
                  <option value="academy_pro" className="bg-[#0F110F]">Academy Pro</option>
                  <option value="athlete_l3_pass" className="bg-[#0F110F]">Athlete L3 Pass</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-white/50 block mb-1">Grant Reason / Audit Justification</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Official BAL Front Office Representative"
                  value={grantReason}
                  onChange={(e) => setGrantReason(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border text-xs outline-none ${inputBg}`}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowGrantModal(false)} className="px-4 py-2 text-xs font-bold text-white/50">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={grantingEntitlement}
                  className="px-5 py-2.5 rounded-xl bg-[#1DB954] text-black text-xs font-black uppercase tracking-wider hover:brightness-110 flex items-center gap-1.5"
                >
                  {grantingEntitlement ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                  Confirm VIP Grant
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dispatch Scout Digest Modal */}
      {showDispatchModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className={`w-full max-w-md p-6 rounded-3xl border ${cardBg} shadow-2xl relative space-y-4`}>
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="text-base font-black text-white">Create a scout digest record</h3>
              <button onClick={() => setShowDispatchModal(false)} className="text-white/40 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleDispatchDigest} className="space-y-3">
              <div>
                <label className="text-[11px] font-bold uppercase text-white/50 block mb-1">Recipient Scout Email</label>
                <input
                  type="email"
                  required
                  placeholder="scout@nba-africa.com"
                  value={dispatchEmail}
                  onChange={(e) => setDispatchEmail(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border text-xs outline-none ${inputBg}`}
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-white/50 block mb-1">Athlete profile to include</label>
                <select required value={selectedAthleteId} onChange={(e) => setSelectedAthleteId(e.target.value)} className={`w-full p-2.5 rounded-xl border text-xs outline-none ${inputBg}`}>
                  <option value="" className="bg-[#0F110F]">{availableAthletes.length ? 'Select an athlete' : 'Loading athletes…'}</option>
                  {availableAthletes.map((athlete) => <option key={athlete.athlete_id} value={athlete.athlete_id} className="bg-[#0F110F]">{athlete.full_name} · {athlete.primary_position || 'Position not set'}</option>)}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-white/50 block mb-1">Subject</label>
                <input
                  type="text"
                  required
                  value={dispatchSubject}
                  onChange={(e) => setDispatchSubject(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border text-xs outline-none ${inputBg}`}
                />
              </div>

              {dispatchError && <p role="alert" className="rounded-xl border border-red-400/25 bg-red-400/10 p-3 text-xs text-red-300">{dispatchError}</p>}

              <div>
                <label className="text-[11px] font-bold uppercase text-white/50 block mb-1">AI Scouting Summary</label>
                <textarea
                  rows={3}
                  required
                  value={dispatchSummary}
                  onChange={(e) => setDispatchSummary(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border text-xs outline-none resize-none ${inputBg}`}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowDispatchModal(false)} className="px-4 py-2 text-xs font-bold text-white/50">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={dispatchingEmail || !availableAthletes.length}
                  className="px-5 py-2.5 rounded-xl bg-[#1DB954] text-black text-xs font-black uppercase tracking-wider hover:brightness-110 flex items-center gap-1.5"
                >
                  {dispatchingEmail ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                  Create digest
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── CREATE USER MODAL ─────────────────────────────────────────── */}
      {showCreateUserModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className={`w-full max-w-md p-6 rounded-3xl border ${cardBg} shadow-2xl relative space-y-4`}>
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <UserPlus size={16} className="text-[#1DB954]" /> Create Account
              </h3>
              <button onClick={closeCreateUserModal} className="text-white/40 hover:text-white">
                <X size={18} />
              </button>
            </div>

            {createUserResult ? (
              <div className="space-y-4">
                <div className="rounded-2xl border border-[#1DB954]/30 bg-[#1DB954]/10 p-4 space-y-2">
                  <p className="text-xs font-black text-[#1DB954] uppercase tracking-wider flex items-center gap-1.5">
                    <Check size={14} /> Account created
                  </p>
                  <p className="text-xs text-white/70">
                    <span className="font-bold text-white">{createUserResult.user?.full_name}</span> ({createUserResult.user?.email})
                  </p>
                </div>
                <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 space-y-1">
                  <p className="text-[11px] text-amber-300 font-black uppercase tracking-wider">Temporary password — share once only</p>
                  <p className="font-mono text-sm text-white select-all bg-black/30 rounded-xl px-3 py-2 tracking-wider">
                    {createUserResult.temporaryPassword}
                  </p>
                  <p className="text-[10px] text-white/40 mt-1">The user must change this on first login.</p>
                </div>
                <button
                  onClick={closeCreateUserModal}
                  className="w-full py-2.5 rounded-xl bg-[#1DB954] text-black text-xs font-black uppercase tracking-wider hover:brightness-110"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleCreateUser} className="space-y-3">
                <div>
                  <label className="text-[11px] font-bold uppercase text-white/50 block mb-1">Full Name</label>
                  <input
                    required
                    type="text"
                    placeholder="John Mwangi"
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    className={`w-full p-2.5 rounded-xl border text-xs outline-none ${inputBg}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-white/50 block mb-1">Email</label>
                  <input
                    required
                    type="email"
                    placeholder="john@example.com"
                    value={newUserEmail}
                    onChange={(e) => setNewUserEmail(e.target.value)}
                    className={`w-full p-2.5 rounded-xl border text-xs outline-none ${inputBg}`}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold uppercase text-white/50 block mb-1">Role</label>
                    <select
                      value={newUserRole}
                      onChange={(e) => setNewUserRole(e.target.value)}
                      className={`w-full p-2.5 rounded-xl border text-xs outline-none ${inputBg}`}
                    >
                      <option value="athlete">Athlete</option>
                      <option value="coach">Coach</option>
                      <option value="scout">Scout</option>
                      <option value="academy_admin">Academy Admin</option>
                      <option value="platform_admin">Platform Admin</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold uppercase text-white/50 block mb-1">Country Code</label>
                    <input
                      type="text"
                      maxLength={2}
                      placeholder="RW"
                      value={newUserCountry}
                      onChange={(e) => setNewUserCountry(e.target.value.toUpperCase())}
                      className={`w-full p-2.5 rounded-xl border text-xs outline-none font-mono uppercase ${inputBg}`}
                    />
                  </div>
                </div>
                {createUserError && (
                  <p role="alert" className="rounded-xl border border-red-400/25 bg-red-400/10 p-3 text-xs text-red-300">
                    {createUserError}
                  </p>
                )}
                <div className="flex items-center justify-end gap-3 pt-2">
                  <button type="button" onClick={closeCreateUserModal} className="px-4 py-2 text-xs font-bold text-white/50">
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creatingUser}
                    className="px-5 py-2.5 rounded-xl bg-[#1DB954] text-black text-xs font-black uppercase tracking-wider hover:brightness-110 flex items-center gap-1.5"
                  >
                    {creatingUser ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />}
                    Create Account
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ── EDIT USER MODAL ───────────────────────────────────────────── */}
      {showEditUserModal && editingUser && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className={`w-full max-w-md p-6 rounded-3xl border ${cardBg} shadow-2xl relative space-y-4`}>
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <Edit3 size={16} className="text-[#1DB954]" /> Edit Account
              </h3>
              <button onClick={() => { setShowEditUserModal(false); setEditingUser(null); }} className="text-white/40 hover:text-white">
                <X size={18} />
              </button>
            </div>
            <p className="text-[11px] text-white/40 font-mono -mt-2">{editingUser.email}</p>

            <form onSubmit={handleSaveEdit} className="space-y-3">
              <div>
                <label className="text-[11px] font-bold uppercase text-white/50 block mb-1">Full Name</label>
                <input
                  required
                  type="text"
                  value={editFullName}
                  onChange={(e) => setEditFullName(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border text-xs outline-none ${inputBg}`}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase text-white/50 block mb-1">Country Code</label>
                  <input
                    type="text"
                    maxLength={2}
                    value={editCountryCode}
                    onChange={(e) => setEditCountryCode(e.target.value.toUpperCase())}
                    className={`w-full p-2.5 rounded-xl border text-xs outline-none font-mono uppercase ${inputBg}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-white/50 block mb-1">Primary Role</label>
                  <select
                    value={editNewRole}
                    onChange={(e) => setEditNewRole(e.target.value)}
                    className={`w-full p-2.5 rounded-xl border text-xs outline-none ${inputBg}`}
                  >
                    <option value="athlete">Athlete</option>
                    <option value="coach">Coach</option>
                    <option value="scout">Scout</option>
                    <option value="academy_admin">Academy Admin</option>
                    <option value="platform_admin">Platform Admin</option>
                  </select>
                </div>
              </div>
              {editError && (
                <p role="alert" className="rounded-xl border border-red-400/25 bg-red-400/10 p-3 text-xs text-red-300">
                  {editError}
                </p>
              )}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button type="button" onClick={() => { setShowEditUserModal(false); setEditingUser(null); }} className="px-4 py-2 text-xs font-bold text-white/50">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-5 py-2.5 rounded-xl bg-[#1DB954] text-black text-xs font-black uppercase tracking-wider hover:brightness-110 flex items-center gap-1.5"
                >
                  {savingEdit ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
