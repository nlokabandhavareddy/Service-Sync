'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  CalendarPlus,
  Car,
  CheckCircle2,
  ChevronRight,
  Clock,
  DollarSign,
  FileText,
  History,
  MessageSquare,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { NearbyServiceCentersSection } from '@/components/garages/NearbyServiceCentersSection';
import { useAuth } from '@/context/auth-context';
import { getCustomerNavItems } from '@/lib/nav-items';
import { store } from '@/lib/supabase/client';
import { Job, STAGE_CONFIG, Vehicle } from '@/types/database';

export default function CustomerDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadData = useCallback(() => {
    if (!user) return;
    setVehicles(store.getVehicles(user.id));
    setJobs(store.getJobs().filter((j) => j.customer_id === user.id));
  }, [user]);

  useEffect(() => {
    loadData();
    const unsubs = [
      store.subscribe('vehicles', loadData),
      store.subscribe('jobs', loadData),
      store.subscribe('estimate_items', loadData),
      store.subscribe('ratings', loadData),
    ];
    return () => unsubs.forEach((u) => u());
  }, [loadData]);

  useEffect(() => {
    if (!user) return;
    const unread = store.getNotifications().filter((n) => !n.read).length;
    setUnreadCount(unread);
  }, [user, jobs]);

  const activeJobs = jobs.filter((j) => j.status !== 'completed' && j.status !== 'cancelled');
  const completedJobs = jobs.filter((j) => j.status === 'completed' || j.status === 'ready');
  const pendingApprovalItems = activeJobs.flatMap((j) =>
    (j.estimate_items || [])
      .filter((ei) => ei.status === 'pending')
      .map((ei) => ({ ...ei, jobNumber: j.job_number, jobId: j.id }))
  );

  const primaryJob = activeJobs[0] || jobs[0];

  const navItems = getCustomerNavItems({
    primaryJobId: primaryJob?.id,
    unreadNotifications: unreadCount,
    pendingEstimates: pendingApprovalItems.length,
  });

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-sm text-[#64748B]">
        Loading your ServiceSync customer workspace...
      </div>
    );
  }

  return (
    <DashboardShell
      title="Customer Portal"
      subtitle={user?.full_name || 'Vehicle Owner'}
      navItems={navItems}
    >
      <div className="space-y-6">
        {/* Screen 8 Greeting Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B]">
              Hello, {user?.full_name || 'Vehicle Owner'}
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B]">
              Your vehicles, active services &amp; live transparency approvals
            </p>
          </div>
          <Link
            href="/customer/book-service"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors shrink-0"
          >
            <CalendarPlus className="w-4 h-4" />
            <span>Book Service</span>
          </Link>
        </div>

        {/* Screen 8 Blue KPI Tiles Row */}
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 sm:gap-4">
          <Link
            href="/customer/vehicles"
            className="rounded-2xl bg-[#2563EB] text-white p-3.5 sm:p-4 shadow-sm hover:bg-[#1D4ED8] transition-colors flex flex-col justify-between"
          >
            <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center mb-2">
              <Car className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-bold leading-none">{vehicles.length}</div>
              <div className="text-[11px] sm:text-xs text-blue-100 mt-1 font-medium">Vehicles</div>
            </div>
          </Link>

          <Link
            href={primaryJob ? `/customer/tracking/${primaryJob.id}` : '/customer/book-service'}
            className="rounded-2xl bg-[#3B82F6] text-white p-3.5 sm:p-4 shadow-sm hover:bg-[#2563EB] transition-colors flex flex-col justify-between"
          >
            <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center mb-2">
              <Wrench className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-bold leading-none">{activeJobs.length}</div>
              <div className="text-[11px] sm:text-xs text-blue-100 mt-1 font-medium">
                Active Service
              </div>
            </div>
          </Link>

          <Link
            href={
              pendingApprovalItems[0]
                ? `/job-cards/${pendingApprovalItems[0].jobId}/estimate`
                : '/customer/service-history'
            }
            className="rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] text-[#1E293B] p-3.5 sm:p-4 hover:border-[#2563EB] transition-colors flex flex-col justify-between"
          >
            <div className="w-8 h-8 rounded-xl bg-[#DBEAFE] flex items-center justify-center mb-2">
              <Clock className="w-4 h-4 text-[#2563EB]" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-bold leading-none text-[#2563EB]">
                {pendingApprovalItems.length}
              </div>
              <div className="text-[11px] sm:text-xs text-[#64748B] mt-1 font-medium">Pending</div>
            </div>
          </Link>

          <Link
            href="/customer/service-history"
            className="hidden sm:flex rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] text-[#1E293B] p-4 shadow-sm hover:border-[#2563EB] transition-colors flex-col justify-between"
          >
            <div className="w-8 h-8 rounded-xl bg-[#DCFCE7] flex items-center justify-center mb-2">
              <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
            </div>
            <div>
              <div className="text-2xl font-bold leading-none">{completedJobs.length}</div>
              <div className="text-xs text-[#64748B] mt-1 font-medium">Completed</div>
            </div>
          </Link>
        </div>

        {/* Quick Actions Row */}
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-4 sm:p-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-3">
            Quick Actions
          </h2>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
            <Link
              href="/customer/book-service"
              className="flex flex-col items-center gap-2 p-2 rounded-xl hover:bg-[#F8FAFC] transition-colors text-center"
            >
              <div className="w-11 h-11 rounded-full bg-[#EFF6FF] border border-[#DBEAFE] flex items-center justify-center text-[#2563EB]">
                <CalendarPlus className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold text-[#1E293B]">Book Service</span>
            </Link>

            <Link
              href={primaryJob ? `/customer/tracking/${primaryJob.id}` : '/customer/service-centers'}
              className="flex flex-col items-center gap-2 p-2 rounded-xl hover:bg-[#F8FAFC] transition-colors text-center"
            >
              <div className="w-11 h-11 rounded-full bg-[#EFF6FF] border border-[#DBEAFE] flex items-center justify-center text-[#2563EB]">
                <Activity className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold text-[#1E293B]">Track Service</span>
            </Link>

            <Link
              href="/customer/service-history"
              className="flex flex-col items-center gap-2 p-2 rounded-xl hover:bg-[#F8FAFC] transition-colors text-center"
            >
              <div className="w-11 h-11 rounded-full bg-[#EFF6FF] border border-[#DBEAFE] flex items-center justify-center text-[#2563EB]">
                <History className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold text-[#1E293B]">History</span>
            </Link>

            <Link
              href="/customer/payments"
              className="hidden sm:flex flex-col items-center gap-2 p-2 rounded-xl hover:bg-[#F8FAFC] transition-colors text-center"
            >
              <div className="w-11 h-11 rounded-full bg-[#EFF6FF] border border-[#DBEAFE] flex items-center justify-center text-[#2563EB]">
                <DollarSign className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold text-[#1E293B]">Payments</span>
            </Link>
          </div>
        </div>

        {/* Automatic Customer Location & Nearby Service Centers (Section 7) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-bold text-[#1E293B]">
              Nearby Service Centers
            </h2>
            <Link
              href="/customer/service-centers"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <NearbyServiceCentersSection compact defaultShowMap={false} />
        </section>

        {/* My Vehicles Preview Card (matches Screen 8 My Vehicles section) */}
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-4 sm:p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#1E293B]">My Vehicles</h2>
            <Link
              href="/customer/vehicles"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {vehicles.length === 0 ? (
            <div className="rounded-xl bg-[#F8FAFC] border border-dashed border-[#CBD5E1] p-6 text-center space-y-2">
              <Car className="w-7 h-7 text-[#2563EB] mx-auto" />
              <p className="text-xs text-[#64748B]">No vehicles added yet.</p>
              <Link
                href="/customer/vehicles"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#2563EB] text-white"
              >
                + Add Vehicle
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {vehicles.slice(0, 2).map((v) => (
                <Link
                  key={v.id}
                  href={`/customer/book-service?vehicleId=${v.id}`}
                  className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#2563EB] p-3 flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-16 h-12 rounded-lg bg-[#FFFFFF] border border-[#E2E8F0] overflow-hidden shrink-0 flex items-center justify-center">
                      {v.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={v.image_url}
                          alt={`${v.make} ${v.model}`}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Car className="w-5 h-5 text-[#2563EB]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#1E293B] truncate">
                        {v.year} {v.make} {v.model}
                      </div>
                      <div className="text-xs text-[#64748B]">
                        <span className="font-semibold text-[#2563EB]">{v.license_plate}</span>
                        {v.mileage ? ` • ${v.mileage.toLocaleString()} mi` : ''}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#94A3B8] shrink-0" />
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Active Service Job + Pending Repair Estimates */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#1E293B] flex items-center gap-2">
                <Wrench className="w-4 h-4 text-[#2563EB]" />
                <span>Active Service Progress</span>
              </h2>
              {primaryJob && (
                <Link
                  href={`/job-cards/${primaryJob.id}`}
                  className="text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  Open Job Card
                </Link>
              )}
            </div>

            {activeJobs.length === 0 ? (
              <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-6 text-center space-y-2">
                <p className="text-xs text-[#64748B]">No active service jobs right now.</p>
                <Link
                  href="/customer/service-centers"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  Find nearby service centers
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {activeJobs.map((job) => {
                  const stageMeta = STAGE_CONFIG[job.status] || STAGE_CONFIG.checked_in;
                  const pct = Math.min(100, Math.round((stageMeta.stepIndex / 6) * 100));
                  return (
                    <div
                      key={job.id}
                      className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-[#2563EB]">{job.job_number}</span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#DBEAFE] text-[#2563EB]">
                              {stageMeta.label}
                            </span>
                          </div>
                          <h3 className="text-sm font-bold text-[#1E293B] mt-1">
                            {job.vehicle
                              ? `${job.vehicle.year} ${job.vehicle.make} ${job.vehicle.model}`
                              : 'Vehicle Service'}
                          </h3>
                          <p className="text-[11px] text-[#64748B]">
                            {job.garage?.name || 'Service Center'} • {job.bay_number}
                          </p>
                        </div>
                        <span className="text-xs font-bold text-[#2563EB]">{pct}%</span>
                      </div>

                      <div className="h-2 rounded-full bg-[#E2E8F0] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#2563EB] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        <Link
                          href={`/customer/tracking/${job.id}`}
                          className="px-3 py-1.5 rounded-full text-[11px] font-semibold bg-[#2563EB] text-white"
                        >
                          Live Tracking
                        </Link>
                        <Link
                          href={`/job-cards/${job.id}/inspection`}
                          className="px-3 py-1.5 rounded-full text-[11px] font-semibold bg-[#EFF6FF] text-[#2563EB]"
                        >
                          Visual Proof
                        </Link>
                        <Link
                          href={`/messages/${job.id}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-semibold bg-[#FFFFFF] border border-[#E2E8F0] text-[#1E293B]"
                        >
                          <MessageSquare className="w-3 h-3" />
                          <span>Chat</span>
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Pending Repair Estimates */}
          <div className="lg:col-span-5 rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 space-y-4">
            <h2 className="text-base font-bold text-[#1E293B] flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#F59E0B]" />
              <span>Pending Estimates</span>
            </h2>

            {pendingApprovalItems.length === 0 ? (
              <div className="rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] p-4 text-xs text-[#16A34A] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>All repair estimates are up to date.</span>
              </div>
            ) : (
              <div className="space-y-2.5">
                {pendingApprovalItems.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl bg-[#FFFBEB] border border-[#FDE68A] p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-[#1E293B]">{item.name}</div>
                        <div className="text-[11px] text-[#64748B]">Job {item.jobNumber}</div>
                      </div>
                      <span className="text-sm font-bold text-[#B45309]">
                        ${item.total_cost.toFixed(2)}
                      </span>
                    </div>
                    <Link
                      href={`/job-cards/${item.jobId}/estimate`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Review &amp; Approve Estimate</span>
                    </Link>
                  </div>
                ))}
              </div>
            )}

            {/* Upcoming Service Reminders */}
            <div className="pt-3 border-t border-[#E2E8F0] space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                Service Reminders
              </h3>
              {vehicles.slice(0, 2).map((v) => (
                <div
                  key={`rem-${v.id}`}
                  className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-3.5 py-2.5 flex items-center justify-between text-xs"
                >
                  <span className="font-medium text-[#1E293B] truncate">
                    {v.make} {v.model} ({v.license_plate})
                  </span>
                  <span className="text-[11px] font-semibold text-[#2563EB] shrink-0">
                    Periodic Check
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
