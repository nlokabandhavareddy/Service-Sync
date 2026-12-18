'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Car, CheckCircle2, Mail, Phone, Search, Users } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useAuth } from '@/context/auth-context';
import { getAdminNavItems } from '@/lib/nav-items';
import { store } from '@/lib/supabase/client';
import { Job, Profile, Vehicle } from '@/types/database';

export default function AdminCustomersPage() {
  const { loading: authLoading } = useAuth();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadData = useCallback(() => {
    setProfiles(store.getProfiles());
    setVehicles(store.getVehicles());
    setJobs(store.getJobs());
  }, []);

  useEffect(() => {
    loadData();
    const unsubs = [
      store.subscribe('profiles', loadData),
      store.subscribe('vehicles', loadData),
      store.subscribe('jobs', loadData),
    ];
    return () => unsubs.forEach((u) => u());
  }, [loadData]);

  const customers = profiles.filter((p) => p.role === 'customer');
  const pendingMechanics = profiles.filter(
    (p) => p.role === 'mechanic' && p.approval_status === 'pending'
  ).length;

  const filtered = customers.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [c.full_name, c.email, c.phone, c.city, c.address]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  const handleToggleActive = async (c: Profile) => {
    const nextActive = c.is_active === false;
    const res = await store.updateProfileRecord(c.id, { is_active: nextActive });
    if (res.success) {
      setFeedback(`${c.full_name} account ${nextActive ? 'activated' : 'deactivated'}.`);
      loadData();
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-sm text-[#64748B]">
        Loading Customer Directory...
      </div>
    );
  }

  return (
    <DashboardShell
      title="Customers"
      subtitle="Registered vehicle owners & service accounts"
      navItems={getAdminNavItems({ pendingMechanics })}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B]">Customer Directory</h1>
            <p className="text-xs sm:text-sm text-[#64748B]">
              {customers.length} registered vehicle owner{customers.length === 1 ? '' : 's'}
            </p>
          </div>
          <Link
            href="/admin/bookings"
            className="px-4 py-2 rounded-full text-xs font-semibold bg-[#EFF6FF] text-[#2563EB] hover:bg-[#DBEAFE]"
          >
            View Customer Bookings
          </Link>
        </div>

        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-4">
          <div className="relative">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customers by name, email, phone, or city..."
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
            <Users className="w-8 h-8 text-[#94A3B8] mx-auto" />
            <p className="text-sm font-semibold text-[#1E293B]">No customers match your filter</p>
            <p className="text-xs text-[#64748B]">
              Registered vehicle owners appear here automatically.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((c) => {
              const ownerVehicles = vehicles.filter((v) => v.customer_id === c.id);
              const ownerJobs = jobs.filter((j) => j.customer_id === c.id);
              const isActive = c.is_active !== false;

              return (
                <div
                  key={c.id}
                  className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-[#1E293B]">{c.full_name}</h3>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            isActive
                              ? 'bg-[#DCFCE7] text-[#16A34A]'
                              : 'bg-[#FEE2E2] text-[#DC2626]'
                          }`}
                        >
                          {isActive ? 'Active' : 'Suspended'}
                        </span>
                      </div>
                      <div className="text-xs text-[#64748B] flex flex-wrap items-center gap-3 mt-1">
                        <span className="inline-flex items-center gap-1">
                          <Mail className="w-3 h-3 text-[#2563EB]" />
                          {c.email}
                        </span>
                        {c.phone && (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="w-3 h-3 text-[#2563EB]" />
                            {c.phone}
                          </span>
                        )}
                      </div>
                      {(c.city || c.address) && (
                        <p className="text-[11px] text-[#64748B] mt-1">
                          {[c.address, c.city, c.state].filter(Boolean).join(', ')}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleToggleActive(c)}
                      className="px-3 py-1.5 rounded-full text-[11px] font-semibold bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#2563EB] text-[#1E293B] shrink-0"
                    >
                      {isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E2E8F0] text-xs">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EFF6FF] text-[#2563EB] font-semibold">
                      <Car className="w-3 h-3" />
                      {ownerVehicles.length} Vehicle{ownerVehicles.length === 1 ? '' : 's'}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-[#1E293B] font-semibold">
                      {ownerJobs.length} Service Job{ownerJobs.length === 1 ? '' : 's'}
                    </span>
                    {ownerVehicles.slice(0, 2).map((v) => (
                      <span
                        key={v.id}
                        className="px-2 py-0.5 rounded bg-[#F1F5F9] text-[11px] text-[#475569]"
                      >
                        {v.year} {v.make} {v.model} ({v.license_plate})
                      </span>
                    ))}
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
