'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { AnnotationItem } from '@/types/database';
import { 
  Circle, 
  ArrowUpRight, 
  PenTool, 
  Undo, 
  Trash2, 
  Eye, 
  EyeOff, 
  Sparkles,
  AlertCircle
} from 'lucide-react';

interface AnnotationCanvasProps {
  imageSrc: string;
  onSave: (annotatedDataUrl: string, annotations: AnnotationItem[]) => void;
  onCancel?: () => void;
}

type ToolMode = 'circle' | 'arrow' | 'pen';

interface InternalAnnotation extends AnnotationItem {
  endX?: number;
  endY?: number;
  points?: { x: number; y: number }[];
}

export function AnnotationCanvas({ imageSrc, onSave, onCancel }: AnnotationCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);

  const [activeTool, setActiveTool] = useState<ToolMode>('circle');
  const [selectedColor, setSelectedColor] = useState<string>('#EF4444'); // Default Crimson Red
  const lineWidth = 4;
  const [defectLabel, setDefectLabel] = useState<string>('Defect Point');
  const [showAnnotations, setShowAnnotations] = useState<boolean>(true);

  const [annotations, setAnnotations] = useState<InternalAnnotation[]>([]);
  const [isDrawing, setIsDrawing] = useState<boolean>(false);
  const [currentAnnotation, setCurrentAnnotation] = useState<InternalAnnotation | null>(null);
  const [imageLoaded, setImageLoaded] = useState<boolean>(false);

  // Available colors (with red first as per requirement)
  const COLORS = [
    { name: 'Defect Red', value: '#EF4444' },
    { name: 'Caution Amber', value: '#F59E0B' },
    { name: 'Diagnostic Cyan', value: '#06B6D4' },
    { name: 'Verified Green', value: '#10B981' },
  ];

  // Quick preset labels
  const PRESET_LABELS = [
    'Critical Wear',
    'Rotor Grooving',
    'Fluid Leak',
    'Cracked / Torn',
    'Corroded Point',
    'Safety Hazard',
  ];

  // Load image (with CORS fallback for external images)
  useEffect(() => {
    setImageLoaded(false);
    let active = true;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!active) return;
      imageRef.current = img;
      setImageLoaded(true);
    };
    img.onerror = () => {
      if (!active) return;
      // Retry without crossOrigin so image still displays; vector overlay handles fallback export
      const fallbackImg = new Image();
      fallbackImg.onload = () => {
        if (!active) return;
        imageRef.current = fallbackImg;
        setImageLoaded(true);
      };
      fallbackImg.src = imageSrc;
    };
    img.src = imageSrc;

    return () => {
      active = false;
    };
  }, [imageSrc]);

  const drawAnnotation = useCallback((ctx: CanvasRenderingContext2D, ann: InternalAnnotation, isDraft = false) => {
    ctx.save();
    ctx.strokeStyle = ann.color;
    ctx.fillStyle = ann.color;
    ctx.lineWidth = lineWidth * (ctx.canvas.width / 800); // Scale with resolution
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Neon glow effect for high visibility
    ctx.shadowColor = ann.color;
    ctx.shadowBlur = isDraft ? 12 : 8;

    if (ann.type === 'circle') {
      const rx = Math.abs((ann.endX ?? ann.x) - ann.x);
      const ry = Math.abs((ann.endY ?? ann.y) - ann.y);
      const radius = Math.max(rx, ry, ann.radius || 10);
      const centerX = ann.x;
      const centerY = ann.y;

      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.stroke();

      // Translucent fill for target highlight
      ctx.fillStyle = ann.color + '22';
      ctx.fill();

      // Pulsing crosshair mark at center
      ctx.beginPath();
      ctx.arc(centerX, centerY, 4, 0, Math.PI * 2);
      ctx.fillStyle = ann.color;
      ctx.fill();

      // Label badge
      if (ann.label) {
        ctx.shadowBlur = 0;
        const fontSize = Math.max(14, Math.round(ctx.canvas.width / 55));
        ctx.font = `bold ${fontSize}px sans-serif`;
        const textWidth = ctx.measureText(ann.label).width;
        const badgeX = centerX - textWidth / 2 - 8;
        const badgeY = centerY - radius - fontSize - 12;

        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.strokeStyle = ann.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(badgeX, badgeY, textWidth + 16, fontSize + 10, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(ann.label, badgeX + 8, badgeY + fontSize + 1);
      }
    } else if (ann.type === 'arrow') {
      const startX = ann.x;
      const startY = ann.y;
      const endX = ann.endX ?? ann.x + 40;
      const endY = ann.endY ?? ann.y + 40;

      // Draw shaft
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.stroke();

      // Arrowhead
      const angle = Math.atan2(endY - startY, endX - startX);
      const headLength = 22 * (ctx.canvas.width / 800);
      ctx.beginPath();
      ctx.moveTo(endX, endY);
      ctx.lineTo(
        endX - headLength * Math.cos(angle - Math.PI / 6),
        endY - headLength * Math.sin(angle - Math.PI / 6)
      );
      ctx.lineTo(
        endX - headLength * Math.cos(angle + Math.PI / 6),
        endY - headLength * Math.sin(angle + Math.PI / 6)
      );
      ctx.closePath();
      ctx.fill();

      // Optional label near start
      if (ann.label) {
        ctx.shadowBlur = 0;
        const fontSize = Math.max(13, Math.round(ctx.canvas.width / 60));
        ctx.font = `bold ${fontSize}px sans-serif`;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        const textW = ctx.measureText(ann.label).width;
        ctx.fillRect(startX - textW / 2 - 6, startY - fontSize - 8, textW + 12, fontSize + 8);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(ann.label, startX - textW / 2, startY - 4);
      }
    } else if (ann.type === 'pen' && ann.points && ann.points.length > 1) {
      ctx.beginPath();
      ctx.moveTo(ann.points[0].x, ann.points[0].y);
      for (let i = 1; i < ann.points.length; i++) {
        ctx.lineTo(ann.points[i].x, ann.points[i].y);
      }
      ctx.stroke();
    }

    ctx.restore();
  }, [lineWidth]);

  // Redraw canvas whenever annotations change
  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imageRef.current) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = imageRef.current;
    canvas.width = img.naturalWidth || 1000;
    canvas.height = img.naturalHeight || 750;

    // Clear and draw base image
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    if (!showAnnotations) return;

    // Draw all completed annotations
    annotations.forEach(ann => drawAnnotation(ctx, ann));

    // Draw active drawing annotation
    if (currentAnnotation) {
      drawAnnotation(ctx, currentAnnotation, true);
    }
  }, [annotations, currentAnnotation, showAnnotations, drawAnnotation]);

  useEffect(() => {
    if (imageLoaded) {
      redrawCanvas();
    }
  }, [imageLoaded, annotations, currentAnnotation, showAnnotations, redrawCanvas]);

  // Coordinates mapping
  const getCanvasCoordinates = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { x, y } = getCanvasCoordinates(e);
    setIsDrawing(true);

    const newAnnotation: InternalAnnotation = {
      id: `ann_${Date.now()}`,
      type: activeTool,
      x,
      y,
      endX: x,
      endY: y,
      color: selectedColor,
      label: defectLabel,
      points: activeTool === 'pen' ? [{ x, y }] : undefined,
    };

    setCurrentAnnotation(newAnnotation);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !currentAnnotation) return;
    const { x, y } = getCanvasCoordinates(e);

    if (activeTool === 'pen') {
      setCurrentAnnotation(prev => ({
        ...prev!,
        points: [...(prev?.points || []), { x, y }],
      }));
    } else {
      setCurrentAnnotation(prev => ({
        ...prev!,
        endX: x,
        endY: y,
      }));
    }
  };

  const handleMouseUp = () => {
    if (!isDrawing || !currentAnnotation) return;
    setIsDrawing(false);

    // Filter out accidental clicks
    const distance = Math.hypot(
      (currentAnnotation.endX ?? currentAnnotation.x) - currentAnnotation.x,
      (currentAnnotation.endY ?? currentAnnotation.y) - currentAnnotation.y
    );

    if (activeTool !== 'pen' && distance < 10) {
      // Default standard defect circle if user simply clicks
      const defaultCircle: InternalAnnotation = {
        ...currentAnnotation,
        type: 'circle',
        radius: 45 * ((canvasRef.current?.width || 800) / 800),
      };
      setAnnotations(prev => [...prev, defaultCircle]);
    } else {
      setAnnotations(prev => [...prev, currentAnnotation]);
    }

    setCurrentAnnotation(null);
  };

  const handleUndo = () => {
    setAnnotations(prev => prev.slice(0, -1));
  };

  const handleClear = () => {
    setAnnotations([]);
  };

  const handleExport = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Generate high quality JPEG composite (falls back cleanly if canvas is CORS-tainted)
    let dataUrl = '';
    try {
      dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    } catch {
      dataUrl = '';
    }

    const toPct = (val: number, total: number) => Math.round((val / total) * 1000) / 10;

    // Convert annotations to relative percentages so vector fallback remains responsive
    const relativeAnnotations: AnnotationItem[] = annotations.map((ann) => {
      const rx = Math.abs((ann.endX ?? ann.x) - ann.x);
      const ry = Math.abs((ann.endY ?? ann.y) - ann.y);
      const computedRadius = ann.type === 'circle' ? Math.max(rx, ry, ann.radius || 10) : ann.radius;

      return {
        id: ann.id,
        type: ann.type,
        x: toPct(ann.x, canvas.width),
        y: toPct(ann.y, canvas.height),
        endX: ann.endX !== undefined ? toPct(ann.endX, canvas.width) : undefined,
        endY: ann.endY !== undefined ? toPct(ann.endY, canvas.height) : undefined,
        radius: computedRadius ? toPct(computedRadius, canvas.width) : undefined,
        points: ann.points?.map((p) => ({
          x: toPct(p.x, canvas.width),
          y: toPct(p.y, canvas.height),
        })),
        color: ann.color,
        label: ann.label,
      };
    });

    onSave(dataUrl, relativeAnnotations);
  };

  return (
    <div className="flex flex-col bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl overflow-hidden shadow-sm">
      {/* Top Toolbar */}
      <div className="bg-[#F8FAFC] border-b border-[#E2E8F0] p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        {/* Tool Selectors */}
        <div className="flex items-center gap-1.5 bg-[#FFFFFF] p-1 rounded-lg border border-[#E2E8F0]">
          <button
            type="button"
            onClick={() => setActiveTool('circle')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              activeTool === 'circle'
                ? 'bg-[#FEE2E2] text-[#DC2626]'
                : 'text-[#64748B] hover:text-[#1E293B]'
            }`}
          >
            <Circle className="w-3.5 h-3.5 text-[#DC2626]" />
            <span>Red Circle (Defect)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTool('arrow')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              activeTool === 'arrow'
                ? 'bg-[#DBEAFE] text-[#2563EB]'
                : 'text-[#64748B] hover:text-[#1E293B]'
            }`}
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>Arrow Pointer</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTool('pen')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              activeTool === 'pen'
                ? 'bg-[#DBEAFE] text-[#2563EB]'
                : 'text-[#64748B] hover:text-[#1E293B]'
            }`}
          >
            <PenTool className="w-3.5 h-3.5" />
            <span>Freehand</span>
          </button>
        </div>

        {/* Color Palette */}
        <div className="flex items-center gap-1.5 bg-[#FFFFFF] p-1.5 rounded-lg border border-[#E2E8F0]">
          {COLORS.map(c => (
            <button
              key={c.value}
              type="button"
              onClick={() => setSelectedColor(c.value)}
              title={c.name}
              className={`w-5 h-5 rounded-full transition-transform ${
                selectedColor === c.value ? 'scale-110 ring-2 ring-[#2563EB] ring-offset-1' : 'opacity-75 hover:opacity-100'
              }`}
              style={{ backgroundColor: c.value }}
            />
          ))}
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAnnotations(!showAnnotations)}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border ${
              showAnnotations
                ? 'bg-[#FFFFFF] text-[#1E293B] border-[#E2E8F0]'
                : 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]'
            }`}
            title="Toggle markup visibility"
          >
            {showAnnotations ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{showAnnotations ? 'Hide' : 'Show'} Overlay</span>
          </button>

          <button
            type="button"
            onClick={handleUndo}
            disabled={annotations.length === 0}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[#FFFFFF] hover:bg-[#F8FAFC] disabled:opacity-40 text-[#1E293B] border border-[#E2E8F0]"
            title="Undo last annotation"
          >
            <Undo className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Undo</span>
          </button>

          <button
            type="button"
            onClick={handleClear}
            disabled={annotations.length === 0}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[#FFFFFF] hover:bg-[#FEF2F2] disabled:opacity-40 text-[#DC2626] border border-[#E2E8F0]"
            title="Clear all"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Clear</span>
          </button>
        </div>
      </div>

      {/* Preset Labels & Instruction Banner */}
      <div className="bg-[#FFFFFF] border-b border-[#E2E8F0] px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-[#1E293B]">
          <span className="text-[#64748B]">Defect Callout:</span>
          <input
            type="text"
            value={defectLabel}
            onChange={(e) => setDefectLabel(e.target.value)}
            placeholder="Type custom note..."
            className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg px-2.5 py-1 text-xs text-[#1E293B] focus:outline-none focus:border-[#2563EB] w-44"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto">
          <span className="text-[11px] text-[#64748B] hidden sm:inline">Quick presets:</span>
          {PRESET_LABELS.map(preset => (
            <button
              key={preset}
              type="button"
              onClick={() => setDefectLabel(preset)}
              className={`px-2 py-0.5 rounded text-[11px] font-medium border ${
                defectLabel === preset
                  ? 'bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]'
                  : 'bg-[#F8FAFC] text-[#64748B] border-[#E2E8F0] hover:text-[#1E293B]'
              }`}
            >
              {preset}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Canvas Workspace */}
      <div
        ref={containerRef}
        className="relative bg-[#F8FAFC] flex items-center justify-center p-2 sm:p-4 min-h-[380px] max-h-[580px] overflow-hidden select-none"
      >
        {!imageLoaded && (
          <div className="flex flex-col items-center justify-center text-[#64748B] gap-2">
            <div className="w-8 h-8 border-2 border-[#2563EB] border-t-transparent rounded-full animate-spin"></div>
            <span className="text-xs">Loading inspection photo...</span>
          </div>
        )}

        <canvas
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          className="max-w-full max-h-[520px] object-contain rounded-lg cursor-crosshair border border-[#E2E8F0]"
          style={{ display: imageLoaded ? 'block' : 'none' }}
        />

        {imageLoaded && (
          <div className="absolute bottom-4 left-6 bg-[#FFFFFF] border border-[#E2E8F0] px-3 py-1.5 rounded-lg text-xs text-[#64748B] flex items-center gap-2 pointer-events-none shadow-sm">
            <span className="inline-flex rounded-full h-2 w-2 bg-[#DC2626]"></span>
            <span className="font-semibold text-[#1E293B]">{annotations.length}</span>
            <span>defect markups drawn</span>
          </div>
        )}
      </div>

      {/* Bottom Action Footer */}
      <div className="bg-[#FFFFFF] border-t border-[#E2E8F0] p-3 sm:p-4 flex items-center justify-between gap-3">
        <div className="text-xs text-[#64748B] flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 text-[#DC2626]" />
          <span>Click &amp; drag on the defect area to draw a highlighted red circle.</span>
        </div>

        <div className="flex items-center gap-2">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-[#64748B] hover:text-[#1E293B] bg-[#FFFFFF] border border-[#E2E8F0]"
            >
              Cancel
            </button>
          )}

          <button
            type="button"
            onClick={handleExport}
            className="flex items-center gap-2 px-5 py-2 rounded-lg text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Apply Visual Annotations</span>
          </button>
        </div>
      </div>
    </div>
  );
}
