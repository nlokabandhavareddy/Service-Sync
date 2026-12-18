'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { BarChart3, Download, Printer } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { getAdminNavItems } from '@/lib/nav-items';
import { store } from '@/lib/supabase/client';
import { Garage, Job, Rating, Technician } from '@/types/database';

export default function AdminReportsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [garages, setGarages] = useState<Garage[]>([]);
  const [ratings, setRatings] = useState<Rating[]>([]);

  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const loadData = useCallback(() => {
    setJobs(store.getJobs());
    setTechnicians(store.getTechnicians());
    setGarages(store.getGarages());
    setRatings(store.getRatings());
  }, []);

  useEffect(() => {
    loadData();
    const unsubs = [
      store.subscribe('jobs', loadData),
      store.subscribe('ratings', loadData),
    ];
    return () => unsubs.forEach((u) => u());
  }, [loadData]);

  const filteredJobs = jobs.filter((j) => {
    const d = j.created_at.slice(0, 10);
    if (fromDate && d < fromDate) return false;
    if (toDate && d > toDate) return false;
    return true;
  });

  const completed = filteredJobs.filter((j) => j.status === 'completed' || j.status === 'ready');
  const activeCount = filteredJobs.filter((j) => j.status !== 'completed' && j.status !== 'ready' && j.status !== 'cancelled').length;
  const cancelled = filteredJobs.filter((j) => j.status === 'cancelled');

  const avgRating =
    ratings.length > 0
      ? (ratings.reduce((s, r) => s + r.score, 0) / ratings.length).toFixed(2)
      : '5.00';

  const avgHours =
    completed.length > 0
      ? (
          completed.reduce(
            (s, j) =>
              s +
              Math.max(
                1,
                (new Date(j.updated_at).getTime() - new Date(j.created_at).getTime()) /
                  3600000
              ),
            0
          ) / completed.length
        ).toFixed(1)
      : '0.0';

  const monthlyBookings = filteredJobs.reduce<Record<string, number>>((acc, j) => {
    const label = new Date(j.created_at).toLocaleString('en-US', { month: 'short' });
    acc[label] = (acc[label] || 0) + 1;
    return acc;
  }, {});
  const chartMonths = Object.keys(monthlyBookings);
  const maxBookings = Math.max(1, ...chartMonths.map((m) => monthlyBookings[m]));

  const handleExportCsv = () => {
    const header = [
      'Job Number',
      'Status',
      'Service Type',
      'Garage',
      'Technician',
      'Total Estimate',
      'Total Actual',
      'Payment Status',
      'Created At',
    ];
    const rows = filteredJobs.map((j) => [
      j.job_number,
      j.status,
      j.service_type || 'General Service',
      j.garage?.name || '',
      j.technician?.name || '',
      j.total_estimate.toFixed(2),
      j.total_actual.toFixed(2),
      j.payment_status || 'unpaid',
      j.created_at,
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `servicesync-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardShell
      title="Reports & Analytics"
      subtitle="Live PostgreSQL workshop intelligence"
      navItems={getAdminNavItems()}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B]">
              Reports &amp; Analytics
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B]">
              Filter service records by date and export structured CSV or printable PDF reports.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold bg-[#EFF6FF] text-[#2563EB] hover:bg-[#DBEAFE]"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
            >
              <Printer className="w-4 h-4" />
              <span>Download PDF</span>
            </button>
          </div>
        </div>

        {/* Date Filter Bar */}
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div>
            <label className="block text-xs font-semibold text-[#64748B] mb-1">From Date</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#1E293B]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#64748B] mb-1">To Date</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#1E293B]"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setFromDate('');
              setToDate('');
            }}
            className="px-4 py-2 rounded-full text-xs font-semibold bg-[#F8FAFC] border border-[#E2E8F0] text-[#64748B] hover:text-[#1E293B]"
          >
            Reset Dates
          </button>
        </div>

        {/* Screen 27 Service Bookings Bar Chart + Revenue Overview Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-bold text-[#1E293B]">Service Bookings</h2>
            {chartMonths.length === 0 ? (
              <p className="text-xs text-[#64748B]">No bookings inside selected date range.</p>
            ) : (
              <div className="h-44 flex items-end gap-3 pt-4 border-b border-[#E2E8F0] pb-2">
                {chartMonths.map((month) => {
                  const count = monthlyBookings[month];
                  const pct = Math.max(18, Math.round((count / maxBookings) * 100));
                  return (
                    <div
                      key={month}
                      className="flex-1 flex flex-col items-center justify-end gap-1.5 h-full"
                    >
                      <span className="text-[10px] font-bold text-[#2563EB]">{count}</span>
                      <div
                        className="w-full max-w-[34px] rounded-t-lg bg-[#3B82F6]"
                        style={{ height: `${pct}%` }}
                      />
                      <span className="text-[11px] font-medium text-[#64748B]">{month}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 sm:p-6 flex flex-col justify-between space-y-4">
            <div>
              <div className="text-xs font-semibold text-[#64748B]">Completion Rate</div>
              <div className="flex items-baseline gap-2.5 mt-2">
                <span className="text-3xl font-extrabold text-[#1E293B]">
                  {filteredJobs.length > 0
                    ? Math.round((completed.length / filteredJobs.length) * 100)
                    : 0}
                  %
                </span>
                <span className="text-xs font-bold text-[#16A34A]">
                  {completed.length} Completed
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#E2E8F0] text-xs">
              <div>
                <div className="text-[#64748B]">Active Services</div>
                <div className="font-bold text-[#2563EB] text-base">{activeCount}</div>
              </div>
              <div>
                <div className="text-[#64748B]">Customer Satisfaction</div>
                <div className="font-bold text-[#16A34A] text-base">{avgRating} / 5.0</div>
              </div>
            </div>
          </div>
        </div>

        {/* Summary Report Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            { label: 'Total Bookings', val: filteredJobs.length },
            { label: 'Completed Services', val: completed.length },
            { label: 'Cancelled Services', val: cancelled.length },
            { label: 'Avg Completion Time', val: `${avgHours} hrs` },
            { label: 'Active Service Centers', val: garages.length },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-4 space-y-1"
            >
              <div className="text-xs text-[#64748B]">{stat.label}</div>
              <div className="text-xl font-bold text-[#1E293B]">{stat.val}</div>
            </div>
          ))}
        </div>

        {/* Mechanic Performance + Service Center Table */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-bold text-[#1E293B] flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#2563EB]" />
              <span>Mechanic Performance</span>
            </h2>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                  <th className="py-2 pr-3">Technician</th>
                  <th className="py-2 pr-3">Jobs</th>
                  <th className="py-2 pr-3">Rating</th>
                  <th className="py-2">Reviews</th>
                </tr>
              </thead>
              <tbody>
                {technicians.map((t) => {
                  const count = filteredJobs.filter((j) => j.technician_id === t.id).length;
                  return (
                    <tr key={t.id} className="border-b border-[#E2E8F0] last:border-0">
                      <td className="py-2.5 pr-3 font-semibold text-[#1E293B]">{t.name}</td>
                      <td className="py-2.5 pr-3 text-[#2563EB] font-bold">{count}</td>
                      <td className="py-2.5 pr-3 text-[#B45309] font-bold">
                        {t.rating_avg.toFixed(1)}
                      </td>
                      <td className="py-2.5 text-[#64748B]">{t.rating_count}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-bold text-[#1E293B]">Service Center Performance</h2>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                  <th className="py-2 pr-3">Service Center</th>
                  <th className="py-2 pr-3">Bookings</th>
                  <th className="py-2 pr-3">Bays</th>
                  <th className="py-2">Rating</th>
                </tr>
              </thead>
              <tbody>
                {garages.map((g) => {
                  const count = filteredJobs.filter((j) => j.garage_id === g.id).length;
                  return (
                    <tr key={g.id} className="border-b border-[#E2E8F0] last:border-0">
                      <td className="py-2.5 pr-3 font-semibold text-[#1E293B]">{g.name}</td>
                      <td className="py-2.5 pr-3 text-[#2563EB] font-bold">{count}</td>
                      <td className="py-2.5 pr-3 text-[#1E293B]">{g.total_bays}</td>
                      <td className="py-2.5 text-[#16A34A] font-bold">
                        {g.rating_avg.toFixed(1)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
