'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { CalendarCheck, CheckCircle2, Clock, FileText, Search } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useAuth } from '@/context/auth-context';
import { getAdminNavItems } from '@/lib/nav-items';
import { store } from '@/lib/supabase/client';
import { Garage, Job, STAGE_CONFIG, Technician } from '@/types/database';

export default function AdminBookingsPage() {
  const { user, loading: authLoading } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [garages, setGarages] = useState<Garage[]>([]);
  const [pendingMechanics, setPendingMechanics] = useState(0);
  const [search, setSearch] = useState('');
  const [techPick, setTechPick] = useState<Record<string, string>>({});
  const [bayPick, setBayPick] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadData = useCallback(() => {
    setJobs(store.getJobs());
    setTechnicians(store.getTechnicians());
    setGarages(store.getGarages());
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
      store.subscribe('technicians', loadData),
      store.subscribe('garages', loadData),
      store.subscribe('profiles', loadData),
    ];
    return () => unsubs.forEach((u) => u());
  }, [loadData]);

  const handleAssign = async (j: Job) => {
    const technicianId = techPick[j.id] || j.technician_id || technicians[0]?.id;
    const bayNumber = bayPick[j.id] || j.bay_number || 'Bay 1';
    if (!technicianId) {
      setFeedback('No active mechanic available to assign.');
      return;
    }
    await store.assignJobMechanicAndBay(
      j.id,
      technicianId,
      bayNumber,
      user?.full_name || 'Admin'
    );
    setFeedback(`Updated mechanic & bay assignment for ${j.booking_reference || j.job_number}.`);
    loadData();
  };

  const filtered = jobs.filter((j) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [
      j.booking_reference,
      j.job_number,
      j.service_type,
      j.customer?.full_name,
      j.vehicle?.license_plate,
      j.garage?.name,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-sm text-[#64748B]">
        Loading Service Bookings...
      </div>
    );
  }

  return (
    <DashboardShell
      title="Bookings"
      subtitle="Customer service appointments & technician dispatch"
      navItems={getAdminNavItems({ pendingMechanics })}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B]">Service Bookings</h1>
            <p className="text-xs sm:text-sm text-[#64748B]">
              {jobs.length} booking{jobs.length === 1 ? '' : 's'} • Assign technicians and service
              bays directly
            </p>
          </div>
          <Link
            href="/admin/job-cards"
            className="px-4 py-2 rounded-full text-xs font-semibold bg-[#EFF6FF] text-[#2563EB] hover:bg-[#DBEAFE]"
          >
            View All Job Cards
          </Link>
        </div>

        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-4">
          <div className="relative">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search booking reference, customer, service type, garage, or plate..."
              className="w-full pl-10 pr-4 py-2 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#1E293B] focus:outline-none focus:border-[#2563EB]"
            />
          </div>
        </div>

        {feedback && (
          <div className="p-3 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-xs text-[#16A34A] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] p-10 text-center space-y-2">
            <CalendarCheck className="w-8 h-8 text-[#94A3B8] mx-auto" />
            <p className="text-sm font-semibold text-[#1E293B]">No bookings found</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((j) => {
              const stage = STAGE_CONFIG[j.status] || STAGE_CONFIG.checked_in;
              const garageName =
                j.garage?.name ||
                garages.find((g) => g.id === j.garage_id)?.name ||
                'ServiceSync Garage';

              return (
                <div
                  key={j.id}
                  className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-[#2563EB]">
                        {j.booking_reference || j.job_number}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#2563EB] text-[10px] font-semibold">
                        {stage.label}
                      </span>
                      {j.service_type && (
                        <span className="px-2 py-0.5 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-[10px] font-semibold text-[#1E293B]">
                          {j.service_type}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-[#1E293B]">
                      {j.customer?.full_name || 'Vehicle Owner'} —{' '}
                      {j.vehicle
                        ? `${j.vehicle.year} ${j.vehicle.make} ${j.vehicle.model} (${j.vehicle.license_plate})`
                        : 'Registered Vehicle'}
                    </h3>
                    <div className="text-xs text-[#64748B] flex flex-wrap items-center gap-3">
                      <span>{garageName}</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#2563EB]" />
                        {j.booking_date
                          ? new Date(j.booking_date).toLocaleDateString()
                          : new Date(j.created_at).toLocaleDateString()}{' '}
                        • {j.preferred_time || 'Scheduled'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={techPick[j.id] || j.technician_id || technicians[0]?.id || ''}
                      onChange={(e) =>
                        setTechPick((prev) => ({ ...prev, [j.id]: e.target.value }))
                      }
                      className="px-3 py-2 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#1E293B]"
                    >
                      {technicians.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={bayPick[j.id] ?? j.bay_number}
                      onChange={(e) =>
                        setBayPick((prev) => ({ ...prev, [j.id]: e.target.value }))
                      }
                      placeholder="Bay 1"
                      className="w-28 px-3 py-2 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#1E293B]"
                    />
                    <button
                      type="button"
                      onClick={() => void handleAssign(j)}
                      className="px-4 py-2 rounded-full text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
                    >
                      Assign
                    </button>
                    <Link
                      href={`/job-cards/${j.id}`}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-full text-xs font-semibold bg-[#EFF6FF] text-[#2563EB]"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Job Card</span>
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
