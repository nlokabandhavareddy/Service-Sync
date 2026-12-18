import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';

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

export default function TrackingMapCanvas({
  customerLat,
  customerLng,
  customerLabel,
  garages,
  selectedGarageId,
  onSelectGarage,
}: TrackingMapCanvasProps) {
  const validGarages = garages.filter(
    (g) => g.latitude != null && g.longitude != null
  );
  const centerLat =
    customerLat ??
    (validGarages[0]?.latitude != null ? Number(validGarages[0].latitude) : 13.0827);
  const centerLng =
    customerLng ??
    (validGarages[0]?.longitude != null ? Number(validGarages[0].longitude) : 80.2707);

  return (
    <View style={styles.wrap}>
      <MapView
        style={styles.map}
        provider={PROVIDER_DEFAULT}
        region={{
          latitude: Number(centerLat),
          longitude: Number(centerLng),
          latitudeDelta: 0.14,
          longitudeDelta: 0.14,
        }}
      >
        {customerLat != null && customerLng != null && (
          <Marker
            coordinate={{
              latitude: Number(customerLat),
              longitude: Number(customerLng),
            }}
            title="Your Current Location"
            description={customerLabel || 'Detected GPS'}
          >
            <View style={styles.customerDot} />
          </Marker>
        )}

        {validGarages.map((g) => {
          const isSelected = g.id === selectedGarageId;
          return (
            <Marker
              key={g.id}
              coordinate={{
                latitude: Number(g.latitude),
                longitude: Number(g.longitude),
              }}
              title={g.name}
              description={
                g.distance_km != null
                  ? `${Number(g.distance_km).toFixed(1)} km away • ${g.address || ''}`
                  : g.address || ''
              }
              onPress={() => onSelectGarage?.(g)}
            >
              <View style={[styles.pinPill, isSelected && styles.pinPillActive]}>
                <Ionicons
                  name="build"
                  size={11}
                  color={isSelected ? '#FFFFFF' : '#2563EB'}
                />
                <Text
                  style={[styles.pinText, isSelected && { color: '#FFFFFF' }]}
                  numberOfLines={1}
                >
                  {g.name.slice(0, 14)}
                  {g.distance_km != null ? ` (${Number(g.distance_km).toFixed(1)}km)` : ''}
                </Text>
              </View>
            </Marker>
          );
        })}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    height: 300,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  map: {
    width: '100%',
    height: '100%',
  },
  customerDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#2563EB',
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  pinPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#2563EB',
  },
  pinPillActive: {
    backgroundColor: '#1D4ED8',
    borderColor: '#1E3A8A',
  },
  pinText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#1E293B',
  },
});
