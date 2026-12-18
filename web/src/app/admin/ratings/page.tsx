'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Award, MessageSquare, Star, Wrench } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useAuth } from '@/context/auth-context';
import { getAdminNavItems } from '@/lib/nav-items';
import { store } from '@/lib/supabase/client';
import { Rating, Technician } from '@/types/database';

export default function AdminTechnicianRatingsPage() {
  const { loading: authLoading } = useAuth();
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [pendingMechanics, setPendingMechanics] = useState(0);

  const loadData = useCallback(() => {
    setTechnicians(store.getTechnicians());
    setRatings(store.getRatings());
    setPendingMechanics(
      store
        .getProfiles()
        .filter((p) => p.role === 'mechanic' && p.approval_status === 'pending').length
    );
  }, []);

  useEffect(() => {
    loadData();
    const unsubs = [
      store.subscribe('technicians', loadData),
      store.subscribe('ratings', loadData),
      store.subscribe('profiles', loadData),
    ];
    return () => unsubs.forEach((u) => u());
  }, [loadData]);

  const sortedTechs = [...technicians].sort(
    (a, b) => Number(b.rating_avg ?? 5) - Number(a.rating_avg ?? 5)
  );

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-sm text-[#64748B]">
        Loading Technician Ratings...
      </div>
    );
  }

  return (
    <DashboardShell
      title="Technician Ratings"
      subtitle="Per-mechanic customer accountability and transparent feedback"
      navItems={getAdminNavItems({ pendingMechanics })}
    >
      <div className="space-y-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B]">Technician Ratings</h1>
          <p className="text-xs sm:text-sm text-[#64748B]">
            Individual mechanic ratings and verified post-service customer reviews
          </p>
        </div>

        {/* Technician Leaderboard Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sortedTechs.map((tech) => {
            const avg = Number(tech.rating_avg ?? 5);
            const count = Number(tech.rating_count ?? 0);
            const techReviews = ratings.filter((r) => r.technician_id === tech.id);

            return (
              <div
                key={tech.id}
                className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-[#1E293B]">{tech.name}</h3>
                    <p className="text-xs text-[#64748B] flex items-center gap-1 mt-0.5">
                      <Wrench className="w-3 h-3 text-[#2563EB]" />
                      {tech.specialization}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FEF3C7] text-[#B45309] text-xs font-bold">
                    <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                    {avg.toFixed(1)}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-[#64748B]">
                    <span>Performance Score</span>
                    <span>
                      {count} rating{count === 1 ? '' : 's'}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#E2E8F0] overflow-hidden">
                    <div
                      className="h-full bg-[#16A34A]"
                      style={{ width: `${Math.min(100, (avg / 5) * 100)}%` }}
                    />
                  </div>
                </div>

                {techReviews.length > 0 && (
                  <div className="pt-2 border-t border-[#E2E8F0] text-xs text-[#475569]">
                    Latest: &ldquo;{techReviews[0].comment || 'Verified 5-star service'}&rdquo;
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* All Recent Customer Reviews */}
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 space-y-3">
          <h2 className="text-base font-bold text-[#1E293B] flex items-center gap-2">
            <Award className="w-4 h-4 text-[#F59E0B]" />
            <span>Verified Customer Reviews ({ratings.length})</span>
          </h2>
          {ratings.length === 0 ? (
            <div className="rounded-xl bg-[#F8FAFC] border border-dashed border-[#E2E8F0] p-6 text-center text-xs text-[#64748B]">
              <MessageSquare className="w-6 h-6 text-[#94A3B8] mx-auto mb-1" />
              Customer technician reviews appear here after completed jobs are rated.
            </div>
          ) : (
            <div className="space-y-2.5">
              {ratings.map((r) => {
                const tech = technicians.find((t) => t.id === r.technician_id);
                return (
                  <div
                    key={r.id}
                    className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="font-bold text-[#1E293B]">
                        {tech?.name || 'Assigned Technician'}
                      </div>
                      <p className="text-[#475569]">
                        {r.comment || 'Customer completed rating without comment.'}
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FEF3C7] text-[#B45309] font-bold">
                        <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                        {r.score}/5
                      </div>
                      <div className="text-[11px] text-[#64748B] mt-1">
                        {new Date(r.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
