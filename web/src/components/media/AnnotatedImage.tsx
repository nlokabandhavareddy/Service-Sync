'use client';

import React from 'react';
import { AnnotationItem, MediaItem } from '@/types/database';

interface AnnotatedImageProps {
  media: MediaItem;
  showAnnotations: boolean;
  alt?: string;
  className?: string;
  containerClassName?: string;
  compact?: boolean;
}

/**
 * Renders an inspection photo with either its flattened `annotated_url`
 * or a responsive vector SVG overlay from `media.annotations` (percentage coords).
 */
export function AnnotatedImage({
  media,
  showAnnotations,
  alt,
  className = 'w-full h-full object-cover',
  containerClassName = 'relative w-full h-full',
  compact = false,
}: AnnotatedImageProps) {
  const hasFlattenedAnnotated = Boolean(media.annotated_url && media.annotated_url !== media.original_url);
  const src =
    showAnnotations && hasFlattenedAnnotated
      ? media.annotated_url!
      : media.original_url || media.url;

  const shouldRenderVectorOverlay =
    showAnnotations && !hasFlattenedAnnotated && Boolean(media.annotations && media.annotations.length > 0);

  return (
    <div className={containerClassName}>
      <img
        src={src}
        alt={alt || media.caption || 'Inspection photo'}
        className={className}
      />

      {shouldRenderVectorOverlay && (
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <defs>
            {media.annotations!.map((ann) => (
              <marker
                key={`marker-${ann.id}`}
                id={`arrowhead-${media.id}-${ann.id}`}
                markerWidth="5"
                markerHeight="5"
                refX="4"
                refY="2.5"
                orient="auto"
              >
                <polygon points="0 0, 5 2.5, 0 5" fill={ann.color} />
              </marker>
            ))}
          </defs>

          {media.annotations!.map((ann) => renderSvgAnnotation(ann, media.id, compact))}
        </svg>
      )}

      {shouldRenderVectorOverlay && !compact && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {media.annotations!.map((ann) => {
            if (!ann.label) return null;
            const topOffset =
              ann.type === 'circle'
                ? Math.max(4, ann.y - (ann.radius || 14) - 4)
                : Math.max(4, ann.y - 6);
            const leftPos = Math.min(82, Math.max(18, ann.x));

            return (
              <div
                key={`label-${ann.id}`}
                style={{
                  left: `${leftPos}%`,
                  top: `${topOffset}%`,
                  borderColor: ann.color,
                }}
                className="absolute -translate-x-1/2 -translate-y-full px-2 py-0.5 rounded-md bg-slate-950/90 border text-[10px] font-bold text-white shadow-lg whitespace-nowrap max-w-[85%] truncate"
              >
                {ann.label}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function renderSvgAnnotation(ann: AnnotationItem, mediaId: string, compact: boolean) {
  const strokeWidth = compact ? 1.4 : 1.0;

  if (ann.type === 'circle') {
    const r = ann.radius || 14;
    return (
      <g key={ann.id}>
        <circle
          cx={ann.x}
          cy={ann.y}
          r={r}
          fill={`${ann.color}26`}
          stroke={ann.color}
          strokeWidth={strokeWidth}
        />
        <circle cx={ann.x} cy={ann.y} r={compact ? 1.4 : 1.0} fill={ann.color} />
      </g>
    );
  }

  if (ann.type === 'arrow') {
    const endX = ann.endX ?? Math.min(95, ann.x + 14);
    const endY = ann.endY ?? Math.min(95, ann.y + 12);
    return (
      <line
        key={ann.id}
        x1={ann.x}
        y1={ann.y}
        x2={endX}
        y2={endY}
        stroke={ann.color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        markerEnd={`url(#arrowhead-${mediaId}-${ann.id})`}
      />
    );
  }

  if (ann.type === 'rectangle') {
    return (
      <rect
        key={ann.id}
        x={ann.x}
        y={ann.y}
        width={ann.width || 20}
        height={ann.height || 16}
        fill={`${ann.color}22`}
        stroke={ann.color}
        strokeWidth={strokeWidth}
        rx={1}
      />
    );
  }

  if (ann.type === 'pen' && ann.points && ann.points.length > 1) {
    const pointsStr = ann.points.map((p) => `${p.x},${p.y}`).join(' ');
    return (
      <polyline
        key={ann.id}
        points={pointsStr}
        fill="none"
        stroke={ann.color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    );
  }

  return null;
}
