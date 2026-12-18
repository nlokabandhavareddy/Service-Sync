import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';

interface MapProps {
  liveTracking?: boolean;
}

export default function Map({ liveTracking = false }: MapProps) {
  const [coordinate, setCoordinate] = useState({
    latitude: 37.78825,
    longitude: -122.4324,
  });

  useEffect(() => {
    if (!liveTracking) return;

    // Simulate vehicle movement
    const interval = setInterval(() => {
      setCoordinate(prev => ({
        latitude: prev.latitude + (Math.random() - 0.2) * 0.0005,
        longitude: prev.longitude + (Math.random() - 0.2) * 0.0005,
      }));
    }, 2000);

    return () => clearInterval(interval);
  }, [liveTracking]);

  return (
    <MapView 
      style={styles.map}
      provider={PROVIDER_DEFAULT}
      region={{
        ...coordinate,
        latitudeDelta: 0.02,
        longitudeDelta: 0.02,
      }}
    >
      <Marker
        coordinate={coordinate}
        title="Pickup Vehicle"
        description="En route"
      >
        <View style={styles.markerContainer}>
          <Ionicons name="car" size={20} color={theme.colors.primary} />
        </View>
      </Marker>
    </MapView>
  );
}

const styles = StyleSheet.create({
  map: { width: '100%', height: '100%' },
  markerContainer: {
    backgroundColor: theme.colors.surface,
    padding: 6,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: theme.colors.primary,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 5,
    elevation: 8,
  }
});
