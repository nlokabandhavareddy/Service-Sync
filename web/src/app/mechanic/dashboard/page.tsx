'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  Building2,
  Camera,
  Car,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  DollarSign,
  FileText,
  MessageSquare,
  Wrench,
} from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useAuth } from '@/context/auth-context';
import { getMechanicNavItems } from '@/lib/nav-items';
import { store } from '@/lib/supabase/client';
import { Job, ServiceBay, STAGE_CONFIG, Technician } from '@/types/database';

export default function MechanicDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [myTech, setMyTech] = useState<Technician | undefined>(undefined);
  const [assignedJobs, setAssignedJobs] = useState<Job[]>([]);
  const [bays, setBays] = useState<ServiceBay[]>([]);

  const loadData = useCallback(() => {
    if (!user) return;
    const techs = store.getTechnicians();
    const matchedTech = techs.find(
      (t) =>
        t.profile_id === user.id ||
        t.name.toLowerCase() === user.full_name.toLowerCase()
    );
    setMyTech(matchedTech);

    const allJobs = store.getJobs();
    const myJobs = matchedTech
      ? allJobs.filter((j) => j.technician_id === matchedTech.id)
      : [];
    setAssignedJobs(myJobs);
    setBays(
      matchedTech ? store.getServiceBays(matchedTech.garage_id) : store.getServiceBays()
    );
  }, [user]);

  useEffect(() => {
    loadData();
    const unsubs = [
      store.subscribe('jobs', loadData),
      store.subscribe('technicians', loadData),
      store.subscribe('estimate_items', loadData),
      store.subscribe('service_bays', loadData),
    ];
    return () => unsubs.forEach((u) => u());
  }, [loadData]);

  const activeJobs = assignedJobs.filter(
    (j) => j.status !== 'completed' && j.status !== 'cancelled'
  );
  const completedJobs = assignedJobs.filter(
    (j) => j.status === 'completed' || j.status === 'ready'
  );
  const pendingApprovalJobs = activeJobs.filter((j) =>
    (j.estimate_items || []).some((ei) => ei.status === 'pending')
  );
  const primaryJob = activeJobs[0] || assignedJobs[0];

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-sm text-[#64748B]">
        Loading Mechanic Dashboard...
      </div>
    );
  }

  return (
    <DashboardShell
      title="Mechanic Dashboard"
      subtitle={myTech ? `${myTech.name} • ${myTech.specialization}` : user?.full_name}
      navItems={getMechanicNavItems({ primaryJobId: primaryJob?.id })}
    >
      <div className="space-y-5">
        {/* Screen 22 Welcome Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B]">
              Welcome, {user?.full_name || 'Technician'}
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B]">
              {myTech
                ? `${myTech.specialization} • Rating: ${Number(myTech.rating_avg ?? 5).toFixed(1)}/5 (${myTech.rating_count ?? 0} reviews)`
                : 'Approved technician profile linked to your shop center.'}
            </p>
          </div>
          <Link
            href="/mechanic/jobs"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white shrink-0"
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>Open Job Workspace</span>
          </Link>
        </div>

        {/* Screen 22 Light-Tinted KPI Tiles */}
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 sm:gap-4">
          <div className="rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] p-3.5 sm:p-4 space-y-1">
            <div className="w-7 h-7 rounded-lg bg-[#DBEAFE] flex items-center justify-center text-[#2563EB]">
              <Wrench className="w-4 h-4" />
            </div>
            <div className="text-xl sm:text-2xl font-extrabold text-[#1E293B]">
              {assignedJobs.length}
            </div>
            <div className="text-[11px] sm:text-xs font-semibold text-[#2563EB]">Assigned</div>
          </div>

          <div className="rounded-2xl bg-[#E0F2FE] border border-[#BAE6FD] p-3.5 sm:p-4 space-y-1">
            <div className="w-7 h-7 rounded-lg bg-[#BAE6FD] flex items-center justify-center text-[#0284C7]">
              <Activity className="w-4 h-4" />
            </div>
            <div className="text-xl sm:text-2xl font-extrabold text-[#1E293B]">
              {activeJobs.length}
            </div>
            <div className="text-[11px] sm:text-xs font-semibold text-[#0284C7]">Active</div>
          </div>

          <div className="rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] p-3.5 sm:p-4 space-y-1">
            <div className="w-7 h-7 rounded-lg bg-[#FEF3C7] flex items-center justify-center text-[#B45309]">
              <Clock className="w-4 h-4" />
            </div>
            <div className="text-xl sm:text-2xl font-extrabold text-[#1E293B]">
              {pendingApprovalJobs.length}
            </div>
            <div className="text-[11px] sm:text-xs font-semibold text-[#B45309]">Pending</div>
          </div>

          <div className="hidden sm:block rounded-2xl bg-[#F0FDF4] border border-[#BBF7D0] p-4 space-y-1">
            <div className="w-7 h-7 rounded-lg bg-[#DCFCE7] flex items-center justify-center text-[#16A34A]">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div className="text-2xl font-extrabold text-[#1E293B]">{completedJobs.length}</div>
            <div className="text-xs font-semibold text-[#16A34A]">Completed</div>
          </div>
        </div>

        {/* Screen 22 Recent Jobs Section */}
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#1E293B]">Recent Jobs</h2>
            <Link
              href="/mechanic/jobs"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {assignedJobs.length === 0 ? (
            <div className="rounded-xl bg-[#F8FAFC] border border-dashed border-[#E2E8F0] p-8 text-center text-xs text-[#64748B]">
              No vehicles are currently assigned to your technician account.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {assignedJobs.map((job) => {
                const stageMeta = STAGE_CONFIG[job.status] || STAGE_CONFIG.checked_in;
                const pendingCount = (job.estimate_items || []).filter(
                  (i) => i.status === 'pending'
                ).length;

                return (
                  <div
                    key={job.id}
                    className="rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-16 h-12 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] overflow-hidden shrink-0 flex items-center justify-center">
                          {job.vehicle?.image_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={job.vehicle.image_url}
                              alt="Vehicle"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Car className="w-5 h-5 text-[#2563EB]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-bold text-[#2563EB]">
                              {job.job_number}
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#FFFFFF] border border-[#E2E8F0] text-[#1E293B]">
                              {stageMeta.label}
                            </span>
                            {pendingCount > 0 && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#FEF3C7] text-[#B45309]">
                                {pendingCount} Pending
                              </span>
                            )}
                          </div>
                          <h3 className="text-sm font-bold text-[#1E293B] truncate mt-0.5">
                            {job.vehicle
                              ? `${job.vehicle.year} ${job.vehicle.make} ${job.vehicle.model}`
                              : 'Assigned Vehicle'}
                          </h3>
                          <p className="text-[11px] text-[#64748B] truncate">
                            {job.customer?.full_name || 'Owner'} • {job.bay_number}
                          </p>
                        </div>
                      </div>

                      <Link
                        href="/mechanic/jobs"
                        className="px-3 py-1.5 rounded-full text-[11px] font-semibold bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#2563EB] shrink-0"
                      >
                        Update Status
                      </Link>
                    </div>

                    <p className="text-xs text-[#1E293B] bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl px-3 py-2">
                      {job.customer_concern || 'Standard multi-point inspection requested.'}
                    </p>

                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={`/job-cards/${job.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-semibold bg-[#FFFFFF] border border-[#E2E8F0] text-[#1E293B]"
                      >
                        <FileText className="w-3 h-3 text-[#2563EB]" />
                        <span>Job Card</span>
                      </Link>
                      <Link
                        href={`/job-cards/${job.id}/inspection`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-semibold bg-[#EFF6FF] text-[#2563EB]"
                      >
                        <Camera className="w-3 h-3" />
                        <span>Inspect ({job.media?.length || 0})</span>
                      </Link>
                      <Link
                        href={`/job-cards/${job.id}/estimate`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-semibold bg-[#FEF3C7] text-[#B45309]"
                      >
                        <DollarSign className="w-3 h-3" />
                        <span>Estimate</span>
                      </Link>
                      <Link
                        href={`/messages/${job.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-semibold bg-[#DBEAFE] text-[#2563EB]"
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

        {/* Service Bay Overview */}
        <div
          id="bays"
          className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#1E293B] flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#2563EB]" />
              <span>Service Bay Status</span>
            </h2>
          </div>
          {bays.length === 0 ? (
            <p className="text-xs text-[#64748B]">
              Bay assignments will appear when configured by your admin.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {bays.map((b) => (
                <div
                  key={b.id}
                  className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#1E293B]">{b.bay_name}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                        b.status === 'available'
                          ? 'bg-[#DCFCE7] text-[#16A34A]'
                          : b.status === 'occupied'
                          ? 'bg-[#FEF3C7] text-[#B45309]'
                          : 'bg-[#FEE2E2] text-[#DC2626]'
                      }`}
                    >
                      {b.status}
                    </span>
                  </div>
                  <div className="text-xs text-[#64748B]">{b.bay_type}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div id="approvals" className="hidden" />
      </div>
    </DashboardShell>
  );
}
