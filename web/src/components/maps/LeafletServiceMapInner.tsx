'use client';

import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Garage } from '@/types/database';
import { buildGoogleMapsDirectionsUrl, isServiceCenterOpenNow } from '@/lib/location';

export interface InteractiveServiceMapProps {
  customerLat: number | null;
  customerLng: number | null;
  customerLabel?: string;
  garages: Garage[];
  selectedGarageId?: string | null;
  onSelectGarage?: (garage: Garage) => void;
  heightClass?: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export default function LeafletServiceMapInner({
  customerLat,
  customerLng,
  customerLabel,
  garages,
  selectedGarageId,
  onSelectGarage,
  heightClass = 'h-80 sm:h-96',
}: InteractiveServiceMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const onSelectGarageRef = useRef(onSelectGarage);
  onSelectGarageRef.current = onSelectGarage;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [20.5937, 78.9629],
      zoom: 5,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const boundsPoints: [number, number][] = [];

    // Customer location blue marker
    if (customerLat != null && customerLng != null) {
      boundsPoints.push([customerLat, customerLng]);
      const customerIcon = L.divIcon({
        className: 'servicesync-customer-marker',
        html: `<div style="width:18px;height:18px;border-radius:9999px;background:#2563EB;border:3px solid #FFFFFF;box-shadow:0 0 0 4px rgba(37,99,235,0.28);"></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });

      L.marker([customerLat, customerLng], { icon: customerIcon })
        .addTo(group)
        .bindPopup(
          `<div style="font-family:sans-serif;font-size:12px;">
            <strong style="color:#2563EB;">Your Current Location</strong><br/>
            <span style="color:#475569;">${escapeHtml(
              customerLabel || `${customerLat.toFixed(4)}, ${customerLng.toFixed(4)}`
            )}</span>
          </div>`
        );
    }

    // Service center markers
    garages.forEach((g) => {
      if (g.latitude == null || g.longitude == null) return;
      boundsPoints.push([g.latitude, g.longitude]);

      const isSelected = selectedGarageId === g.id;
      const openState = isServiceCenterOpenNow(g.operating_hours);
      const distLabel =
        g.distance_km != null ? `${g.distance_km.toFixed(1)} km away` : 'Nearby Garage';

      const safeName = escapeHtml(g.name);
      const safeShortName = escapeHtml(
        `${g.name.slice(0, 18)}${g.name.length > 18 ? '…' : ''}`
      );
      const safeAddress = escapeHtml(g.address);
      const safeOpenLabel = escapeHtml(openState.label);

      const garageIcon = L.divIcon({
        className: 'servicesync-garage-marker',
        html: `<div style="display:flex;align-items:center;gap:4px;padding:4px 9px;border-radius:9999px;background:${
          isSelected ? '#1D4ED8' : '#FFFFFF'
        };color:${isSelected ? '#FFFFFF' : '#1E293B'};border:2px solid ${
          isSelected ? '#1E3A8A' : '#2563EB'
        };font-size:11px;font-weight:700;white-space:nowrap;box-shadow:0 2px 6px rgba(15,23,42,0.18);">
          <span>🔧 ${safeShortName}</span>
          ${g.distance_km != null ? `<span style="opacity:0.85;">(${g.distance_km.toFixed(1)}km)</span>` : ''}
        </div>`,
        iconSize: [140, 28],
        iconAnchor: [70, 14],
      });

      const directionsUrl = buildGoogleMapsDirectionsUrl({
        destLat: g.latitude,
        destLng: g.longitude,
        destAddress: g.address,
        originLat: customerLat,
        originLng: customerLng,
      });

      const marker = L.marker([g.latitude, g.longitude], { icon: garageIcon }).addTo(group);

      marker.bindPopup(
        `<div style="font-family:sans-serif;min-width:200px;font-size:12px;line-height:1.45;">
          <strong style="color:#1E293B;font-size:13px;">${safeName}</strong><br/>
          <span style="color:#2563EB;font-weight:600;">★ ${g.rating_avg.toFixed(1)} • ${distLabel}</span>
          <span style="margin-left:6px;color:${openState.isOpen ? '#16A34A' : '#DC2626'};font-weight:600;">• ${safeOpenLabel}</span><br/>
          <span style="color:#64748B;">${safeAddress}</span><br/>
          <div style="margin-top:8px;display:flex;gap:6px;">
            <a href="/customer/book-service?garageId=${encodeURIComponent(g.id)}" style="padding:5px 10px;border-radius:9999px;background:#2563EB;color:#FFFFFF;text-decoration:none;font-weight:600;font-size:11px;">Book Service</a>
            <a href="${escapeHtml(directionsUrl)}" target="_blank" rel="noopener noreferrer" style="padding:5px 10px;border-radius:9999px;background:#EFF6FF;color:#2563EB;text-decoration:none;font-weight:600;font-size:11px;">Directions ↗</a>
          </div>
        </div>`
      );

      marker.on('click', () => {
        onSelectGarageRef.current?.(g);
      });

      if (isSelected) {
        marker.openPopup();
      }
    });

    if (selectedGarageId) {
      const target = garages.find((g) => g.id === selectedGarageId);
      if (target?.latitude != null && target?.longitude != null) {
        map.setView([target.latitude, target.longitude], 13, { animate: true });
        return;
      }
    }

    if (boundsPoints.length === 1) {
      map.setView(boundsPoints[0], 13);
    } else if (boundsPoints.length > 1) {
      map.fitBounds(L.latLngBounds(boundsPoints), { padding: [36, 36], maxZoom: 13 });
    }
  }, [customerLat, customerLng, customerLabel, garages, selectedGarageId]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-2xl overflow-hidden border border-[#E2E8F0] bg-[#EFF6FF] z-0`}
    />
  );
}
