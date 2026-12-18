'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Building2,
  CheckCircle2,
  Clock,
  Mail,
  Phone,
  UserCheck,
  UserX,
  Wrench,
} from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useAuth } from '@/context/auth-context';
import { getAdminNavItems } from '@/lib/nav-items';
import { store } from '@/lib/supabase/client';
import { Garage, Profile } from '@/types/database';

export default function AdminApprovalsPage() {
  const { user, loading: authLoading } = useAuth();
  const [mechanics, setMechanics] = useState<Profile[]>([]);
  const [garages, setGarages] = useState<Garage[]>([]);
  const [selectedGarageMap, setSelectedGarageMap] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadData = useCallback(() => {
    setMechanics(store.getProfiles().filter((p) => p.role === 'mechanic'));
    setGarages(store.getGarages());
  }, []);

  useEffect(() => {
    loadData();
    const unsubs = [
      store.subscribe('profiles', loadData),
      store.subscribe('garages', loadData),
    ];
    return () => unsubs.forEach((u) => u());
  }, [loadData]);

  const pending = mechanics.filter((m) => m.approval_status === 'pending');
  const reviewed = mechanics.filter((m) => m.approval_status !== 'pending');

  const handleDecision = async (m: Profile, status: 'approved' | 'rejected') => {
    const garageId = selectedGarageMap[m.id] || m.garage_id || garages[0]?.id;
    const res = await store.approveOrRejectMechanic(m.id, status, garageId);
    if (res.success) {
      if (user) {
        await store.addAuditLog({
          admin_id: user.id,
          admin_name: user.full_name,
          action: `mechanic_${status}`,
          target_id: m.id,
          details: `${status.toUpperCase()} mechanic registration for ${m.full_name}`,
        });
      }
      setFeedback(`Mechanic ${m.full_name} has been ${status}.`);
      loadData();
    } else {
      setFeedback(res.error || 'Could not update mechanic approval status.');
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-sm text-[#64748B]">
        Loading Mechanic Approvals...
      </div>
    );
  }

  return (
    <DashboardShell
      title="Mechanic Approvals"
      subtitle="Verify technician credentials before granting workshop access"
      navItems={getAdminNavItems({ pendingMechanics: pending.length })}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B]">
              Mechanic Approval Queue
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B]">
              {pending.length} pending application{pending.length === 1 ? '' : 's'} awaiting
              review
            </p>
          </div>
          <Link
            href="/admin/mechanics"
            className="px-4 py-2 rounded-full text-xs font-semibold bg-[#EFF6FF] text-[#2563EB] hover:bg-[#DBEAFE]"
          >
            All Mechanics ({mechanics.length})
          </Link>
        </div>

        {feedback && (
          <div className="p-3 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-xs text-[#16A34A] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        {/* Pending Queue */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-[#1E293B] flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#F59E0B]" />
            <span>Pending Review ({pending.length})</span>
          </h2>

          {pending.length === 0 ? (
            <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] p-8 text-center space-y-2">
              <UserCheck className="w-8 h-8 text-[#16A34A] mx-auto" />
              <p className="text-sm font-semibold text-[#1E293B]">No pending approvals</p>
              <p className="text-xs text-[#64748B]">
                All registered mechanic accounts have been reviewed.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {pending.map((m) => (
                <div
                  key={m.id}
                  className="rounded-2xl bg-[#FFFFFF] border border-[#FDE68A] shadow-sm p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-[#1E293B]">{m.full_name}</span>
                      <span className="px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] text-[10px] font-bold uppercase">
                        Pending Approval
                      </span>
                    </div>
                    <div className="text-xs text-[#64748B] flex flex-wrap gap-3">
                      <span className="inline-flex items-center gap-1">
                        <Mail className="w-3 h-3 text-[#2563EB]" />
                        {m.email}
                      </span>
                      {m.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3 h-3 text-[#2563EB]" />
                          {m.phone}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[#475569] flex flex-wrap gap-3">
                      <span className="inline-flex items-center gap-1">
                        <Wrench className="w-3 h-3 text-[#2563EB]" />
                        {m.specialization || 'General Technician'} •{' '}
                        {m.experience || 'Experience provided'}
                      </span>
                      {m.service_center_details && (
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="w-3 h-3 text-[#2563EB]" />
                          {m.service_center_details}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={selectedGarageMap[m.id] || m.garage_id || garages[0]?.id || ''}
                      onChange={(e) =>
                        setSelectedGarageMap((prev) => ({ ...prev, [m.id]: e.target.value }))
                      }
                      className="px-3 py-2 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#1E293B]"
                    >
                      {garages.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => void handleDecision(m, 'approved')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#16A34A] hover:bg-[#15803D] text-white"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDecision(m, 'rejected')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#FEE2E2] hover:bg-[#FECACA] text-[#DC2626]"
                    >
                      <UserX className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Previously Reviewed */}
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#1E293B]">
            Reviewed Mechanics ({reviewed.length})
          </h2>
          {reviewed.length === 0 ? (
            <p className="text-xs text-[#64748B]">No reviewed mechanics yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {reviewed.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-bold text-[#1E293B]">{m.full_name}</div>
                    <div className="text-[11px] text-[#64748B]">
                      {m.specialization || 'Technician'} • {m.email}
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      m.approval_status === 'approved'
                        ? 'bg-[#DCFCE7] text-[#16A34A]'
                        : 'bg-[#FEE2E2] text-[#DC2626]'
                    }`}
                  >
                    {m.approval_status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
