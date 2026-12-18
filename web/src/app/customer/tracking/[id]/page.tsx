'use client';

import React, { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  MessageSquare,
  Wrench,
} from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useAuth } from '@/context/auth-context';
import { getCustomerNavItems } from '@/lib/nav-items';
import { store } from '@/lib/supabase/client';
import { Job, JobStatus, STAGE_CONFIG } from '@/types/database';

const SIX_STAGES: { key: JobStatus; label: string; desc: string }[] = [
  { key: 'checked_in', label: 'Checked In', desc: 'Vehicle booked into intake bay' },
  { key: 'inspection', label: 'Inspection', desc: 'Technician capturing diagnostic media' },
  {
    key: 'awaiting_approval',
    label: 'Awaiting Approval',
    desc: 'Owner reviewing transparent cost estimate',
  },
  { key: 'in_progress', label: 'Repair In Progress', desc: 'Authorized work actively underway' },
  { key: 'quality_check', label: 'Quality Check', desc: 'Final safety inspection & road test' },
  { key: 'ready', label: 'Ready for Pickup', desc: 'Verified complete and ready at service bay' },
];

export default function LiveServiceTrackingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { role } = useAuth();
  const [job, setJob] = useState<Job | undefined>(undefined);

  const loadJob = useCallback(() => {
    setJob(store.getJobById(id));
  }, [id]);

  useEffect(() => {
    loadJob();
    const unsubs = [
      store.subscribe('jobs', loadJob),
      store.subscribe('job_events', loadJob),
      store.subscribe('estimate_items', loadJob),
    ];
    return () => unsubs.forEach((u) => u());
  }, [loadJob]);

  const navItems = getCustomerNavItems({ primaryJobId: id });

  if (!job) {
    return (
      <DashboardShell title="Live Tracking" subtitle="Loading status" navItems={navItems}>
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] p-10 text-center text-sm text-[#64748B]">
          Loading service tracking...
        </div>
      </DashboardShell>
    );
  }

  const stageMeta = STAGE_CONFIG[job.status] || STAGE_CONFIG.checked_in;
  const currentStep = job.status === 'completed' ? 6 : stageMeta.stepIndex;
  const progressPct = Math.min(100, Math.round((currentStep / 6) * 100));

  // SVG Ring math
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progressPct / 100) * circumference;

  return (
    <DashboardShell
      title="Live Tracking"
      subtitle={`${job.job_number} • Real-time updates`}
      navItems={navItems}
    >
      <div className="max-w-2xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href={`/job-cards/${job.id}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline mb-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Digital Job Card {job.job_number}</span>
            </Link>
            <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B]">Live Tracking</h1>
            <p className="text-xs text-[#64748B]">
              Real-time bay progress via Supabase Realtime.
              {role === 'customer' && ' (Read-only customer view)'}
            </p>
          </div>

          <Link
            href={`/messages/${job.id}`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Message Mechanic</span>
          </Link>
        </div>

        {/* Screen 15 Circular Progress Ring Hero Card */}
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-6 sm:p-8 flex flex-col items-center text-center space-y-3">
          <div className="relative w-36 h-36 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 128 128">
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke="#DBEAFE"
                strokeWidth="12"
              />
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke="#2563EB"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-500"
              />
            </svg>
            <span className="absolute text-2xl font-extrabold text-[#1E293B]">{progressPct}%</span>
          </div>

          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#1E293B]">{stageMeta.label}</h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              {job.estimated_completion
                ? `Estimated Ready: ${new Date(job.estimated_completion).toLocaleString()}`
                : `Last updated ${new Date(job.updated_at).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}`}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EFF6FF] text-xs font-semibold text-[#2563EB]">
              <Wrench className="w-3.5 h-3.5" />
              {job.technician?.name || 'Technician Assigned'}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-semibold text-[#1E293B]">
              <Building2 className="w-3.5 h-3.5 text-[#16A34A]" />
              {job.bay_number} • {job.garage?.name || 'Service Center'}
            </span>
          </div>
        </div>

        {/* Screen 15 Six-Stage Vertical Checklist */}
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-bold text-[#1E293B]">Service Progress Stages</h2>
          <div className="space-y-3">
            {SIX_STAGES.map((stage, index) => {
              const stepNum = index + 1;
              const reached = currentStep >= stepNum;
              const isCurrent = currentStep === stepNum;
              return (
                <div
                  key={stage.key}
                  className={`flex items-start gap-3 p-3 rounded-xl border transition-colors ${
                    isCurrent
                      ? 'bg-[#EFF6FF] border-[#2563EB]'
                      : reached
                      ? 'bg-[#F8FAFC] border-[#E2E8F0]'
                      : 'bg-[#FFFFFF] border-[#E2E8F0] opacity-70'
                  }`}
                >
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                      reached
                        ? 'bg-[#16A34A] text-white'
                        : 'bg-[#E2E8F0] text-[#64748B]'
                    }`}
                  >
                    {reached ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <span className="text-[11px] font-bold">{stepNum}</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-bold text-[#1E293B]">
                        {stage.label}
                      </span>
                      {isCurrent && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#2563EB] text-white uppercase">
                          Active
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#64748B] mt-0.5">{stage.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Mechanic Activity Feed */}
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 sm:p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#1E293B] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#2563EB]" />
              <span>Mechanic Activity Feed</span>
            </h2>
          </div>
          {!job.events || job.events.length === 0 ? (
            <p className="text-xs text-[#64748B]">Awaiting first workshop log event.</p>
          ) : (
            <div className="space-y-2.5">
              {job.events.map((evt) => (
                <div
                  key={evt.id}
                  className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-xs font-bold text-[#1E293B]">{evt.title}</div>
                    {evt.description && (
                      <p className="text-xs text-[#64748B] mt-0.5">{evt.description}</p>
                    )}
                  </div>
                  <div className="text-right text-xs text-[#64748B] shrink-0">
                    <div className="text-[#2563EB] font-semibold">{evt.actor_name || 'System'}</div>
                    <div className="text-[11px]">{new Date(evt.created_at).toLocaleString()}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
