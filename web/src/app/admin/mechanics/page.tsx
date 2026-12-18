'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  CheckCircle2,
  ClipboardList,
  Search,
  Star,
  UserCheck,
  UserX,
} from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useAuth } from '@/context/auth-context';
import { getAdminNavItems } from '@/lib/nav-items';
import { store } from '@/lib/supabase/client';
import { AdminAuditLog, Garage, Job, Profile, Technician } from '@/types/database';

function AdminMechanicsContent() {
  const searchParams = useSearchParams();
  const initialFilter = searchParams.get('filter') || 'all';
  const { user } = useAuth();

  const [mechanics, setMechanics] = useState<Profile[]>([]);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [garages, setGarages] = useState<Garage[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);

  const [search, setSearch] = useState('');
  const [garageFilter, setGarageFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialFilter);

  useEffect(() => {
    setStatusFilter(searchParams.get('filter') || 'all');
  }, [searchParams]);
  const [selectedJobId, setSelectedJobId] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setMechanics(store.getProfiles().filter((p) => p.role === 'mechanic'));
    setTechnicians(store.getTechnicians());
    setGarages(store.getGarages());
    const allJobs = store.getJobs();
    setJobs(allJobs);
    if (!selectedJobId && allJobs.length > 0) setSelectedJobId(allJobs[0].id);

    setAuditLogs(store.getAuditLogs().slice(0, 20));
  }, [selectedJobId]);

  useEffect(() => {
    void loadData();
    const unsubs = [
      store.subscribe('profiles', () => void loadData()),
      store.subscribe('technicians', () => void loadData()),
      store.subscribe('jobs', () => void loadData()),
      store.subscribe('admin_audit_logs', () => void loadData()),
    ];
    return () => unsubs.forEach((u) => u());
  }, [loadData]);

  const recordAudit = async (action: string, targetId: string, details: string) => {
    if (!user) return;
    await store.addAuditLog({
      admin_id: user.id,
      admin_name: user.full_name,
      action,
      target_id: targetId,
      details,
    });
  };

  const handleApproval = async (m: Profile, status: 'approved' | 'rejected') => {
    const res = await store.approveOrRejectMechanic(m.id, status, m.garage_id || garages[0]?.id);
    if (res.success) {
      await recordAudit(
        `mechanic_${status}`,
        m.id,
        `${status.toUpperCase()} mechanic ${m.full_name}`
      );
      setFeedback(`Mechanic ${m.full_name} marked as ${status}.`);
      void loadData();
    }
  };

  const handleToggleActive = async (m: Profile) => {
    const nextActive = m.is_active === false;
    const res = await store.updateProfileRecord(m.id, { is_active: nextActive });
    if (res.success) {
      await recordAudit(
        nextActive ? 'mechanic_activated' : 'mechanic_deactivated',
        m.id,
        `${nextActive ? 'Activated' : 'Deactivated'} ${m.full_name}`
      );
      setFeedback(`${m.full_name} is now ${nextActive ? 'active' : 'deactivated'}.`);
      void loadData();
    }
  };

  const handleAssignToJob = async (m: Profile) => {
    if (!selectedJobId) return;
    const tech = technicians.find(
      (t) => t.profile_id === m.id || t.name.toLowerCase() === m.full_name.toLowerCase()
    );
    if (!tech) {
      setFeedback('Approve this mechanic first so their technician assignment record exists.');
      return;
    }
    const targetJob = jobs.find((j) => j.id === selectedJobId);
    await store.assignJobMechanicAndBay(
      selectedJobId,
      tech.id,
      targetJob?.bay_number || 'Bay 1',
      user?.full_name || 'Admin'
    );
    await recordAudit(
      'assign_mechanic_job',
      selectedJobId,
      `Assigned ${m.full_name} to Job ${targetJob?.job_number || selectedJobId}`
    );
    setFeedback(`Assigned ${m.full_name} to job ${targetJob?.job_number || ''}.`);
    void loadData();
  };

  const filtered = mechanics.filter((m) => {
    if (statusFilter === 'pending' && m.approval_status !== 'pending') return false;
    if (statusFilter === 'approved' && m.approval_status !== 'approved') return false;
    if (garageFilter && m.garage_id !== garageFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const hay = `${m.full_name} ${m.email} ${m.specialization || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const pendingCount = mechanics.filter((m) => m.approval_status === 'pending').length;

  return (
    <DashboardShell
      title="Mechanics"
      subtitle={`${pendingCount} pending approvals`}
      navItems={getAdminNavItems({ pendingMechanics: pendingCount })}
    >
      <div className="space-y-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B]">Mechanics</h1>
          <p className="text-xs sm:text-sm text-[#64748B]">
            Approve mechanic registrations, activate/deactivate accounts, and assign jobs.
          </p>
        </div>

        {feedback && (
          <div className="p-3.5 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-xs text-[#16A34A] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{feedback}</span>
          </div>
        )}

        {/* Filters + Job Assignment Target */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-4">
          <div className="relative">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search mechanic or skill..."
              className="w-full pl-9 pr-3 py-2 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#1E293B]"
            />
          </div>

          <select
            value={garageFilter}
            onChange={(e) => setGarageFilter(e.target.value)}
            className="px-3.5 py-2 rounded-full bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#1E293B]"
          >
            <option value="">All Service Centers</option>
            {garages.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2 rounded-full bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#1E293B]"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending Approval ({pendingCount})</option>
            <option value="approved">Approved Only</option>
          </select>

          <select
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
            className="px-3.5 py-2 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-xs font-semibold text-[#2563EB]"
          >
            <option value="">Target Job for Assignment</option>
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>
                Assign to {j.job_number}
              </option>
            ))}
          </select>
        </div>

        {/* Screen 25 Mechanic Cards with Avatar Circle + Status Dot + Action Pills */}
        <div className="space-y-3">
          {filtered.length === 0 ? (
            <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] p-8 text-center text-sm text-[#64748B]">
              No mechanics match your filters.
            </div>
          ) : (
            filtered.map((m) => {
              const tech = technicians.find(
                (t) => t.profile_id === m.id || t.name.toLowerCase() === m.full_name.toLowerCase()
              );
              const isActive = m.is_active !== false;
              const initials = (m.full_name || 'M')
                .split(' ')
                .map((n) => n[0])
                .join('')
                .slice(0, 2)
                .toUpperCase();

              return (
                <div
                  key={m.id}
                  className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-11 h-11 rounded-full bg-[#EFF6FF] border border-[#DBEAFE] text-[#2563EB] font-bold text-xs flex items-center justify-center shrink-0">
                      {initials}
                    </div>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-bold text-[#1E293B]">{m.full_name}</span>
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                            m.approval_status === 'approved'
                              ? 'bg-[#DCFCE7] text-[#16A34A]'
                              : m.approval_status === 'rejected'
                              ? 'bg-[#FEE2E2] text-[#DC2626]'
                              : 'bg-[#FEF3C7] text-[#B45309]'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              m.approval_status === 'approved'
                                ? 'bg-[#16A34A]'
                                : m.approval_status === 'rejected'
                                ? 'bg-[#DC2626]'
                                : 'bg-[#F59E0B]'
                            }`}
                          />
                          {m.approval_status}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            isActive
                              ? 'bg-[#EFF6FF] text-[#2563EB]'
                              : 'bg-[#FEE2E2] text-[#DC2626]'
                          }`}
                        >
                          {isActive ? 'Active' : 'Deactivated'}
                        </span>
                      </div>
                      <div className="text-xs text-[#64748B]">
                        {m.email} • {m.phone || 'No phone'} • {m.experience || 'Experience N/A'} •{' '}
                        {m.specialization || 'General Auto'}
                      </div>
                      <div className="text-xs text-[#64748B] flex items-center gap-3">
                        <span>Center: {m.service_center_details || 'Partner Center'}</span>
                        {tech && (
                          <span className="inline-flex items-center gap-1 text-[#B45309] font-bold">
                            <Star className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />
                            {tech.rating_avg.toFixed(1)} ({tech.rating_count} reviews)
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {m.approval_status !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => void handleApproval(m, 'approved')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-[#16A34A] hover:bg-[#15803D] text-white"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                    )}
                    {m.approval_status !== 'rejected' && (
                      <button
                        type="button"
                        onClick={() => void handleApproval(m, 'rejected')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-[#FEE2E2] text-[#DC2626] hover:bg-[#FECACA]"
                      >
                        <UserX className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleToggleActive(m)}
                      className="px-3.5 py-2 rounded-full text-xs font-semibold bg-[#F8FAFC] border border-[#E2E8F0] text-[#1E293B]"
                    >
                      {isActive ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleAssignToJob(m)}
                      className="px-3.5 py-2 rounded-full text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
                    >
                      Assign Job
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Administrative Audit Trail */}
        <div
          id="ratings"
          className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 sm:p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-[#1E293B] flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-[#2563EB]" />
            <span>Administrative Audit Trail</span>
          </h2>
          {auditLogs.length === 0 ? (
            <p className="text-xs text-[#64748B]">
              Approvals, rejections, account status updates, and job assignments will log here.
            </p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <span className="font-bold text-[#2563EB]">{log.action}</span> —{' '}
                    <span className="text-[#1E293B]">{log.details}</span>
                  </div>
                  <div className="text-[11px] text-[#64748B]">
                    {log.admin_name} • {new Date(log.created_at).toLocaleString()}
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

export default function AdminMechanicsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-sm text-[#64748B]">
          Loading mechanic management...
        </div>
      }
    >
      <AdminMechanicsContent />
    </Suspense>
  );
}
