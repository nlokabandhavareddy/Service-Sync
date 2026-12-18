'use client';

import React, { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertCircle,
  Camera,
  Car,
  CheckCircle2,
  ClipboardList,
  DollarSign,
  FileText,
  MessageSquare,
  ShieldCheck,
  User,
  Wrench,
} from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useAuth } from '@/context/auth-context';
import { getAdminNavItems, getCustomerNavItems, getMechanicNavItems } from '@/lib/nav-items';
import { store } from '@/lib/supabase/client';
import { Job, JobStatus, STAGE_CONFIG } from '@/types/database';

const JOB_CARD_STAGES: { status: JobStatus; label: string }[] = [
  { status: 'checked_in', label: 'Checked In' },
  { status: 'inspection', label: 'Inspection' },
  { status: 'awaiting_approval', label: 'Awaiting Approval' },
  { status: 'in_progress', label: 'Repair In Progress' },
  { status: 'quality_check', label: 'Quality Check' },
  { status: 'ready', label: 'Ready for Pickup' },
];

export default function DigitalJobCardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { user, role } = useAuth();
  const [job, setJob] = useState<Job | undefined>(undefined);
  const [statusNote, setStatusNote] = useState('');
  const [statusError, setStatusError] = useState<string | null>(null);
  const [statusSuccess, setStatusSuccess] = useState<string | null>(null);

  const loadJob = useCallback(() => {
    setJob(store.getJobById(id));
  }, [id]);

  useEffect(() => {
    loadJob();
    const unsubs = [
      store.subscribe('jobs', loadJob),
      store.subscribe('estimate_items', loadJob),
      store.subscribe('media', loadJob),
      store.subscribe('job_events', loadJob),
    ];
    return () => unsubs.forEach((u) => u());
  }, [loadJob]);

  const navItems =
    role === 'admin'
      ? getAdminNavItems()
      : role === 'mechanic'
      ? getMechanicNavItems({ primaryJobId: id })
      : getCustomerNavItems({ primaryJobId: id });

  if (!job) {
    return (
      <DashboardShell title="Digital Job Card" subtitle="Loading record" navItems={navItems}>
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] p-10 text-center text-sm text-[#64748B]">
          Loading Digital Job Card...
        </div>
      </DashboardShell>
    );
  }

  const canAccess =
    role === 'admin' ||
    (role === 'customer' && user?.id === job.customer_id) ||
    role === 'mechanic';

  const canMechanicModify =
    role === 'admin' ||
    (role === 'mechanic' &&
      (!job.technician ||
        !user ||
        job.technician.profile_id === user.id ||
        job.technician.name === user.full_name));

  if (!canAccess) {
    return (
      <DashboardShell title="Restricted Job Card" subtitle="Access Denied" navItems={navItems}>
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#FECACA] p-8 text-center space-y-2">
          <AlertCircle className="w-8 h-8 text-[#DC2626] mx-auto" />
          <h2 className="text-lg font-bold text-[#1E293B]">Unauthorized Job Card Access</h2>
          <p className="text-xs text-[#64748B]">
            You may only view Digital Job Cards associated with your account or shop assignments.
          </p>
        </div>
      </DashboardShell>
    );
  }

  const stageMeta = STAGE_CONFIG[job.status] || STAGE_CONFIG.checked_in;
  const isFinalized = job.status === 'completed';

  const handleStatusChange = (nextStatus: JobStatus) => {
    setStatusError(null);
    setStatusSuccess(null);
    const res = store.updateJobStatus(
      job.id,
      nextStatus,
      statusNote.trim() || undefined,
      user?.full_name || 'Technician'
    );
    if (!res.success) {
      setStatusError(res.error || 'Unable to update status.');
      return;
    }
    setStatusNote('');
    setStatusSuccess(`Updated status to ${STAGE_CONFIG[nextStatus]?.label || nextStatus}`);
  };

  return (
    <DashboardShell
      title={`Job Card ${job.job_number}`}
      subtitle={job.booking_reference ? `Ref: ${job.booking_reference}` : 'Shared Digital Job Card'}
      navItems={navItems}
    >
      <div className="space-y-5">
        {/* Screen 12 Top Vehicle & Status Summary Card */}
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#EFF6FF] text-[#2563EB]">
                {job.job_number}
              </span>
              {job.booking_reference && (
                <span className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#F8FAFC] border border-[#E2E8F0] text-[#64748B]">
                  Ref: {job.booking_reference}
                </span>
              )}
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#DCFCE7] text-[#16A34A]">
              {stageMeta.label}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="w-20 h-14 rounded-xl bg-[#EFF6FF] border border-[#E2E8F0] overflow-hidden shrink-0 flex items-center justify-center">
              {job.vehicle?.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={job.vehicle.image_url}
                  alt="Vehicle"
                  className="w-full h-full object-cover"
                />
              ) : (
                <Car className="w-6 h-6 text-[#2563EB]" />
              )}
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold text-[#1E293B] truncate">
                {job.vehicle
                  ? `${job.vehicle.year} ${job.vehicle.make} ${job.vehicle.model}`
                  : 'Shared Digital Job Card'}
              </h1>
              <p className="text-xs text-[#64748B]">
                {job.vehicle?.license_plate || 'Registered Vehicle'} • {job.garage?.name || 'Service Center'} • {job.bay_number}
              </p>
            </div>
          </div>

          {/* Action Shortcuts Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
            <Link
              href={`/job-cards/${job.id}/inspection`}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold bg-[#EFF6FF] text-[#2563EB] hover:bg-[#DBEAFE]"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Inspection ({job.media?.length || 0})</span>
            </Link>
            <Link
              href={`/job-cards/${job.id}/estimate`}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#B45309] hover:bg-[#FDE68A]"
            >
              <DollarSign className="w-3.5 h-3.5" />
              <span>Estimate ({job.estimate_items?.length || 0})</span>
            </Link>
            <Link
              href={`/customer/tracking/${job.id}`}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold bg-[#F8FAFC] border border-[#E2E8F0] text-[#1E293B]"
            >
              <Activity className="w-3.5 h-3.5 text-[#16A34A]" />
              <span>Live Tracking</span>
            </Link>
            <Link
              href={`/messages/${job.id}`}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold bg-[#2563EB] text-white"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Chat</span>
            </Link>
          </div>
        </div>

        {/* Customer, Mechanic & Complaint Icon Rows matching Screen 12 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-4 flex items-start gap-3">
            <div className="w-9 h-9 rounded-full bg-[#EFF6FF] flex items-center justify-center text-[#2563EB] shrink-0">
              <User className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#64748B]">Customer</div>
              <div className="text-sm font-bold text-[#1E293B]">
                {job.customer?.full_name || 'Vehicle Owner'}
              </div>
              <div className="text-xs text-[#64748B]">
                {(job.intake_mileage ?? job.vehicle?.mileage ?? 0).toLocaleString()} mi
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-4 flex items-start gap-3">
            <div className="w-9 h-9 rounded-full bg-[#EFF6FF] flex items-center justify-center text-[#2563EB] shrink-0">
              <Wrench className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#64748B]">Assigned Mechanic</div>
              <div className="text-sm font-bold text-[#1E293B]">
                {job.technician?.name || 'Awaiting Assignment'}
              </div>
              <div className="text-xs text-[#2563EB] font-semibold">{job.bay_number}</div>
            </div>
          </div>

          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-4 flex items-start gap-3">
            <div className="w-9 h-9 rounded-full bg-[#F0FDF4] flex items-center justify-center text-[#16A34A] shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-[#64748B]">Vehicle Complaint</div>
              <div className="text-xs font-medium text-[#1E293B] line-clamp-2">
                {job.customer_concern || 'Scheduled preventive inspection and multi-point check.'}
              </div>
            </div>
          </div>
        </div>

        {/* Screen 12 Vertical 6-Stage Stepper + Mechanic Update Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 space-y-4">
            <h2 className="text-base font-bold text-[#1E293B]">Service Stages</h2>
            <div className="space-y-3">
              {JOB_CARD_STAGES.map((st, idx) => {
                const stMeta = STAGE_CONFIG[st.status];
                const completed = stageMeta.stepIndex > stMeta.stepIndex || job.status === 'completed';
                const current = job.status === st.status;
                return (
                  <div key={st.status} className="flex items-center gap-3 relative">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border-2 ${
                        completed
                          ? 'bg-[#16A34A] border-[#16A34A] text-white'
                          : current
                          ? 'bg-[#2563EB] border-[#2563EB] text-white'
                          : 'bg-[#FFFFFF] border-[#CBD5E1] text-[#94A3B8]'
                      }`}
                    >
                      {completed ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <span className="text-[10px] font-bold">{idx + 1}</span>
                      )}
                    </div>
                    <span
                      className={`text-xs font-semibold ${
                        current ? 'text-[#2563EB]' : completed ? 'text-[#1E293B]' : 'text-[#64748B]'
                      }`}
                    >
                      {st.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            {(role === 'mechanic' || role === 'admin') && (
              <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <h2 className="text-base font-bold text-[#1E293B]">
                      Update Digital Job Card Stage
                    </h2>
                    <p className="text-xs text-[#64748B]">
                      Advancing to Repair In Progress requires approval of all pending estimates.
                    </p>
                  </div>
                  {!canMechanicModify && (
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#FEE2E2] text-[#DC2626]">
                      Read-Only (Other Technician)
                    </span>
                  )}
                </div>

                {statusError && (
                  <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#DC2626] flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" />
                    <span>{statusError}</span>
                  </div>
                )}

                {statusSuccess && (
                  <div className="p-3 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-xs text-[#16A34A] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{statusSuccess}</span>
                  </div>
                )}

                <input
                  type="text"
                  disabled={!canMechanicModify || isFinalized}
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="Optional mechanic stage update note..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#1E293B] disabled:opacity-50"
                />

                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      'checked_in',
                      'inspection',
                      'awaiting_approval',
                      'in_progress',
                      'quality_check',
                      'ready',
                      'completed',
                    ] as JobStatus[]
                  ).map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={!canMechanicModify || isFinalized}
                      onClick={() => handleStatusChange(st)}
                      className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-colors disabled:opacity-40 ${
                        job.status === st
                          ? 'bg-[#2563EB] text-white'
                          : 'bg-[#EFF6FF] text-[#2563EB] hover:bg-[#DBEAFE]'
                      }`}
                    >
                      {STAGE_CONFIG[st]?.label || st}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Repair Items + Timeline */}
            <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#1E293B] flex items-center gap-2">
                  <ClipboardList className="w-4 h-4 text-[#2563EB]" />
                  <span>Repair Items</span>
                </h2>
                <Link
                  href={`/job-cards/${job.id}/estimate`}
                  className="text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  Full Estimate
                </Link>
              </div>

              {!job.estimate_items || job.estimate_items.length === 0 ? (
                <p className="text-xs text-[#64748B]">No repair line items added yet.</p>
              ) : (
                <div className="space-y-2">
                  {job.estimate_items.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-xs font-bold text-[#1E293B]">{item.name}</div>
                        <div className="text-[11px] text-[#64748B]">{item.reason}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-xs font-bold text-[#1E293B]">
                          ${item.total_cost.toFixed(2)}
                        </div>
                        <span
                          className={`text-[10px] font-semibold uppercase ${
                            item.status === 'approved'
                              ? 'text-[#16A34A]'
                              : item.status === 'declined'
                              ? 'text-[#DC2626]'
                              : 'text-[#F59E0B]'
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 space-y-3">
              <h2 className="text-base font-bold text-[#1E293B] flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#2563EB]" />
                <span>Service Timeline</span>
              </h2>
              {!job.events || job.events.length === 0 ? (
                <p className="text-xs text-[#64748B]">Timeline events will appear here.</p>
              ) : (
                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                  {job.events.map((evt) => (
                    <div
                      key={evt.id}
                      className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#1E293B]">{evt.title}</span>
                        <span className="text-[11px] text-[#64748B]">
                          {new Date(evt.created_at).toLocaleString()}
                        </span>
                      </div>
                      {evt.description && (
                        <p className="text-xs text-[#64748B]">{evt.description}</p>
                      )}
                      {evt.actor_name && (
                        <div className="text-[11px] text-[#2563EB]">By {evt.actor_name}</div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
