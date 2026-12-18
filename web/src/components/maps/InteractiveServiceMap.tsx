'use client';

import dynamic from 'next/dynamic';
import type { InteractiveServiceMapProps } from './LeafletServiceMapInner';

export const InteractiveServiceMap = dynamic<InteractiveServiceMapProps>(
  () => import('./LeafletServiceMapInner'),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-80 sm:h-96 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-center text-xs text-[#64748B]">
        Loading interactive nearby service map...
      </div>
    ),
  }
);
