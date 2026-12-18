'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  ClipboardList,
  DollarSign,
  ExternalLink,
  MessageSquare,
} from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useAuth } from '@/context/auth-context';
import { getAdminNavItems, getCustomerNavItems, getMechanicNavItems } from '@/lib/nav-items';
import { store } from '@/lib/supabase/client';
import { DbNotification } from '@/types/database';

function getNotificationBadge(type: string) {
  const lower = type.toLowerCase();
  if (lower.includes('estimate') || lower.includes('payment')) {
    return { bg: 'bg-[#FEF3C7]', text: 'text-[#B45309]', icon: <DollarSign className="w-4 h-4" /> };
  }
  if (lower.includes('complete') || lower.includes('ready')) {
    return {
      bg: 'bg-[#DCFCE7]',
      text: 'text-[#16A34A]',
      icon: <CheckCircle2 className="w-4 h-4" />,
    };
  }
  if (lower.includes('message')) {
    return {
      bg: 'bg-[#E0E7FF]',
      text: 'text-[#4338CA]',
      icon: <MessageSquare className="w-4 h-4" />,
    };
  }
  return {
    bg: 'bg-[#DBEAFE]',
    text: 'text-[#2563EB]',
    icon: <ClipboardList className="w-4 h-4" />,
  };
}

export default function NotificationsCenterPage() {
  const { user, role } = useAuth();
  const [notifications, setNotifications] = useState<DbNotification[]>([]);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    const localLogs = store.getNotifications().map((n) => ({
      id: n.id,
      user_id: user.id,
      job_id: n.job_id,
      notification_type: 'service_update',
      title: n.title,
      message: n.message,
      is_read: n.read,
      created_at: n.created_at,
    }));
    setNotifications(localLogs);
  }, [user]);

  useEffect(() => {
    void loadNotifications();
    const unsub = store.subscribe('notifications', () => {
      void loadNotifications();
    });
    return () => unsub();
  }, [loadNotifications]);

  const markAsRead = async (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    store.markNotificationRead(id);
  };

  const markAllAsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    store.markAllNotificationsRead(user?.id);
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const navItems =
    role === 'admin'
      ? getAdminNavItems({ unreadNotifications: unreadCount })
      : role === 'mechanic'
      ? getMechanicNavItems({ unreadNotifications: unreadCount })
      : getCustomerNavItems({ unreadNotifications: unreadCount });

  return (
    <DashboardShell
      title="Notifications"
      subtitle={`${unreadCount} unread alerts`}
      navItems={navItems}
    >
      <div className="max-w-2xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B]">Notifications</h1>
            <p className="text-xs text-[#64748B]">
              Real-time updates for bookings, inspections, estimates, payments &amp; messages.
            </p>
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => void markAllAsRead()}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#2563EB]"
            >
              <CheckCheck className="w-4 h-4" />
              <span>Mark All Read</span>
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] p-10 text-center space-y-2">
            <Bell className="w-8 h-8 text-[#94A3B8] mx-auto" />
            <p className="text-sm font-semibold text-[#1E293B]">You are all caught up</p>
            <p className="text-xs text-[#64748B]">
              New booking, inspection, approval, and message alerts will appear here.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm divide-y divide-[#E2E8F0] overflow-hidden">
            {notifications.map((n) => {
              const badge = getNotificationBadge(n.notification_type || n.title);
              return (
                <div
                  key={n.id}
                  className={`p-4 sm:p-5 flex items-start justify-between gap-3 transition-colors ${
                    n.is_read ? 'bg-[#FFFFFF]' : 'bg-[#EFF6FF]/40'
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl ${badge.bg} ${badge.text} flex items-center justify-center shrink-0`}
                    >
                      {badge.icon}
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-[#1E293B] truncate">
                          {n.title}
                        </span>
                        {!n.is_read && (
                          <span className="w-2 h-2 rounded-full bg-[#2563EB] shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-[#64748B] line-clamp-2">{n.message}</p>
                      <div className="text-[11px] text-[#94A3B8]">
                        {new Date(n.created_at).toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 shrink-0">
                    {n.job_id && (
                      <Link
                        href={`/job-cards/${n.job_id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-semibold bg-[#EFF6FF] text-[#2563EB]"
                      >
                        <span>Open</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    )}
                    {!n.is_read && (
                      <button
                        type="button"
                        onClick={() => void markAsRead(n.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-semibold bg-[#DCFCE7] text-[#16A34A]"
                      >
                        <span>Read</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {unreadCount > 0 && (
          <div className="sm:hidden">
            <button
              type="button"
              onClick={() => void markAllAsRead()}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full text-xs font-semibold bg-[#EFF6FF] text-[#2563EB]"
            >
              <CheckCheck className="w-4 h-4" />
              <span>Mark All Read</span>
            </button>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
