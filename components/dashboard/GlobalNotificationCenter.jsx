"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Bell,
  X,
  CheckCircle2,
  ShieldCheck,
  Trophy,
  GraduationCap,
  Zap,
  CreditCard,
  ExternalLink,
  Check,
  Loader2,
} from "lucide-react";

export default function GlobalNotificationCenter({ isOpen, onClose, theme }) {
  const dark = theme === "dark";
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  const cardBg = dark ? "bg-[#0F110F] border-white/10" : "bg-white border-black/8 shadow-2xl";
  const headColor = dark ? "text-white" : "text-[#0A1A0A]";
  const subColor = dark ? "text-white/50" : "text-black/50";

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/notifications");
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch (e) {
      console.error("Failed to load notifications:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchNotifications();
    }
  }, [isOpen]);

  const markAsRead = async (notificationId) => {
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationId }),
      });
      setNotifications((prev) =>
        prev.map((n) => (n.notification_id === notificationId ? { ...n, is_read: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (e) {
      console.error("Failed to mark notification read:", e);
    }
  };

  const markAllAsRead = async () => {
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAll: true }),
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (e) {
      console.error("Failed to mark all read:", e);
    }
  };

  if (!isOpen) return null;

  const getTypeIcon = (type) => {
    switch (type) {
      case "kyc":
        return <ShieldCheck className="text-[#1DB954]" size={16} />;
      case "endorsement":
        return <Trophy className="text-amber-400" size={16} />;
      case "opportunity":
        return <GraduationCap className="text-blue-400" size={16} />;
      case "combine":
        return <Zap className="text-purple-400" size={16} />;
      case "billing":
        return <CreditCard className="text-[#1DB954]" size={16} />;
      default:
        return <Bell className="text-white/60" size={16} />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className={`w-full max-w-md h-full ${cardBg} border-l border-white/10 p-6 flex flex-col shadow-2xl relative animate-in slide-in-from-right duration-250`}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-[#1DB954]/20 text-[#1DB954]">
              <Bell size={18} />
            </div>
            <div>
              <h3 className={`text-base font-black ${headColor}`}>Activity & Notifications</h3>
              <p className={`text-[11px] ${subColor}`}>
                {unreadCount > 0 ? `${unreadCount} unread alert${unreadCount > 1 ? "s" : ""}` : "All alerts caught up"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="text-[11px] font-bold text-[#1DB954] hover:underline"
              >
                Mark all read
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Notifications List */}
        <div className="flex-1 overflow-y-auto divide-y divide-white/5 py-2 space-y-2 no-scrollbar">
          {loading ? (
            <div className="py-20 text-center">
              <Loader2 className="animate-spin mx-auto text-[#1DB954] mb-2" size={24} />
              <p className={`text-xs ${subColor}`}>Fetching live notification feed...</p>
            </div>
          ) : notifications.length === 0 ? (
            <div className="py-20 text-center">
              <CheckCircle2 className="mx-auto text-white/30 mb-2" size={32} />
              <p className={`text-xs ${subColor}`}>No notifications right now.</p>
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.notification_id}
                className={`p-3.5 rounded-2xl transition-all ${
                  n.is_read
                    ? "opacity-70 hover:opacity-100"
                    : "bg-white/[0.04] border border-white/10 shadow-sm"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-xl bg-white/[0.04] border border-white/5 shrink-0 mt-0.5">
                      {getTypeIcon(n.type)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className={`text-xs font-bold ${headColor}`}>{n.title}</h4>
                        {!n.is_read && (
                          <span className="h-1.5 w-1.5 rounded-full bg-[#1DB954] shrink-0" />
                        )}
                      </div>
                      <p className={`text-[11px] mt-1 leading-relaxed ${subColor}`}>{n.message}</p>
                      <div className="flex items-center gap-3 mt-2">
                        {n.link && (
                          <Link
                            href={n.link}
                            onClick={onClose}
                            className="text-[10px] font-bold text-[#1DB954] flex items-center gap-1 hover:underline"
                          >
                            View details <ExternalLink size={10} />
                          </Link>
                        )}
                        <span className="text-[10px] text-white/30">
                          {new Date(n.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                    </div>
                  </div>

                  {!n.is_read && (
                    <button
                      onClick={() => markAsRead(n.notification_id)}
                      title="Mark as read"
                      className="text-white/30 hover:text-[#1DB954] p-1 rounded transition-colors"
                    >
                      <Check size={14} />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
