import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';

export default function Map() {
  return (
    <View style={styles.container}>
      <Ionicons name="map-outline" size={48} color={theme.colors.textMuted} />
      <Text style={styles.text}>Live map tracking is available on the mobile app.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
  },
  text: {
    marginTop: 10,
    color: theme.colors.textMuted,
    fontSize: 14,
  }
});
