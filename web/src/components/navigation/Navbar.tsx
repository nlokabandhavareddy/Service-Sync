'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import { NotificationLog, UserRole } from '@/types/database';
import {
  Wrench,
  Car,
  ShieldCheck,
  ChevronDown,
  Bell,
  Plus,
  CheckCheck,
  MessageSquare,
  LogOut,
  User as UserIcon,
  LayoutDashboard,
} from 'lucide-react';
import { isRemoteSupabaseConfigured, store } from '@/lib/supabase/client';

export function Navbar({ onOpenCreateJob }: { onOpenCreateJob?: () => void }) {
  const router = useRouter();
  const { user, role, signOut } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationLog[]>([]);
  const [smsEnabled, setSmsEnabled] = useState(true);

  const refreshNotifications = useCallback(() => {
    setNotifications(store.getNotifications());
    setSmsEnabled(store.isSmsAlertsEnabled());
  }, []);

  useEffect(() => {
    refreshNotifications();
    const unsub = store.subscribe('notifications', () => refreshNotifications());
    return () => unsub();
  }, [refreshNotifications]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const getRoleIcon = (r: UserRole) => {
    switch (r) {
      case 'customer':
        return <Car className="w-4 h-4 text-[#2563EB]" />;
      case 'mechanic':
        return <Wrench className="w-4 h-4 text-[#2563EB]" />;
      case 'admin':
        return <ShieldCheck className="w-4 h-4 text-[#2563EB]" />;
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-[#FFFFFF] border-b border-[#E2E8F0] px-4 py-3 sm:px-6">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-[#2563EB] text-white">
            <Wrench className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg tracking-tight text-[#1E293B]">
                ServiceSync
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#DBEAFE] text-[#2563EB]">
                {isRemoteSupabaseConfigured ? 'Cloud Connected' : 'Local Mode'}
              </span>
            </div>
            <p className="text-[11px] text-[#64748B] hidden sm:block">
              Vehicle Service Management
            </p>
          </div>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          {role && role !== 'customer' && onOpenCreateJob && (
            <button
              onClick={onOpenCreateJob}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Job Card</span>
            </button>
          )}

          {/* Notifications Bell */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen(!notifOpen);
                setDropdownOpen(false);
              }}
              aria-label="Open Notification Center"
              className="relative p-2 rounded-lg bg-[#FFFFFF] border border-[#E2E8F0] text-[#64748B] hover:text-[#1E293B] hover:bg-[#F8FAFC] transition-colors"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#DC2626] text-[10px] font-bold text-white flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-md p-3 z-50 space-y-3">
                <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5">
                  <div>
                    <div className="text-xs font-bold text-[#1E293B] flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5 text-[#2563EB]" />
                      <span>Notifications</span>
                    </div>
                    <div className="text-[11px] text-[#64748B]">
                      Real-time service alerts
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => store.markAllNotificationsRead()}
                        className="flex items-center gap-1 text-[11px] font-medium text-[#2563EB] hover:underline"
                      >
                        <CheckCheck className="w-3 h-3" />
                        <span>Mark read</span>
                      </button>
                    )}
                    <Link
                      href="/notifications"
                      onClick={() => setNotifOpen(false)}
                      className="text-[11px] font-semibold text-[#2563EB] hover:underline"
                    >
                      View All
                    </Link>
                  </div>
                </div>

                <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs">
                  <div>
                    <div className="font-semibold text-[#1E293B]">SMS Alerts</div>
                    <div className="text-[11px] text-[#64748B]">Notify on milestones</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => store.setSmsAlertsEnabled(!smsEnabled)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border ${
                      smsEnabled
                        ? 'bg-[#DCFCE7] border-[#BBF7D0] text-[#16A34A]'
                        : 'bg-[#FFFFFF] border-[#E2E8F0] text-[#64748B]'
                    }`}
                  >
                    {smsEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                  {notifications.length === 0 ? (
                    <div className="py-4 text-center text-xs text-[#64748B]">No alerts yet.</div>
                  ) : (
                    notifications.slice(0, 8).map((n) => (
                      <div
                        key={n.id}
                        className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs space-y-1"
                      >
                        <div className="font-semibold text-[#1E293B]">{n.title}</div>
                        <p className="text-[11px] text-[#64748B]">{n.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {user && role ? (
            <div className="relative">
              <button
                onClick={() => {
                  setDropdownOpen(!dropdownOpen);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#E2E8F0] text-xs font-medium text-[#1E293B] hover:bg-[#F8FAFC] transition-colors"
              >
                {getRoleIcon(role)}
                <span className="capitalize font-semibold">{role}</span>
                <span className="text-[#64748B] text-xs hidden md:inline">({user.full_name})</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#64748B] transition-transform ${
                    dropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-md p-3 z-50 space-y-2">
                  <div className="px-2 py-1.5 border-b border-[#E2E8F0] space-y-0.5">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#1E293B]">
                      <UserIcon className="w-3.5 h-3.5 text-[#2563EB]" />
                      <span>{user.full_name}</span>
                    </div>
                    <div className="text-[11px] text-[#64748B] truncate">{user.email}</div>
                  </div>

                  <Link
                    href={`/${role}/dashboard`}
                    onClick={() => setDropdownOpen(false)}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#1E293B] hover:bg-[#F8FAFC] rounded-lg"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5 text-[#2563EB]" />
                    <span>Open {role} Dashboard</span>
                  </Link>

                  <button
                    type="button"
                    onClick={async () => {
                      setDropdownOpen(false);
                      await signOut();
                      router.push('/');
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-[#DC2626] hover:bg-[#FEF2F2] rounded-lg"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/select-role"
              className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
