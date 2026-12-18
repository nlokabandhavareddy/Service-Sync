'use client';

import React from 'react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { NearbyServiceCentersSection } from '@/components/garages/NearbyServiceCentersSection';
import { getCustomerNavItems } from '@/lib/nav-items';

export default function FindServiceCentersPage() {
  return (
    <DashboardShell
      title="Nearby Service Centers"
      subtitle="Automatic location detection & verified partner garages"
      navItems={getCustomerNavItems()}
    >
      <div className="space-y-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B]">
            Nearby Service Centers
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B]">
            Find verified garages near your detected location or search any city, area, or postal
            code with live distance filtering and interactive directions.
          </p>
        </div>

        <NearbyServiceCentersSection defaultShowMap />
      </div>
    </DashboardShell>
  );
}
