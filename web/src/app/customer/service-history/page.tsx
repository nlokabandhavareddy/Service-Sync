'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Building2,
  Camera,
  Car,
  Download,
  FileText,
  History,
  Search,
  ShieldCheck,
  User,
} from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useAuth } from '@/context/auth-context';
import { getCustomerNavItems } from '@/lib/nav-items';
import { downloadJobReceipt, getVerifiedJobTotal } from '@/lib/receipt';
import { store } from '@/lib/supabase/client';
import { Job, Vehicle } from '@/types/database';

export default function ServiceHistoryVaultPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [vehicleFilter, setVehicleFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const loadData = useCallback(() => {
    if (!user) return;
    setVehicles(store.getVehicles(user.id));
    setJobs(
      store
        .getJobs()
        .filter(
          (j) =>
            j.customer_id === user.id &&
            (j.status === 'completed' || j.status === 'ready')
        )
    );
  }, [user]);

  useEffect(() => {
    loadData();
    const unsubs = [
      store.subscribe('jobs', loadData),
      store.subscribe('vehicles', loadData),
      store.subscribe('estimate_items', loadData),
      store.subscribe('media', loadData),
    ];
    return () => unsubs.forEach((u) => u());
  }, [loadData]);

  const filtered = jobs.filter((job) => {
    if (vehicleFilter && job.vehicle_id !== vehicleFilter) return false;
    if (dateFilter && !job.updated_at.startsWith(dateFilter)) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const hay = [
        job.job_number,
        job.service_type,
        job.garage?.name,
        job.technician?.name,
        job.vehicle?.license_plate,
        job.vehicle?.make,
        job.vehicle?.model,
        ...(job.estimate_items || []).map((i) => i.name),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return (
    <DashboardShell
      title="Service History"
      subtitle="Permanent garage-agnostic vehicle records"
      navItems={getCustomerNavItems()}
    >
      <div className="space-y-5">
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#16A34A]">
              <ShieldCheck className="w-4 h-4" />
              <span>Customer-Owned Immutable Vault</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B]">Service History</h1>
            <p className="text-xs text-[#64748B]">
              Finalized repair records, inspection media, and digital invoices belong permanently to
              your account across every garage.
            </p>
          </div>
          <div className="px-4 py-2 rounded-2xl bg-[#EFF6FF] text-center shrink-0">
            <div className="text-2xl font-bold text-[#2563EB]">{filtered.length}</div>
            <div className="text-[11px] font-medium text-[#64748B]">Verified Records</div>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search repairs, garages, plates..."
              className="w-full pl-11 pr-4 py-2.5 rounded-full bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm text-xs text-[#1E293B]"
            />
          </div>

          <select
            value={vehicleFilter}
            onChange={(e) => setVehicleFilter(e.target.value)}
            className="px-4 py-2.5 rounded-full bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm text-xs text-[#1E293B]"
          >
            <option value="">All Registered Vehicles</option>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.year} {v.make} {v.model} ({v.license_plate})
              </option>
            ))}
          </select>

          <input
            type="month"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="px-4 py-2.5 rounded-full bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm text-xs text-[#1E293B]"
          />
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] p-10 text-center space-y-2">
            <History className="w-9 h-9 text-[#94A3B8] mx-auto" />
            <p className="text-sm font-semibold text-[#1E293B]">No finalized history records found</p>
            <p className="text-xs text-[#64748B]">
              Completed or ready-for-pickup jobs will be archived here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((job) => {
              const approvedItems = (job.estimate_items || []).filter(
                (i) => i.status === 'approved'
              );
              const partsSum = approvedItems.reduce((s, i) => s + i.part_cost, 0);
              const laborSum = approvedItems.reduce((s, i) => s + i.labor_cost, 0);
              const totalBill = getVerifiedJobTotal(job);

              return (
                <div
                  key={job.id}
                  className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 space-y-4"
                >
                  {/* Screen 17 Top Row with Vehicle Thumbnail, Date/Type & Bill */}
                  <div className="flex items-start gap-4">
                    <div className="w-20 h-16 rounded-xl bg-[#EFF6FF] border border-[#E2E8F0] overflow-hidden shrink-0 flex items-center justify-center">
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

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-sm font-bold text-[#1E293B]">
                            {new Date(job.updated_at).toLocaleDateString()} •{' '}
                            {job.service_type || 'General Service'}
                          </div>
                          <div className="text-xs text-[#64748B] font-medium">
                            {job.vehicle
                              ? `${job.vehicle.year} ${job.vehicle.make} ${job.vehicle.model} (${job.vehicle.license_plate})`
                              : 'Vehicle'}{' '}
                            • {job.job_number}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-bold text-[#1E293B]">
                            ${totalBill.toFixed(2)}
                          </div>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#DCFCE7] text-[#16A34A]">
                            Finalized
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-3 text-xs text-[#64748B] mt-2">
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="w-3.5 h-3.5 text-[#2563EB]" />
                          {job.garage?.name || 'Service Center'}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <User className="w-3.5 h-3.5 text-[#16A34A]" />
                          {job.technician?.name || 'Technician'}
                        </span>
                        <span>
                          Parts ${partsSum.toFixed(2)} • Labour ${laborSum.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Repair Line Items */}
                  {approvedItems.length > 0 && (
                    <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 space-y-1.5">
                      <div className="text-[11px] font-bold text-[#64748B] uppercase">
                        Completed Repairs &amp; Spare Parts
                      </div>
                      {approvedItems.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between text-xs py-1 border-b border-[#E2E8F0] last:border-0"
                        >
                          <span className="text-[#1E293B] font-medium">{item.name}</span>
                          <span className="text-[#2563EB] font-bold">
                            ${item.total_cost.toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Screen 17 Light-Blue Pill Action Buttons */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0]">
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={`/job-cards/${job.id}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#2563EB]"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>View Details</span>
                      </Link>
                      <Link
                        href={`/job-cards/${job.id}/inspection`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#F8FAFC] border border-[#E2E8F0] text-[#1E293B]"
                      >
                        <Camera className="w-3.5 h-3.5 text-[#2563EB]" />
                        <span>Media ({job.media?.length || 0})</span>
                      </Link>
                    </div>

                    <button
                      type="button"
                      onClick={() => downloadJobReceipt(job)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Invoice</span>
                    </button>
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
