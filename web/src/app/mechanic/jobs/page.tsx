'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  Camera,
  Car,
  CheckCircle2,
  DollarSign,
  FileText,
  Lock,
  MessageSquare,
  Wrench,
} from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useAuth } from '@/context/auth-context';
import { getMechanicNavItems } from '@/lib/nav-items';
import { store } from '@/lib/supabase/client';
import { Job, JobStatus, STAGE_CONFIG, Technician } from '@/types/database';

function MechanicJobsContent() {
  const searchParams = useSearchParams();
  const filterParam = searchParams.get('filter') || 'all';
  const { user } = useAuth();

  const [myTech, setMyTech] = useState<Technician | undefined>(undefined);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [actionAlert, setActionAlert] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadJobs = useCallback(() => {
    if (!user) return;
    const techs = store.getTechnicians();
    const matchedTech = techs.find(
      (t) =>
        t.profile_id === user.id ||
        t.name.toLowerCase() === user.full_name.toLowerCase()
    );
    setMyTech(matchedTech);
    setJobs(store.getJobs());
  }, [user]);

  useEffect(() => {
    loadJobs();
    const unsubs = [
      store.subscribe('jobs', loadJobs),
      store.subscribe('estimate_items', loadJobs),
      store.subscribe('technicians', loadJobs),
    ];
    return () => unsubs.forEach((u) => u());
  }, [loadJobs]);

  const myJobs = jobs.filter((j) => myTech && j.technician_id === myTech.id);
  const otherJobs = jobs.filter((j) => !myTech || j.technician_id !== myTech.id);

  const visibleJobs =
    filterParam === 'completed'
      ? myJobs.filter((j) => j.status === 'completed' || j.status === 'ready')
      : myJobs;

  const handleStageUpdate = (jobId: string, nextStatus: JobStatus) => {
    setActionAlert(null);
    const res = store.updateJobStatus(
      jobId,
      nextStatus,
      undefined,
      user?.full_name || 'Technician'
    );
    if (!res.success) {
      setActionAlert({
        type: 'err',
        text: res.error || 'Blocked by pre-work estimate approval policy.',
      });
    } else {
      setActionAlert({
        type: 'ok',
        text: `Updated job stage to ${STAGE_CONFIG[nextStatus]?.label || nextStatus}`,
      });
    }
  };

  return (
    <DashboardShell
      title="My Assigned Jobs"
      subtitle="Inspect, estimate, update stage & complete assigned jobs"
      navItems={getMechanicNavItems({ primaryJobId: visibleJobs[0]?.id })}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B]">
              {filterParam === 'completed' ? 'Completed Jobs' : 'My Assigned Jobs'}
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B]">
              Upload photos/videos, create cost estimates, verify customer approval, and update
              repair stages.
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              href="/mechanic/jobs"
              className={`px-4 py-2 rounded-full text-xs font-semibold border ${
                filterParam !== 'completed'
                  ? 'bg-[#EFF6FF] border-[#2563EB] text-[#2563EB]'
                  : 'bg-[#FFFFFF] border-[#E2E8F0] text-[#64748B]'
              }`}
            >
              All Assigned ({myJobs.length})
            </Link>
            <Link
              href="/mechanic/jobs?filter=completed"
              className={`px-4 py-2 rounded-full text-xs font-semibold border ${
                filterParam === 'completed'
                  ? 'bg-[#DCFCE7] border-[#BBF7D0] text-[#16A34A]'
                  : 'bg-[#FFFFFF] border-[#E2E8F0] text-[#64748B]'
              }`}
            >
              Completed
            </Link>
          </div>
        </div>

        {actionAlert && (
          <div
            className={`p-4 rounded-xl border text-xs flex items-center gap-2.5 ${
              actionAlert.type === 'ok'
                ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#16A34A]'
                : 'bg-[#FEF2F2] border-[#FECACA] text-[#DC2626]'
            }`}
          >
            {actionAlert.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <AlertCircle className="w-4 h-4" />
            )}
            <span>{actionAlert.text}</span>
          </div>
        )}

        {visibleJobs.length === 0 ? (
          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] p-10 text-center text-sm text-[#64748B]">
            No jobs match this filter for your technician profile.
          </div>
        ) : (
          <div className="space-y-4">
            {visibleJobs.map((job) => {
              const items = job.estimate_items || [];
              const pending = items.filter((i) => i.status === 'pending').length;
              const approved = items.filter((i) => i.status === 'approved').length;

              return (
                <div
                  key={job.id}
                  className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 space-y-4"
                >
                  {/* Screen 23 Card Top Row */}
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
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
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#EFF6FF] text-[#2563EB]">
                            {job.job_number}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#F8FAFC] border border-[#E2E8F0] text-[#1E293B]">
                            {STAGE_CONFIG[job.status]?.label || job.status}
                          </span>
                          <span className="text-[11px] text-[#64748B]">
                            Approvals: {approved} approved / {pending} pending
                          </span>
                        </div>
                        <h2 className="text-base font-bold text-[#1E293B] truncate mt-1">
                          {job.vehicle
                            ? `${job.vehicle.year} ${job.vehicle.make} ${job.vehicle.model} (${job.vehicle.license_plate})`
                            : 'Assigned Vehicle'}
                        </h2>
                        <p className="text-xs text-[#64748B]">
                          Customer: {job.customer?.full_name} • {job.bay_number}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={`/job-cards/${job.id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#F8FAFC] border border-[#E2E8F0] text-[#1E293B]"
                      >
                        <FileText className="w-3.5 h-3.5 text-[#2563EB]" />
                        <span>Job Card</span>
                      </Link>
                      <Link
                        href={`/job-cards/${job.id}/inspection`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#EFF6FF] text-[#2563EB]"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>Photos &amp; Videos</span>
                      </Link>
                      <Link
                        href={`/job-cards/${job.id}/estimate`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#B45309]"
                      >
                        <DollarSign className="w-3.5 h-3.5" />
                        <span>Estimate</span>
                      </Link>
                      <Link
                        href={`/messages/${job.id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#FFFFFF] border border-[#E2E8F0] text-[#1E293B]"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-[#2563EB]" />
                        <span>Chat</span>
                      </Link>
                    </div>
                  </div>

                  {/* Quick Stage Pill Buttons */}
                  {job.status !== 'completed' && (
                    <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#E2E8F0]">
                      <span className="text-xs font-semibold text-[#64748B] mr-1 flex items-center gap-1">
                        <Wrench className="w-3.5 h-3.5 text-[#2563EB]" /> Update Status:
                      </span>
                      {(
                        [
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
                          onClick={() => handleStageUpdate(job.id, st)}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                            job.status === st
                              ? 'bg-[#2563EB] text-white'
                              : 'bg-[#EFF6FF] text-[#2563EB] hover:bg-[#DBEAFE]'
                          }`}
                        >
                          {STAGE_CONFIG[st]?.label || st}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Explicit Read-Only Notice for Jobs Assigned to Other Technicians */}
        {otherJobs.length > 0 && (
          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#64748B]">
              <Lock className="w-4 h-4 text-[#DC2626]" />
              <span>
                Shop Queue Assigned to Other Technicians ({otherJobs.length}) — Read-Only
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {otherJobs.slice(0, 6).map((j) => (
                <div
                  key={j.id}
                  className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 text-xs"
                >
                  <div className="font-bold text-[#1E293B]">{j.job_number}</div>
                  <div className="text-[11px] text-[#64748B]">
                    Assigned to: {j.technician?.name || 'Queue'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

export default function MechanicJobsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-sm text-[#64748B]">
          Loading mechanic workspace...
        </div>
      }
    >
      <MechanicJobsContent />
    </Suspense>
  );
}
