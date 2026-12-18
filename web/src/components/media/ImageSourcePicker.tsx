'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Camera, FolderOpen, Loader2, RefreshCw, X } from 'lucide-react';

export interface ImageSourcePickerProps {
  onFileSelected: (file: File) => void | Promise<void>;
  acceptVideo?: boolean;
  loading?: boolean;
  label?: string;
  sublabel?: string;
  className?: string;
  children?: React.ReactNode;
}

export function ImageSourcePicker({
  onFileSelected,
  acceptVideo = false,
  loading = false,
  label = 'Upload Image',
  sublabel = 'Capture with camera or choose from saved files',
  className = '',
  children,
}: ImageSourcePickerProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const fallbackCaptureInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopCameraStream();
  }, []);

  const handleSavedFilesPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMenuOpen(false);
    setCameraOpen(false);
    void onFileSelected(file);
  };

  const startLiveCamera = async (mode: 'environment' | 'user' = facingMode) => {
    setCameraError(null);
    stopCameraStream();

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      // Fallback for older browsers / native capture
      fallbackCaptureInputRef.current?.click();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode },
        audio: false,
      });
      streamRef.current = stream;
      setMenuOpen(false);
      setCameraOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      });
    } catch {
      setCameraError('Could not access live camera directly. You can capture via device camera or choose saved files.');
      fallbackCaptureInputRef.current?.click();
    }
  };

  const handleCaptureSnapshot = () => {
    const video = videoRef.current;
    if (!video) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `camera-capture-${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        stopCameraStream();
        setCameraOpen(false);
        void onFileSelected(file);
      },
      'image/jpeg',
      0.92
    );
  };

  return (
    <>
      {/* Hidden native inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept={acceptVideo ? 'image/*,video/*' : 'image/*'}
        onChange={handleSavedFilesPick}
        className="hidden"
      />
      <input
        ref={fallbackCaptureInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleSavedFilesPick}
        className="hidden"
      />

      {/* Trigger element */}
      <button
        type="button"
        disabled={loading}
        onClick={() => {
          setCameraError(null);
          setMenuOpen(true);
        }}
        className={
          className ||
          'w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#EFF6FF] border border-dashed border-[#BFDBFE] hover:border-[#2563EB] text-xs font-semibold text-[#2563EB] cursor-pointer disabled:opacity-60'
        }
      >
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          children || (
            <>
              <Camera className="w-4 h-4" />
              <span>{label}</span>
            </>
          )
        )}
      </button>

      {/* Camera / Saved Files Choice Modal */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center p-4"
          onClick={() => setMenuOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#1E293B]">{label}</h3>
                <p className="text-xs text-[#64748B]">{sublabel}</p>
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="p-1.5 rounded-full bg-[#F8FAFC] text-[#64748B]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {cameraError && (
              <div className="p-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[11px] text-[#DC2626]">
                {cameraError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => void startLiveCamera(facingMode)}
                className="flex flex-col items-center justify-center gap-2 p-4 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] hover:border-[#2563EB] text-[#2563EB] transition-colors"
              >
                <div className="w-11 h-11 rounded-full bg-[#2563EB] text-white flex items-center justify-center">
                  <Camera className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-[#1E293B]">Camera</span>
                <span className="text-[11px] text-[#64748B]">Take a photo</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex flex-col items-center justify-center gap-2 p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#2563EB] text-[#1E293B] transition-colors"
              >
                <div className="w-11 h-11 rounded-full bg-[#DBEAFE] text-[#2563EB] flex items-center justify-center">
                  <FolderOpen className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-[#1E293B]">Saved Files</span>
                <span className="text-[11px] text-[#64748B]">
                  {acceptVideo ? 'Photo or video' : 'Browse device'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live Web Camera Viewfinder Modal */}
      {cameraOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#FFFFFF] overflow-hidden shadow-xl space-y-4 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[#1E293B]">Take Photo with Camera</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const next = facingMode === 'environment' ? 'user' : 'environment';
                    setFacingMode(next);
                    void startLiveCamera(next);
                  }}
                  className="p-2 rounded-full bg-[#EFF6FF] text-[#2563EB]"
                  title="Switch Camera"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopCameraStream();
                    setCameraOpen(false);
                  }}
                  className="p-2 rounded-full bg-[#F8FAFC] text-[#64748B]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="rounded-xl overflow-hidden bg-black aspect-[4/3]">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  stopCameraStream();
                  setCameraOpen(false);
                }}
                className="py-2.5 rounded-full text-xs font-semibold bg-[#F8FAFC] border border-[#E2E8F0] text-[#64748B]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCaptureSnapshot}
                className="py-2.5 rounded-full text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white inline-flex items-center justify-center gap-1.5"
              >
                <Camera className="w-4 h-4" />
                <span>Capture Photo</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
