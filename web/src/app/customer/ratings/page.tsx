'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Award, CheckCircle2, MessageSquare, Star } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useAuth } from '@/context/auth-context';
import { getCustomerNavItems } from '@/lib/nav-items';
import { store } from '@/lib/supabase/client';
import { Job, Rating, Technician } from '@/types/database';

function StarRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-xs font-medium text-[#1E293B]">{label}</span>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" onClick={() => onChange(n)} className="p-0.5">
            <Star
              className={`w-4 h-4 ${
                n <= value ? 'text-[#F59E0B] fill-[#F59E0B]' : 'text-[#CBD5E1]'
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

export default function CustomerRatingsPage() {
  const { user } = useAuth();
  const [eligibleJobs, setEligibleJobs] = useState<Job[]>([]);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [ratings, setRatings] = useState<Rating[]>([]);

  const [selectedJobId, setSelectedJobId] = useState('');
  const [qualityScore, setQualityScore] = useState(5);
  const [communicationScore, setCommunicationScore] = useState(5);
  const [transparencyScore, setTransparencyScore] = useState(5);
  const [overallScore, setOverallScore] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadData = useCallback(() => {
    if (!user) return;
    const completed = store
      .getJobs()
      .filter(
        (j) =>
          j.customer_id === user.id &&
          (j.status === 'ready' || j.status === 'completed') &&
          Boolean(j.technician_id)
      );
    setEligibleJobs(completed);
    if (!selectedJobId && completed.length > 0) setSelectedJobId(completed[0].id);
    setTechnicians(store.getTechnicians());
    setRatings(store.getRatings());
  }, [user, selectedJobId]);

  useEffect(() => {
    loadData();
    const unsubs = [
      store.subscribe('jobs', loadData),
      store.subscribe('ratings', loadData),
      store.subscribe('technicians', loadData),
    ];
    return () => unsubs.forEach((u) => u());
  }, [loadData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedJobId) return;
    const job = eligibleJobs.find((j) => j.id === selectedJobId);
    if (!job || !job.technician_id) return;

    const avgComputed = Math.round(
      (qualityScore + communicationScore + transparencyScore + overallScore) / 4
    );

    store.submitRating({
      job_id: job.id,
      customer_id: user.id,
      technician_id: job.technician_id,
      garage_id: job.garage_id,
      score: overallScore || avgComputed,
      comment: reviewText,
      actor_name: user.full_name,
    });

    setReviewText('');
    setStatusMsg('Verified technician review saved!');
    loadData();
  };

  // Compute live distribution for Screen 19 horizontal star bars
  const totalReviewsCount = ratings.length;
  const averageRating =
    totalReviewsCount > 0
      ? ratings.reduce((s, r) => s + r.score, 0) / totalReviewsCount
      : technicians.length > 0
      ? technicians.reduce((s, t) => s + t.rating_avg, 0) / technicians.length
      : 0;

  return (
    <DashboardShell
      title="Technician Ratings"
      subtitle="Per-mechanic quality & transparency reviews"
      navItems={getCustomerNavItems()}
    >
      <div className="space-y-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B]">Ratings</h1>
          <p className="text-xs sm:text-sm text-[#64748B]">
            Rate the specific technician who serviced your vehicle across quality, communication,
            and pricing transparency.
          </p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Screen 19 Rating Overview + Star Distribution + Write Review */}
          <div className="xl:col-span-5 space-y-5">
            <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 sm:p-6 space-y-4">
              <div className="text-center space-y-1">
                <div className="inline-flex items-center gap-1.5 text-3xl sm:text-4xl font-extrabold text-[#1E293B]">
                  <span>{averageRating.toFixed(1)}</span>
                  <Star className="w-7 h-7 fill-[#F59E0B] text-[#F59E0B]" />
                </div>
                <div className="text-xs text-[#64748B]">
                  ({totalReviewsCount} verified reviews)
                </div>
              </div>

              <div className="space-y-2">
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = ratings.filter((r) => Math.round(r.score) === star).length;
                  const pct =
                    totalReviewsCount > 0 ? Math.round((count / totalReviewsCount) * 100) : 0;
                  return (
                    <div key={star} className="flex items-center gap-2.5 text-xs">
                      <span className="w-6 font-semibold text-[#1E293B] inline-flex items-center gap-0.5">
                        {star}
                        <Star className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />
                      </span>
                      <div className="flex-1 h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#2563EB]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-9 text-right text-[11px] text-[#64748B] font-medium">
                        {pct}%
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <form
              onSubmit={handleSubmit}
              className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 sm:p-6 space-y-4"
            >
              <h2 className="text-base font-bold text-[#1E293B] flex items-center gap-2">
                <Award className="w-4 h-4 text-[#F59E0B]" />
                <span>Write Review</span>
              </h2>

              {statusMsg && (
                <div className="p-3 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-xs text-[#16A34A] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{statusMsg}</span>
                </div>
              )}

              {eligibleJobs.length === 0 ? (
                <p className="text-xs text-[#64748B]">
                  Only customers with completed or ready service jobs can submit a verified
                  mechanic review.
                </p>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-[#1E293B] mb-1.5">
                      Select Completed Job &amp; Mechanic
                    </label>
                    <select
                      value={selectedJobId}
                      onChange={(e) => setSelectedJobId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#1E293B]"
                    >
                      {eligibleJobs.map((j) => (
                        <option key={j.id} value={j.id}>
                          {j.job_number} — {j.technician?.name || 'Technician'} ({j.vehicle?.make}{' '}
                          {j.vehicle?.model})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-3">
                    <StarRow
                      label="Service Quality"
                      value={qualityScore}
                      onChange={setQualityScore}
                    />
                    <StarRow
                      label="Communication"
                      value={communicationScore}
                      onChange={setCommunicationScore}
                    />
                    <StarRow
                      label="Transparency"
                      value={transparencyScore}
                      onChange={setTransparencyScore}
                    />
                    <StarRow
                      label="Overall Experience"
                      value={overallScore}
                      onChange={setOverallScore}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1E293B] mb-1.5">
                      Written Review
                    </label>
                    <textarea
                      rows={3}
                      value={reviewText}
                      onChange={(e) => setReviewText(e.target.value)}
                      placeholder="Share how clearly inspection photos and estimates were explained..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#1E293B]"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-full text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
                  >
                    Write Review
                  </button>
                </>
              )}
            </form>
          </div>

          {/* Technician Scorecards + Recent Reviews */}
          <div className="xl:col-span-7 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {technicians.map((tech) => (
                <div
                  key={tech.id}
                  className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-[#1E293B]">{tech.name}</div>
                      <div className="text-xs text-[#64748B]">{tech.specialization}</div>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FEF3C7] text-[#B45309] text-xs font-bold">
                      <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                      {tech.rating_avg.toFixed(1)}
                    </span>
                  </div>
                  <div className="text-xs text-[#64748B]">
                    {tech.rating_count} verified customer reviews
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 sm:p-6 space-y-4">
              <h2 className="text-base font-bold text-[#1E293B] flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#2563EB]" />
                <span>Recent Customer Reviews</span>
              </h2>
              {ratings.length === 0 ? (
                <p className="text-xs text-[#64748B]">No customer reviews submitted yet.</p>
              ) : (
                <div className="space-y-3">
                  {ratings.map((r) => {
                    const tech = technicians.find((t) => t.id === r.technician_id);
                    return (
                      <div
                        key={r.id}
                        className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-[#1E293B]">
                            {tech?.name || 'Technician'}
                          </span>
                          <span className="text-[#B45309] font-bold">{r.score} / 5 Stars</span>
                        </div>
                        {r.comment && <p className="text-xs text-[#64748B]">&ldquo;{r.comment}&rdquo;</p>}
                        <div className="text-[11px] text-[#64748B]">
                          {new Date(r.created_at).toLocaleString()}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
