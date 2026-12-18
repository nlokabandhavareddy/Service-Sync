import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

export interface TrackingGaragePin {
  id: string;
  name: string;
  address?: string;
  city?: string;
  latitude?: number | null;
  longitude?: number | null;
  distance_km?: number | null;
  rating_avg?: number;
  rating?: number;
  operating_hours?: string;
}

export interface TrackingMapCanvasProps {
  customerLat: number | null;
  customerLng: number | null;
  customerLabel?: string;
  garages: TrackingGaragePin[];
  selectedGarageId?: string | null;
  onSelectGarage?: (garage: TrackingGaragePin) => void;
}

function escapeHtml(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export default function TrackingMapCanvas({
  customerLat,
  customerLng,
  customerLabel,
  garages,
  selectedGarageId,
}: TrackingMapCanvasProps) {
  const srcDoc = useMemo(() => {
    const markersData = garages
      .filter((g) => g.latitude != null && g.longitude != null)
      .map((g) => ({
        id: g.id,
        name: g.name,
        shortName: `${g.name.slice(0, 20)}${g.name.length > 20 ? '...' : ''}`,
        address: g.address || g.city || '',
        lat: Number(g.latitude),
        lng: Number(g.longitude),
        dist: g.distance_km != null ? `${Number(g.distance_km).toFixed(1)} km` : '',
        rating: Number(g.rating_avg ?? g.rating ?? 4.8).toFixed(1),
        selected: g.id === selectedGarageId,
      }));

    const hasCust = customerLat != null && customerLng != null;
    const centerLat = hasCust ? Number(customerLat) : markersData[0]?.lat ?? 13.0827;
    const centerLng = hasCust ? Number(customerLng) : markersData[0]?.lng ?? 80.2707;

    return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<style>
  html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
  .leaflet-div-icon { background: transparent !important; border: none !important; }
</style>
</head>
<body>
<div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
  var map = L.map('map', { zoomControl: true, scrollWheelZoom: false }).setView([${centerLat}, ${centerLng}], 12);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19
  }).addTo(map);

  var bounds = [];
  ${
    hasCust
      ? `
  bounds.push([${centerLat}, ${centerLng}]);
  var custIcon = L.divIcon({
    html: '<div style="width:16px;height:16px;border-radius:9999px;background:#2563EB;border:3px solid #FFFFFF;box-shadow:0 0 0 5px rgba(37,99,235,0.28);"></div>',
    iconSize: [16, 16],
    iconAnchor: [8, 8]
  });
  L.marker([${centerLat}, ${centerLng}], { icon: custIcon }).addTo(map)
    .bindPopup('<strong>Your Current Location</strong><br/>${escapeHtml(
      customerLabel || 'Detected GPS'
    )}');
  `
      : ''
  }

  var garages = ${JSON.stringify(markersData)};
  garages.forEach(function(g) {
    bounds.push([g.lat, g.lng]);
    var bg = g.selected ? '#1D4ED8' : '#FFFFFF';
    var fg = g.selected ? '#FFFFFF' : '#1E293B';
    var border = g.selected ? '#1E3A8A' : '#2563EB';
    var icon = L.divIcon({
      html: '<div style="display:inline-flex;align-items:center;gap:4px;padding:4px 10px;border-radius:9999px;background:' + bg + ';color:' + fg + ';border:2px solid ' + border + ';font-size:11px;font-weight:700;white-space:nowrap;box-shadow:0 2px 8px rgba(15,23,42,0.18);"><span>&#128295; ' + g.shortName + '</span>' + (g.dist ? '<span style="opacity:0.85;">(' + g.dist + ')</span>' : '') + '</div>',
      iconSize: [160, 28],
      iconAnchor: [80, 14]
    });
    var dirUrl = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(g.lat + ',' + g.lng);
    var m = L.marker([g.lat, g.lng], { icon: icon }).addTo(map);
    m.bindPopup(
      '<div style="font-size:12px;line-height:1.4;min-width:190px;">' +
      '<strong style="color:#1E293B;">' + g.name + '</strong><br/>' +
      '<span style="color:#2563EB;font-weight:600;">&#9733; ' + g.rating + (g.dist ? ' &bull; ' + g.dist : '') + '</span><br/>' +
      '<span style="color:#64748B;">' + g.address + '</span><br/>' +
      '<a href="' + dirUrl + '" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:6px;padding:4px 10px;border-radius:9999px;background:#2563EB;color:#FFFFFF;text-decoration:none;font-weight:600;font-size:11px;">Directions &#8599;</a>' +
      '</div>'
    );
    if (g.selected) m.openPopup();
  });

  if (bounds.length > 1) {
    map.fitBounds(L.latLngBounds(bounds), { padding: [36, 36], maxZoom: 13 });
  } else if (bounds.length === 1) {
    map.setView(bounds[0], 13);
  }
</script>
</body>
</html>`;
  }, [customerLat, customerLng, customerLabel, garages, selectedGarageId]);

  return (
    <View style={styles.wrap}>
      {React.createElement('iframe', {
        srcDoc,
        title: 'Interactive Nearby Service Centers Map',
        style: {
          width: '100%',
          height: 360,
          border: 'none',
          borderRadius: 14,
          backgroundColor: '#F1F5F9',
        },
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    height: 360,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
});
