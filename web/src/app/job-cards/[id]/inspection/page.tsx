'use client';

import React, { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Camera, CheckCircle2, Film, Loader2, ShieldAlert } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { VisualProofGallery } from '@/components/media/VisualProofGallery';
import { useAuth } from '@/context/auth-context';
import { getAdminNavItems, getCustomerNavItems, getMechanicNavItems } from '@/lib/nav-items';
import { store } from '@/lib/supabase/client';
import { Job } from '@/types/database';

export default function JobInspectionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { user, role } = useAuth();
  const [job, setJob] = useState<Job | undefined>(undefined);
  const [videoCaption, setVideoCaption] = useState('');
  const [recommendation, setRecommendation] = useState('');
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [videoStatus, setVideoStatus] = useState<string | null>(null);

  const loadJob = useCallback(() => {
    setJob(store.getJobById(id));
  }, [id]);

  useEffect(() => {
    loadJob();
    const unsubs = [store.subscribe('jobs', loadJob), store.subscribe('media', loadJob)];
    return () => unsubs.forEach((u) => u());
  }, [loadJob]);

  const navItems =
    role === 'admin'
      ? getAdminNavItems()
      : role === 'mechanic'
      ? getMechanicNavItems({ primaryJobId: id })
      : getCustomerNavItems({ primaryJobId: id });

  if (!job) {
    return (
      <DashboardShell title="Vehicle Inspection" subtitle="Loading media" navItems={navItems}>
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] p-10 text-center text-sm text-[#64748B]">
          Loading inspection records...
        </div>
      </DashboardShell>
    );
  }

  if (role === 'customer' && user?.id !== job.customer_id) {
    return (
      <DashboardShell title="Vehicle Inspection" subtitle="Restricted" navItems={navItems}>
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#FECACA] p-8 text-center space-y-2">
          <ShieldAlert className="w-8 h-8 text-[#DC2626] mx-auto" />
          <h2 className="text-lg font-bold text-[#1E293B]">Access Denied</h2>
          <p className="text-xs text-[#64748B]">
            Customers can only access inspection media for their own authorized service jobs.
          </p>
        </div>
      </DashboardShell>
    );
  }

  const canUpload = role === 'mechanic' || role === 'admin';

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploadingVideo(true);
    setVideoStatus(null);

    const videoUrl = (await store.uploadFileToStorage('inspection-media', file)) || '';

    setUploadingVideo(false);
    if (!videoUrl) {
      setVideoStatus('Could not upload video to Storage. Check video size or connection.');
      return;
    }

    store.addMedia({
      job_id: job.id,
      uploader_id: user.id,
      uploader_name: user.full_name,
      media_type: 'video',
      url: videoUrl,
      caption: `${videoCaption.trim() || 'Technician walkaround video'}${
        recommendation.trim() ? ` — Recommendation: ${recommendation.trim()}` : ''
      }`,
      annotations: [],
    });

    setVideoCaption('');
    setRecommendation('');
    setVideoStatus('Short inspection video uploaded and attached to Digital Job Card.');
  };

  const videos = (job.media || []).filter((m) => m.media_type === 'video');

  return (
    <DashboardShell
      title="Vehicle Inspection"
      subtitle={`Job ${job.job_number}`}
      navItems={navItems}
    >
      <div className="space-y-5">
        <div>
          <Link
            href={`/job-cards/${job.id}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Job Card {job.job_number}</span>
          </Link>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B] flex items-center gap-2">
            <Camera className="w-5 h-5 text-[#2563EB]" />
            <span>Vehicle Inspection</span>
          </h1>
          <p className="text-xs text-[#64748B]">
            Annotated inspection photos, highlighted damage markers, and mechanic walkaround clips.
          </p>
        </div>

        {/* Screen 13 Visual Proof Gallery + Annotated Photos */}
        <VisualProofGallery job={job} />

        {/* Mechanic Notes & Short Video Upload matching Screen 13 */}
        {canUpload && (
          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-bold text-[#1E293B] flex items-center gap-2">
              <Film className="w-4 h-4 text-[#2563EB]" />
              <span>Add Notes &amp; Upload Short Video</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                  Add Notes
                </label>
                <input
                  type="text"
                  value={videoCaption}
                  onChange={(e) => setVideoCaption(e.target.value)}
                  placeholder="Scratch on bumper / worn brake rotor..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#1E293B]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                  Repair Recommendation
                </label>
                <input
                  type="text"
                  value={recommendation}
                  onChange={(e) => setRecommendation(e.target.value)}
                  placeholder="Replace rotor + brake pad kit..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#1E293B]"
                />
              </div>
            </div>
            <label className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#2563EB] cursor-pointer transition-colors">
              {uploadingVideo ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Film className="w-4 h-4" />
              )}
              <span>{uploadingVideo ? 'Uploading video...' : 'Upload Short Video (MP4/MOV)'}</span>
              <input
                type="file"
                accept="video/*"
                onChange={handleVideoUpload}
                className="hidden"
              />
            </label>
            {videoStatus && (
              <div className="p-3 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-xs text-[#16A34A] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>{videoStatus}</span>
              </div>
            )}
          </div>
        )}

        {/* Uploaded Short Videos List */}
        {videos.length > 0 && (
          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 space-y-4">
            <h2 className="text-base font-bold text-[#1E293B]">Inspection Videos</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {videos.map((v) => (
                <div
                  key={v.id}
                  className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-2"
                >
                  <video src={v.url} controls className="w-full rounded-lg max-h-60 bg-black" />
                  <p className="text-xs font-semibold text-[#1E293B]">{v.caption}</p>
                  <p className="text-[11px] text-[#64748B]">
                    Uploaded by {v.uploader_name || 'Technician'} •{' '}
                    {new Date(v.created_at).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
