'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Camera, Car, DollarSign, FileText, Search } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useAuth } from '@/context/auth-context';
import { getAdminNavItems } from '@/lib/nav-items';
import { store } from '@/lib/supabase/client';
import { Job, JobStatus, STAGE_CONFIG } from '@/types/database';

const STATUS_FILTERS: Array<{ value: 'all' | JobStatus; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'checked_in', label: 'Checked In' },
  { value: 'inspection', label: 'Inspection' },
  { value: 'awaiting_approval', label: 'Awaiting Approval' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'quality_check', label: 'Quality Check' },
  { value: 'ready', label: 'Ready' },
  { value: 'completed', label: 'Completed' },
];

export default function AdminJobCardsPage() {
  const { loading: authLoading } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [pendingMechanics, setPendingMechanics] = useState(0);
  const [statusFilter, setStatusFilter] = useState<'all' | JobStatus>('all');
  const [search, setSearch] = useState('');

  const loadData = useCallback(() => {
    setJobs(store.getJobs());
    setPendingMechanics(
      store
        .getProfiles()
        .filter((p) => p.role === 'mechanic' && p.approval_status === 'pending').length
    );
  }, []);

  useEffect(() => {
    loadData();
    const unsubs = [
      store.subscribe('jobs', loadData),
      store.subscribe('profiles', loadData),
      store.subscribe('estimate_items', loadData),
      store.subscribe('media', loadData),
    ];
    return () => unsubs.forEach((u) => u());
  }, [loadData]);

  const filtered = jobs.filter((j) => {
    if (statusFilter !== 'all' && j.status !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const hay = [
      j.job_number,
      j.booking_reference,
      j.bay_number,
      j.customer?.full_name,
      j.vehicle?.make,
      j.vehicle?.model,
      j.vehicle?.license_plate,
      j.technician?.name,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-sm text-[#64748B]">
        Loading Digital Job Cards...
      </div>
    );
  }

  return (
    <DashboardShell
      title="Digital Job Cards"
      subtitle="Monitor live workshop job cards, inspections, and approvals"
      navItems={getAdminNavItems({ pendingMechanics })}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B]">Digital Job Cards</h1>
            <p className="text-xs sm:text-sm text-[#64748B]">
              {jobs.length} total job card{jobs.length === 1 ? '' : 's'} across service bays
            </p>
          </div>
          <Link
            href="/admin/service-bays"
            className="px-4 py-2 rounded-full text-xs font-semibold bg-[#EFF6FF] text-[#2563EB] hover:bg-[#DBEAFE]"
          >
            Manage Service Bays
          </Link>
        </div>

        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-4 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by job number, vehicle plate, customer, mechanic, or bay..."
              className="w-full pl-10 pr-4 py-2 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#1E293B] focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => setStatusFilter(f.value)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  statusFilter === f.value
                    ? 'bg-[#2563EB] text-white'
                    : 'bg-[#EFF6FF] text-[#2563EB] hover:bg-[#DBEAFE]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] p-10 text-center space-y-2">
            <FileText className="w-8 h-8 text-[#94A3B8] mx-auto" />
            <p className="text-sm font-semibold text-[#1E293B]">No job cards match this filter</p>
            <p className="text-xs text-[#64748B]">
              Try selecting &ldquo;All&rdquo; or clearing your search query.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filtered.map((j) => {
              const stageMeta = STAGE_CONFIG[j.status] || STAGE_CONFIG.checked_in;
              return (
                <div
                  key={j.id}
                  className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-[#2563EB]">{j.job_number}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#EFF6FF] text-[#2563EB]">
                          {stageMeta.label}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-[#1E293B] mt-1 flex items-center gap-1.5">
                        <Car className="w-4 h-4 text-[#2563EB]" />
                        <span>
                          {j.vehicle
                            ? `${j.vehicle.year} ${j.vehicle.make} ${j.vehicle.model} (${j.vehicle.license_plate})`
                            : 'Vehicle'}
                        </span>
                      </h3>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        Customer: {j.customer?.full_name || 'Owner'} • Technician:{' '}
                        {j.technician?.name || 'Unassigned'} • {j.bay_number}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-[#16A34A] shrink-0">
                      ${Number(j.total_actual || j.total_estimate || 0).toFixed(2)}
                    </span>
                  </div>

                  {j.customer_concern && (
                    <p className="text-xs text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3 py-2">
                      {j.customer_concern}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    <Link
                      href={`/job-cards/${j.id}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-semibold bg-[#2563EB] text-white"
                    >
                      <FileText className="w-3 h-3" />
                      <span>Open Job Card</span>
                    </Link>
                    <Link
                      href={`/job-cards/${j.id}/inspection`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-semibold bg-[#EFF6FF] text-[#2563EB]"
                    >
                      <Camera className="w-3 h-3" />
                      <span>Photos ({j.media?.length || 0})</span>
                    </Link>
                    <Link
                      href={`/job-cards/${j.id}/estimate`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-semibold bg-[#FEF3C7] text-[#B45309]"
                    >
                      <DollarSign className="w-3 h-3" />
                      <span>Estimates ({j.estimate_items?.length || 0})</span>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
