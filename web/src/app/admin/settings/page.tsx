'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, Building2, CheckCircle2, ShieldCheck, Wrench } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useAuth } from '@/context/auth-context';
import { getAdminNavItems } from '@/lib/nav-items';
import { isRemoteSupabaseConfigured, store } from '@/lib/supabase/client';

export default function AdminSettingsPage() {
  const { user, loading: authLoading } = useAuth();
  const [smsEnabled, setSmsEnabled] = useState(true);
  const [pendingMechanics, setPendingMechanics] = useState(0);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const loadSettings = useCallback(() => {
    setSmsEnabled(store.isSmsAlertsEnabled());
    setPendingMechanics(
      store
        .getProfiles()
        .filter((p) => p.role === 'mechanic' && p.approval_status === 'pending').length
    );
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleToggleSms = () => {
    const next = !smsEnabled;
    store.setSmsAlertsEnabled(next);
    setSmsEnabled(next);
    setSavedMsg(`Automated customer SMS alerts ${next ? 'enabled' : 'paused'}.`);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-sm text-[#64748B]">
        Loading Service Center Settings...
      </div>
    );
  }

  return (
    <DashboardShell
      title="Settings"
      subtitle="Service center preferences, security & live cloud configuration"
      navItems={getAdminNavItems({ pendingMechanics })}
    >
      <div className="space-y-5 max-w-4xl">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B]">Admin Settings</h1>
          <p className="text-xs sm:text-sm text-[#64748B]">
            Configure notifications, view Supabase security status, and manage operations
          </p>
        </div>

        {savedMsg && (
          <div className="p-3 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-xs text-[#16A34A] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{savedMsg}</span>
          </div>
        )}

        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 space-y-4">
          <h2 className="text-base font-bold text-[#1E293B] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#2563EB]" />
            <span>Administrator Account &amp; Database Security</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5">
              <span className="text-[#64748B] block">Signed In Administrator</span>
              <span className="font-bold text-[#1E293B]">{user?.full_name || 'Admin'}</span>
              <span className="text-[#64748B] block">{user?.email}</span>
            </div>
            <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5">
              <span className="text-[#64748B] block">Cloud Database &amp; RLS Status</span>
              <span className="font-bold text-[#16A34A]">
                {isRemoteSupabaseConfigured
                  ? 'Supabase PostgreSQL + RLS Active'
                  : 'Local Demo Mode'}
              </span>
              <span className="text-[#64748B] block">Server-side role protection enforced</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] flex items-center justify-center text-[#2563EB]">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#1E293B]">Automated SMS &amp; Stage Alerts</h3>
              <p className="text-xs text-[#64748B]">
                Notify customers automatically when estimates are added or a vehicle is ready for
                pickup.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleToggleSms}
            className={`px-4 py-2 rounded-full text-xs font-semibold ${
              smsEnabled
                ? 'bg-[#16A34A] text-white'
                : 'bg-[#F8FAFC] border border-[#E2E8F0] text-[#1E293B]'
            }`}
          >
            {smsEnabled ? 'Enabled' : 'Disabled'}
          </button>
        </div>

        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#1E293B]">Quick Management Links</h2>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/service-centers"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#EFF6FF] text-[#2563EB]"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Service Centers</span>
            </Link>
            <Link
              href="/admin/service-bays"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#EFF6FF] text-[#2563EB]"
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>Service Bays</span>
            </Link>
            <Link
              href="/admin/approvals"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#EFF6FF] text-[#2563EB]"
            >
              <span>Mechanic Approvals ({pendingMechanics})</span>
            </Link>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
