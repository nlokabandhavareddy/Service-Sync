'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Job, MediaItem, AnnotationItem } from '@/types/database';
import { AnnotationCanvas } from './AnnotationCanvas';
import { AnnotatedImage } from './AnnotatedImage';
import { ImageSourcePicker } from './ImageSourcePicker';
import { isRemoteSupabaseConfigured, store } from '@/lib/supabase/client';
import { useAuth } from '@/context/auth-context';
import {
  X,
  Camera,
  UploadCloud,
  Sparkles,
  CheckCircle2,
  Link as LinkIcon,
  Wrench,
  AlertCircle,
} from 'lucide-react';

interface MediaUploadModalProps {
  job: Job;
  isOpen: boolean;
  onClose: () => void;
  onUploaded?: (media: MediaItem) => void;
}

const MAX_FILE_BYTES = 25 * 1024 * 1024;
const MAX_DIMENSION = 1400;

const DEFECT_PRESETS = [
  {
    title: 'Brake Rotor Grooving',
    category: 'Braking System',
    url: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&q=80&w=1200',
    defaultCaption: 'Severe circumferential rotor grooving with edge lip exceeding 2.2mm wear limit.',
  },
  {
    title: 'Fluid Moisture Degradation',
    category: 'Fluids & Hydraulics',
    url: 'https://images.unsplash.com/photo-1517524008697-84bbe3c3fd98?auto=format&fit=crop&q=80&w=1200',
    defaultCaption: 'Dielectric probe measurement indicates 3.8% water contamination in brake master reservoir.',
  },
  {
    title: 'Valve Cover Oil Leak',
    category: 'Engine & Gaskets',
    url: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&q=80&w=1200',
    defaultCaption: 'Active valve cover perimeter seepage dripping onto exhaust heat shield.',
  },
  {
    title: 'Suspension Bushing Tear',
    category: 'Steering & Suspension',
    url: 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&q=80&w=1200',
    defaultCaption: 'Lower control arm rubber bushing completely torn, allowing excessive camber deflection.',
  },
];

function compressImageDataUrl(rawDataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width || 1, img.height || 1));
      const width = Math.round((img.width || 1000) * scale);
      const height = Math.round((img.height || 750) * scale);

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      try {
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      } catch {
        resolve(rawDataUrl);
      }
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

export function MediaUploadModal({ job, isOpen, onClose, onUploaded }: MediaUploadModalProps) {
  const { user } = useAuth();

  const [step, setStep] = useState<'select' | 'annotate' | 'finalize'>('select');
  const [selectedMediaType, setSelectedMediaType] = useState<'photo' | 'video'>('photo');
  const [selectedImageSrc, setSelectedImageSrc] = useState<string>(DEFECT_PRESETS[0].url);
  const [caption, setCaption] = useState<string>(DEFECT_PRESETS[0].defaultCaption);
  const [linkedEstimateItemId, setLinkedEstimateItemId] = useState<string>('');
  const [annotatedDataUrl, setAnnotatedDataUrl] = useState<string>('');
  const [annotations, setAnnotations] = useState<AnnotationItem[]>([]);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  if (!isOpen) return null;

  const estimateItems = store.getEstimateItems(job.id);

  const handlePresetSelect = (preset: (typeof DEFECT_PRESETS)[0]) => {
    setUploadError(null);
    setSelectedMediaType('photo');
    setSelectedImageSrc(preset.url);
    setCaption(preset.defaultCaption);
    setAnnotatedDataUrl('');
    setAnnotations([]);
  };

  const handleFileUpload = (file: File) => {
    setUploadError(null);
    if (!file) return;

    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');

    if (!isImage && !isVideo) {
      setUploadError('Please select a valid photo (JPG, PNG, WEBP) or short video (MP4, WEBM).');
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setUploadError('File exceeds the 25MB limit. Please choose a smaller clip or image.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async (event) => {
      const result = event.target?.result;
      if (typeof result === 'string') {
        if (isVideo) {
          setSelectedMediaType('video');
          setSelectedImageSrc(result);
          setCaption(`Inspection video: ${file.name}`);
          setAnnotatedDataUrl('');
          setAnnotations([]);
          setStep('finalize');
        } else {
          const compressed = await compressImageDataUrl(result);
          setSelectedMediaType('photo');
          setSelectedImageSrc(compressed);
          setCaption(`Inspection photograph: ${file.name}`);
          setAnnotatedDataUrl('');
          setAnnotations([]);
        }
      }
    };
    reader.onerror = () => {
      setUploadError('Unable to read the selected media file.');
    };
    reader.readAsDataURL(file);
  };

  const handleCanvasSave = (dataUrl: string, annots: AnnotationItem[]) => {
    setAnnotatedDataUrl(dataUrl);
    setAnnotations(annots);
    setStep('finalize');
  };

  const handleSubmit = () => {
    setUploadError(null);
    setIsSubmitting(true);

    try {
      const newMedia = store.addMedia(
        {
          job_id: job.id,
          estimate_item_id: linkedEstimateItemId || undefined,
          uploader_id: user?.id,
          uploader_name: `${user?.full_name || 'Technician'} (${user?.role === 'mechanic' ? 'Technician' : 'Staff'})`,
          media_type: selectedMediaType,
          url: selectedMediaType === 'video' ? selectedImageSrc : annotatedDataUrl || selectedImageSrc,
          original_url: selectedImageSrc,
          annotated_url: selectedMediaType === 'video' ? undefined : annotatedDataUrl || undefined,
          caption: caption.trim() || 'Visual inspection finding',
          annotations: selectedMediaType === 'video' ? [] : annotations,
        },
        user?.full_name || 'Technician'
      );

      setIsSubmitting(false);
      onUploaded?.(newMedia);
      onClose();
    } catch (e) {
      console.error(e);
      setUploadError(
        e instanceof Error ? e.message : 'Failed to publish visual proof. Try a smaller file.'
      );
      setIsSubmitting(false);
    }
  };

  const previewMedia: MediaItem = {
    id: 'preview-media',
    job_id: job.id,
    media_type: selectedMediaType,
    url: annotatedDataUrl || selectedImageSrc,
    original_url: selectedImageSrc,
    annotated_url: annotatedDataUrl || undefined,
    caption,
    annotations,
    created_at: new Date().toISOString(),
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl bg-[#FFFFFF] border border-[#E2E8F0] rounded-2xl shadow-lg overflow-hidden my-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#FFFFFF] px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#DBEAFE] flex items-center justify-center text-[#2563EB]">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#1E293B]">Visual Proof &amp; Defect Annotation</h3>
              <p className="text-xs text-[#64748B]">
                Upload inspection photos or short videos and draw defect callouts for the customer
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-[#F8FAFC] hover:bg-[#E2E8F0] text-[#64748B] flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-[#F8FAFC] px-6 py-2.5 border-b border-[#E2E8F0] flex items-center gap-6 text-xs">
          <button
            type="button"
            onClick={() => setStep('select')}
            className={`flex items-center gap-2 font-semibold ${step === 'select' ? 'text-[#2563EB]' : 'text-[#64748B]'
              }`}
          >
            <span
              className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step === 'select' ? 'bg-[#2563EB] text-white' : 'bg-[#E2E8F0] text-[#64748B]'
                }`}
            >
              1
            </span>
            <span>Select Photo or Video</span>
          </button>

          <span className="text-[#CBD5E1]">/</span>

          <button
            type="button"
            onClick={() => selectedMediaType === 'photo' && setStep('annotate')}
            className={`flex items-center gap-2 font-semibold ${step === 'annotate' ? 'text-[#2563EB]' : 'text-[#64748B]'
              }`}
          >
            <span
              className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step === 'annotate' ? 'bg-[#2563EB] text-white' : 'bg-[#E2E8F0] text-[#64748B]'
                }`}
            >
              2
            </span>
            <span>Draw Defect Annotations</span>
          </button>

          <span className="text-[#CBD5E1]">/</span>

          <button
            type="button"
            onClick={() => step === 'finalize' && setStep('finalize')}
            className={`flex items-center gap-2 font-semibold ${step === 'finalize' ? 'text-[#16A34A]' : 'text-[#64748B]'
              }`}
          >
            <span
              className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step === 'finalize' ? 'bg-[#16A34A] text-white' : 'bg-[#E2E8F0] text-[#64748B]'
                }`}
            >
              3
            </span>
            <span>Publish to Job Card</span>
          </button>
        </div>

        <div className="p-6">
          {uploadError && (
            <div className="mb-4 p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{uploadError}</span>
            </div>
          )}

          {step === 'select' && (
            <div className="space-y-6">
              <ImageSourcePicker
                acceptVideo
                label="Upload Inspection Photo or Video"
                sublabel="Take a live photo with Camera or pick from Saved Files (up to 25MB)"
                onFileSelected={handleFileUpload}
                className="w-full flex flex-col items-center justify-center border-2 border-dashed border-[#E2E8F0] hover:border-[#2563EB] rounded-xl p-6 bg-[#F8FAFC] transition-colors cursor-pointer"
              >
                <div className="w-12 h-12 rounded-xl bg-[#DBEAFE] flex items-center justify-center text-[#2563EB] mb-3">
                  <UploadCloud className="w-6 h-6" />
                </div>
                <span className="text-sm font-semibold text-[#1E293B]">
                  Camera or Saved Files — Inspection Photo / Short Video
                </span>
                <span className="text-xs text-[#64748B] mt-1">
                  Tap to choose Camera or Saved Files (JPG, PNG, WEBP, MP4, WEBM)
                </span>
              </ImageSourcePicker>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-bold text-[#1E293B] uppercase tracking-wider flex items-center gap-1.5">
                    <Wrench className="w-3.5 h-3.5 text-[#2563EB]" />
                    <span>Or Select Inspection Sample</span>
                  </h4>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {DEFECT_PRESETS.map((preset) => (
                    <button
                      key={preset.title}
                      type="button"
                      onClick={() => handlePresetSelect(preset)}
                      className={`relative rounded-xl overflow-hidden border text-left transition-colors ${selectedImageSrc === preset.url
                        ? 'border-[#2563EB] ring-2 ring-[#DBEAFE] bg-[#FFFFFF]'
                        : 'border-[#E2E8F0] hover:border-[#CBD5E1] bg-[#FFFFFF]'
                        }`}
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden bg-[#F8FAFC] relative">
                        <Image
                          src={preset.url}
                          alt={preset.title}
                          fill
                          sizes="(max-width: 640px) 50vw, 25vw"
                          crossOrigin="anonymous"
                          className="object-cover"
                        />
                        <span className="absolute top-1.5 left-1.5 bg-[#FFFFFF] text-[10px] font-semibold text-[#1E293B] px-1.5 py-0.5 rounded border border-[#E2E8F0]">
                          {preset.category}
                        </span>
                        {selectedImageSrc === preset.url && (
                          <div className="absolute inset-0 bg-[#2563EB]/20 flex items-center justify-center">
                            <CheckCircle2 className="w-6 h-6 text-white" />
                          </div>
                        )}
                      </div>
                      <div className="p-2">
                        <span className="text-xs font-semibold text-[#1E293B] block truncate">{preset.title}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-[#64748B] hover:text-[#1E293B] border border-[#E2E8F0]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => setStep(selectedMediaType === 'video' ? 'finalize' : 'annotate')}
                  className="flex items-center gap-2 px-5 py-2 rounded-lg text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors"
                >
                  <span>
                    {selectedMediaType === 'video'
                      ? 'Continue to Video Details'
                      : 'Proceed to Annotation Canvas'}
                  </span>
                  <Sparkles className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {step === 'annotate' && (
            <div>
              <AnnotationCanvas
                imageSrc={selectedImageSrc}
                onSave={handleCanvasSave}
                onCancel={() => setStep('select')}
              />
            </div>
          )}

          {step === 'finalize' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] overflow-hidden shadow-sm">
                  <div className="relative aspect-[4/3] w-full bg-[#F8FAFC]">
                    {selectedMediaType === 'video' ? (
                      <video
                        src={selectedImageSrc}
                        controls
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <AnnotatedImage
                        media={previewMedia}
                        showAnnotations={true}
                        alt="Annotated Inspection Proof"
                        className="w-full h-full object-cover"
                      />
                    )}
                    <div className="absolute top-2 right-2 bg-[#FEE2E2] border border-[#FECACA] text-[#DC2626] text-[10px] font-semibold px-2.5 py-1 rounded-full">
                      <span>
                        {selectedMediaType === 'video'
                          ? 'Inspection Video Clip'
                          : `${annotations.length} Defect Markup(s)`}
                      </span>
                    </div>
                  </div>
                  <div className="p-3 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-between text-xs">
                    <span className="text-[#64748B]">Target Vehicle:</span>
                    <span className="font-bold text-[#1E293B]">
                      {job.vehicle?.license_plate} ({job.vehicle?.make} {job.vehicle?.model})
                    </span>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#1E293B] mb-1.5">
                      Technician Diagnostic Caption &amp; Finding
                    </label>
                    <textarea
                      rows={3}
                      value={caption}
                      onChange={(e) => setCaption(e.target.value)}
                      placeholder="Describe the issue found on the vehicle..."
                      className="w-full bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg p-3 text-xs text-[#1E293B] placeholder-[#64748B] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1E293B] mb-1.5 flex items-center gap-1.5">
                      <LinkIcon className="w-3.5 h-3.5 text-[#2563EB]" />
                      <span>Link to Pre-Work Estimate Line Item (Optional)</span>
                    </label>
                    <select
                      value={linkedEstimateItemId}
                      onChange={(e) => setLinkedEstimateItemId(e.target.value)}
                      className="w-full bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg p-2.5 text-xs text-[#1E293B] focus:outline-none focus:border-[#2563EB]"
                    >
                      <option value="">-- General Inspection / No specific item --</option>
                      {estimateItems.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name} (${item.total_cost}) [{item.status.toUpperCase()}]
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="bg-[#DBEAFE] border border-[#BFDBFE] rounded-lg p-3 text-xs text-[#1E293B] flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold block">Instant Customer Sync</span>
                      <span className="text-[#64748B]">
                        Upon publishing, this proof appears immediately on the customer&apos;s job card.
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setStep(selectedMediaType === 'video' ? 'select' : 'annotate')}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-[#64748B] hover:text-[#1E293B]"
                >
                  {selectedMediaType === 'video' ? 'Change Video' : 'Edit Annotations'}
                </button>

                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white disabled:opacity-50 transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {isSubmitting
                      ? isRemoteSupabaseConfigured
                        ? 'Uploading to Storage...'
                        : 'Saving Visual Proof...'
                      : 'Publish Visual Proof'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
