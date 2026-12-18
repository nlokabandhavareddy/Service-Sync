'use client';

import React, { useState } from 'react';
import { Job, MediaItem, EstimateItem } from '@/types/database';
import { useAuth } from '@/context/auth-context';
import { store } from '@/lib/supabase/client';
import { MediaUploadModal } from './MediaUploadModal';
import { AnnotatedImage } from './AnnotatedImage';
import { 
  Camera, 
  Eye, 
  EyeOff, 
  Maximize2, 
  X, 
  Trash2, 
  Layers, 
  Link as LinkIcon, 
  ShieldCheck, 
  Calendar,
  UserCheck
} from 'lucide-react';

interface VisualProofGalleryProps {
  job: Job;
}

export function VisualProofGallery({ job }: VisualProofGalleryProps) {
  const { role } = useAuth();
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [lightboxMedia, setLightboxMedia] = useState<MediaItem | null>(null);
  const [toggleAnnotationMap, setToggleAnnotationMap] = useState<Record<string, boolean>>({});

  const mediaList = store.getMedia(job.id);
  const estimateItems = store.getEstimateItems(job.id);

  // Toggle annotations per card (default to showing annotations)
  const isAnnotationActive = (mediaId: string) => {
    return toggleAnnotationMap[mediaId] !== false; // defaults to true
  };

  const handleToggle = (mediaId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setToggleAnnotationMap(prev => ({
      ...prev,
      [mediaId]: !isAnnotationActive(mediaId),
    }));
  };

  const handleDelete = (mediaId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Delete this inspection proof photograph?')) {
      store.deleteMedia(mediaId);
    }
  };

  const getLinkedItem = (estimateItemId?: string): EstimateItem | undefined => {
    if (!estimateItemId) return undefined;
    return estimateItems.find(item => item.id === estimateItemId);
  };

  return (
    <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-5 sm:p-6 shadow-sm space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#DBEAFE] flex items-center justify-center text-[#2563EB]">
              <Camera className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-[#1E293B]">Visual Proof &amp; Defect Analysis</h3>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#16A34A]">
                  Verified Media
                </span>
              </div>
              <p className="text-xs text-[#64748B]">
                Inspection photos and videos with technician defect annotations
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-medium text-[#16A34A]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" />
            <span>Verified Transparency</span>
          </div>

          {(role === 'mechanic' || role === 'admin') && (
            <button
              onClick={() => setIsUploadModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Upload Proof &amp; Annotate</span>
            </button>
          )}
        </div>
      </div>

      {/* Media Grid */}
      {mediaList.length === 0 ? (
        <div className="text-center py-10 px-4 bg-[#F8FAFC] rounded-xl border border-dashed border-[#E2E8F0]">
          <Camera className="w-10 h-10 text-[#64748B] mx-auto mb-2.5" />
          <h4 className="text-sm font-semibold text-[#1E293B] mb-1">No Visual Proof Uploaded Yet</h4>
          <p className="text-xs text-[#64748B] max-w-sm mx-auto mb-4">
            Mechanics upload diagnostic photos highlighting damaged parts with red circle annotations to give customers full visibility.
          </p>
          {(role === 'mechanic' || role === 'admin') && (
            <button
              onClick={() => setIsUploadModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Upload First Inspection Photo</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {mediaList.map((media) => {
            const hasAnnotations = Boolean(media.annotations && media.annotations.length > 0);
            const showAnnot = isAnnotationActive(media.id);
            const linkedItem = getLinkedItem(media.estimate_item_id);

            return (
              <div
                key={media.id}
                onClick={() => setLightboxMedia(media)}
                className="group relative bg-[#FFFFFF] border border-[#E2E8F0] hover:border-[#2563EB] rounded-xl overflow-hidden transition-colors cursor-pointer flex flex-col shadow-sm"
              >
                {/* Image / Video Container */}
                <div className="relative aspect-[4/3] w-full bg-[#F8FAFC] overflow-hidden">
                  {media.media_type === 'video' ? (
                    <video
                      src={media.url}
                      controls
                      onClick={(e) => e.stopPropagation()}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <AnnotatedImage
                      media={media}
                      showAnnotations={showAnnot}
                      alt={media.caption || 'Inspection photo'}
                      className="w-full h-full object-cover"
                    />
                  )}

                  {/* Top Badges */}
                  <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1.5 pointer-events-auto">
                    {hasAnnotations && (
                      <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FEE2E2] border border-[#FECACA] text-[#DC2626] text-[10px] font-semibold">
                        <span>{media.annotations?.length} Marker(s)</span>
                      </span>
                    )}

                    <div className="flex items-center gap-1.5 ml-auto">
                      {hasAnnotations && (
                        <button
                          type="button"
                          onClick={(e) => handleToggle(media.id, e)}
                          title={showAnnot ? 'Hide annotations' : 'Show annotations'}
                          className={`p-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                            showAnnot
                              ? 'bg-[#DC2626] border-[#DC2626] text-white'
                              : 'bg-[#FFFFFF] border-[#E2E8F0] text-[#1E293B]'
                          }`}
                        >
                          {showAnnot ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setLightboxMedia(media);
                        }}
                        title="View Fullscreen"
                        className="p-1.5 rounded-lg bg-[#FFFFFF] hover:bg-[#F8FAFC] border border-[#E2E8F0] text-[#1E293B] transition-colors"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>

                      {(role === 'mechanic' || role === 'admin') && (
                        <button
                          type="button"
                          onClick={(e) => handleDelete(media.id, e)}
                          title="Delete photo"
                          className="p-1.5 rounded-lg bg-[#FFFFFF] hover:bg-[#FEF2F2] border border-[#E2E8F0] text-[#64748B] hover:text-[#DC2626] transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Card Content */}
                <div className="p-3.5 flex-1 flex flex-col justify-between space-y-2.5">
                  <p className="text-xs text-[#1E293B] font-medium line-clamp-2">
                    {media.caption || 'Diagnostic photo of inspected component'}
                  </p>

                  <div className="pt-2 border-t border-[#E2E8F0] flex flex-col gap-1.5">
                    {linkedItem ? (
                      <div className="flex items-center gap-1.5 text-[11px] text-[#2563EB] bg-[#DBEAFE] px-2 py-1 rounded-md">
                        <LinkIcon className="w-3 h-3 shrink-0" />
                        <span className="truncate">Linked: <strong>{linkedItem.name}</strong></span>
                      </div>
                    ) : (
                      <div className="text-[11px] text-[#64748B] flex items-center gap-1">
                        <Layers className="w-3 h-3" />
                        <span>General Inspection Point</span>
                      </div>
                    )}

                    <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                      <span className="truncate">{media.uploader_name || 'Technician'}</span>
                      <span>{new Date(media.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Lightbox Inspector Modal */}
      {lightboxMedia && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="relative w-full max-w-5xl bg-[#FFFFFF] border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-lg flex flex-col max-h-[90vh]">
            <div className="bg-[#FFFFFF] px-6 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-[#2563EB]" />
                <span className="text-sm font-bold text-[#1E293B]">Inspection Media Viewer</span>
              </div>
              <div className="flex items-center gap-2">
                {Boolean(lightboxMedia.annotations && lightboxMedia.annotations.length > 0) && (
                  <button
                    type="button"
                    onClick={(e) => handleToggle(lightboxMedia.id, e)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      isAnnotationActive(lightboxMedia.id)
                        ? 'bg-[#FEE2E2] border-[#FECACA] text-[#DC2626]'
                        : 'bg-[#FFFFFF] border-[#E2E8F0] text-[#1E293B]'
                    }`}
                  >
                    {isAnnotationActive(lightboxMedia.id) ? (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>Annotated Mode</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>Clean Original</span>
                      </>
                    )}
                  </button>
                )}
                <button
                  onClick={() => setLightboxMedia(null)}
                  className="w-8 h-8 rounded-lg bg-[#F8FAFC] hover:bg-[#E2E8F0] text-[#64748B] flex items-center justify-center transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="relative flex-1 bg-[#F8FAFC] flex items-center justify-center p-4 overflow-hidden min-h-[400px]">
              {lightboxMedia.media_type === 'video' ? (
                <video
                  src={lightboxMedia.url}
                  controls
                  autoPlay
                  className="block max-h-[65vh] w-auto max-w-full rounded-lg"
                />
              ) : (
                <AnnotatedImage
                  media={lightboxMedia}
                  showAnnotations={isAnnotationActive(lightboxMedia.id)}
                  alt="Enlarged inspection finding"
                  containerClassName="relative inline-block rounded-lg overflow-hidden border border-[#E2E8F0]"
                  className="block max-h-[65vh] w-auto max-w-full"
                />
              )}
            </div>

            <div className="bg-[#FFFFFF] p-5 border-t border-[#E2E8F0] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <p className="text-sm font-medium text-[#1E293B]">{lightboxMedia.caption}</p>
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
                  <span className="flex items-center gap-1">
                    <UserCheck className="w-3.5 h-3.5 text-[#2563EB]" />
                    <span>{lightboxMedia.uploader_name || 'Technician'}</span>
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#64748B]" />
                    <span>{new Date(lightboxMedia.created_at).toLocaleString()}</span>
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <a
                  href={lightboxMedia.annotated_url || lightboxMedia.url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#FFFFFF] hover:bg-[#F8FAFC] text-[#1E293B] border border-[#E2E8F0]"
                >
                  Open Full Image
                </a>
                <button
                  onClick={() => setLightboxMedia(null)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isUploadModalOpen && (
        <MediaUploadModal
          job={job}
          isOpen={isUploadModalOpen}
          onClose={() => setIsUploadModalOpen(false)}
        />
      )}
    </div>
  );
}
