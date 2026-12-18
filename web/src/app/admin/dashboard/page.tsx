'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  Award,
  BarChart3,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Clock,
  FileText,
  Users,
  Wrench,
} from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useAuth } from '@/context/auth-context';
import { getAdminNavItems } from '@/lib/nav-items';
import { store } from '@/lib/supabase/client';
import { Garage, Job, Profile, ServiceBay, Technician } from '@/types/database';

export default function AdminDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [garages, setGarages] = useState<Garage[]>([]);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [bays, setBays] = useState<ServiceBay[]>([]);

  const loadData = useCallback(() => {
    setProfiles(store.getProfiles());
    setJobs(store.getJobs());
    setGarages(store.getGarages());
    setTechnicians(store.getTechnicians());
    setBays(store.getServiceBays());
  }, []);

  useEffect(() => {
    loadData();
    const unsubs = [
      store.subscribe('profiles', loadData),
      store.subscribe('jobs', loadData),
      store.subscribe('garages', loadData),
      store.subscribe('technicians', loadData),
      store.subscribe('service_bays', loadData),
    ];
    return () => unsubs.forEach((u) => u());
  }, [loadData]);

  const customers = profiles.filter((p) => p.role === 'customer');
  const mechanics = profiles.filter((p) => p.role === 'mechanic');
  const activeJobs = jobs.filter((j) => j.status !== 'completed' && j.status !== 'cancelled');
  const completedJobs = jobs.filter((j) => j.status === 'completed' || j.status === 'ready');

  const monthlyBuckets = jobs.reduce<Record<string, { count: number }>>((acc, j) => {
    const key = new Date(j.created_at).toLocaleString('en-US', { month: 'short' });
    if (!acc[key]) acc[key] = { count: 0 };
    acc[key].count += 1;
    return acc;
  }, {});
  const monthKeys = Object.keys(monthlyBuckets);
  const maxMonthCount = Math.max(1, ...monthKeys.map((k) => monthlyBuckets[k].count));

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-sm text-[#64748B]">
        Loading ServiceSync Admin Dashboard...
      </div>
    );
  }

  return (
    <DashboardShell
      title="Admin Dashboard"
      subtitle={user?.full_name || 'Service Center Manager'}
      navItems={getAdminNavItems()}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B]">Admin Dashboard</h1>
            <p className="text-xs sm:text-sm text-[#64748B]">
              Service center overview, bookings &amp; bay utilization.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/bookings"
              className="px-4 py-2 rounded-full text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
            >
              View Bookings ({jobs.length})
            </Link>
            <Link
              href="/admin/service-bays"
              className="px-4 py-2 rounded-full text-xs font-semibold bg-[#EFF6FF] text-[#2563EB] hover:bg-[#DBEAFE]"
            >
              Service Bays
            </Link>
          </div>
        </div>

        {/* Screen 24 Tinted 2x2 Primary KPI Grid + Extended Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <Link
            href="/admin/customers"
            className="rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] p-4 flex items-center justify-between hover:border-[#2563EB] transition-colors"
          >
            <div>
              <div className="text-2xl font-extrabold text-[#1E293B]">{customers.length}</div>
              <div className="text-xs font-semibold text-[#2563EB] mt-0.5">Customers</div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#2563EB]" />
          </Link>

          <Link
            href="/admin/mechanics"
            className="rounded-2xl bg-[#F0FDF4] border border-[#BBF7D0] p-4 flex items-center justify-between hover:border-[#16A34A] transition-colors"
          >
            <div>
              <div className="text-2xl font-extrabold text-[#1E293B]">{mechanics.length}</div>
              <div className="text-xs font-semibold text-[#16A34A] mt-0.5">Mechanics</div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#16A34A]" />
          </Link>

          <Link
            href="/admin/bookings"
            className="rounded-2xl bg-[#EEF2FF] border border-[#C7D2FE] p-4 flex items-center justify-between hover:border-[#4F46E5] transition-colors"
          >
            <div>
              <div className="text-2xl font-extrabold text-[#1E293B]">{jobs.length}</div>
              <div className="text-xs font-semibold text-[#4F46E5] mt-0.5">Bookings</div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#4F46E5]" />
          </Link>

          <Link
            href="/admin/reports"
            className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] p-4 flex items-center justify-between hover:border-[#059669] transition-colors"
          >
            <div>
              <div className="text-2xl font-extrabold text-[#1E293B]">
                {completedJobs.length}
              </div>
              <div className="text-xs font-semibold text-[#059669] mt-0.5">Completed</div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#059669]" />
          </Link>
        </div>

        {/* Secondary Live Operational Badges */}
        <div className="grid grid-cols-3 gap-3">
          {[
            {
              label: 'Available Bays',
              val: bays.filter((b) => b.status === 'available').length,
              icon: <Wrench className="w-4 h-4 text-[#2563EB]" />,
            },
            {
              label: 'Active Jobs',
              val: activeJobs.length,
              icon: <Activity className="w-4 h-4 text-[#2563EB]" />,
            },
            {
              label: 'Completed Jobs',
              val: completedJobs.length,
              icon: <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />,
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-3.5 sm:p-4 flex items-center justify-between"
            >
              <div>
                <div className="text-[11px] text-[#64748B]">{item.label}</div>
                <div className="text-lg font-bold text-[#1E293B]">{item.val}</div>
              </div>
              {item.icon}
            </div>
          ))}
        </div>

        {/* Screen 24 Monthly Bookings Vertical Bar Chart + Technician Performance */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#1E293B] flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#2563EB]" />
                <span>Monthly Bookings</span>
              </h2>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563EB]">
                <CalendarCheck className="w-3.5 h-3.5" />
                {jobs.length} Total
              </span>
            </div>

            {monthKeys.length === 0 ? (
              <p className="text-xs text-[#64748B]">No bookings recorded yet.</p>
            ) : (
              <div className="h-44 flex items-end gap-3 pt-4 border-b border-[#E2E8F0] pb-2">
                {monthKeys.map((m) => {
                  const b = monthlyBuckets[m];
                  const barPct = Math.max(18, Math.round((b.count / maxMonthCount) * 100));
                  return (
                    <div key={m} className="flex-1 flex flex-col items-center justify-end gap-1.5 h-full">
                      <span className="text-[10px] font-bold text-[#2563EB]">{b.count}</span>
                      <div
                        className="w-full max-w-[36px] rounded-t-lg bg-[#2563EB] transition-all"
                        style={{ height: `${barPct}%` }}
                        title={`${m}: ${b.count} jobs`}
                      />
                      <span className="text-[11px] font-medium text-[#64748B]">{m}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-bold text-[#1E293B] flex items-center gap-2">
              <Award className="w-4 h-4 text-[#F59E0B]" />
              <span>Job Completion &amp; Technician Performance</span>
            </h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 text-xs">
                <span className="text-[#64748B]">Completion Rate</span>
                <span className="font-bold text-[#16A34A]">
                  {jobs.length > 0 ? Math.round((completedJobs.length / jobs.length) * 100) : 0}% (
                  {completedJobs.length}/{jobs.length})
                </span>
              </div>
              {technicians.map((tech) => (
                <div key={tech.id} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-[#1E293B]">{tech.name}</span>
                      <span className="text-[#B45309] font-bold">
                      {Number(tech.rating_avg ?? 5).toFixed(1)}/5 ({tech.rating_count ?? 0})
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#E2E8F0] overflow-hidden">
                    <div
                      className="h-full bg-[#16A34A]"
                      style={{ width: `${Math.min(100, (Number(tech.rating_avg ?? 5) / 5) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Recent Bookings & Customers & Service Centers */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div
            id="jobs"
            className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 space-y-3"
          >
            <h3 className="text-sm font-bold text-[#1E293B] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#2563EB]" /> Recent Bookings ({jobs.length})
            </h3>
            <div className="space-y-2 max-h-52 overflow-y-auto">
              {jobs.slice(0, 6).map((j) => (
                <Link
                  key={j.id}
                  href={`/job-cards/${j.id}`}
                  className="block rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3 hover:border-[#2563EB]"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#2563EB]">
                      {j.booking_reference || j.job_number}
                    </span>
                    <span className="text-[11px] text-[#64748B] capitalize">
                      {j.status.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-[#1E293B] mt-1">
                    {j.service_type || 'General Service'} •{' '}
                    {j.vehicle
                      ? `${j.vehicle.year} ${j.vehicle.make} ${j.vehicle.model}`
                      : 'Vehicle'}
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div
            id="customers"
            className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 space-y-3"
          >
            <h3 className="text-sm font-bold text-[#1E293B] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#2563EB]" /> Customers ({customers.length})
            </h3>
            <div className="space-y-2 max-h-52 overflow-y-auto">
              {customers.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3 text-xs"
                >
                  <div className="font-bold text-[#1E293B]">{c.full_name}</div>
                  <div className="text-[11px] text-[#64748B]">{c.email}</div>
                </div>
              ))}
            </div>
          </div>

          <div
            id="centers"
            className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 space-y-3"
          >
            <h3 className="text-sm font-bold text-[#1E293B] flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#2563EB]" /> Service Centers ({garages.length})
            </h3>
            <div className="space-y-2 max-h-52 overflow-y-auto">
              {garages.map((g) => (
                <div
                  key={g.id}
                  className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3 text-xs"
                >
                  <div className="font-bold text-[#1E293B]">{g.name}</div>
                  <div className="text-[11px] text-[#64748B]">{g.address}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div id="bookings" className="hidden" />
        <div
          id="settings"
          className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]"
        >
          <span>Role-based security &amp; RLS verification active across all Supabase tables.</span>
          <Link
            href="/admin/reports"
            className="text-[#2563EB] font-semibold hover:underline inline-flex items-center gap-1"
          >
            <FileText className="w-3.5 h-3.5" /> View Full Reports
          </Link>
        </div>
      </div>
    </DashboardShell>
  );
}
