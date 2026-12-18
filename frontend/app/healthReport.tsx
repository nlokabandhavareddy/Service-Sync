import React, { useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, StatusBar, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { theme } from '../theme';
import Animated, { FadeInUp, useSharedValue, useAnimatedStyle, withTiming, Easing } from 'react-native-reanimated';

export default function HealthReportScreen() {

  const Gauge = ({ label, percentage, color, icon }: { label: string, percentage: number, color: string, icon: any }) => {
    const width = useSharedValue(0);

    useEffect(() => {
      width.value = withTiming(percentage, {
        duration: 1500,
        easing: Easing.out(Easing.exp)
      });
    }, []);

    const animatedStyle = useAnimatedStyle(() => {
      return {
        width: `${width.value}%`,
      };
    });

    return (
      <View style={styles.gaugeContainer}>
        <View style={styles.gaugeHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name={icon} size={18} color={theme.colors.textMuted} style={{ marginRight: 8 }} />
            <Text style={styles.gaugeLabel}>{label}</Text>
          </View>
          <Text style={[styles.gaugeValue, { color }]}>{percentage}%</Text>
        </View>
        <View style={styles.gaugeTrack}>
          <Animated.View style={[styles.gaugeFill, { backgroundColor: color }, animatedStyle]} />
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Vehicle Health Report</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        
        <Animated.View entering={FadeInUp.delay(100)} style={styles.summaryCard}>
          <View style={styles.scoreCircle}>
            <Text style={styles.scoreText}>85</Text>
            <Text style={styles.scoreSubtext}>/100</Text>
          </View>
          <View style={styles.summaryTextContainer}>
            <Text style={styles.summaryTitle}>Overall Condition: Good</Text>
            <Text style={styles.summaryDesc}>Your Honda Civic is in great shape. Tyres need attention soon.</Text>
          </View>
        </Animated.View>

        <Text style={styles.sectionTitle}>Key Metrics</Text>
        <View style={styles.metricsCard}>
          <Gauge label="Engine Health" percentage={95} color={theme.colors.success} icon="settings" />
          <Gauge label="Brake Life" percentage={80} color="#06D6A0" icon="disc" />
          <Gauge label="Fluid Levels" percentage={90} color="#118AB2" icon="water" />
          <Gauge label="Tyre Tread" percentage={40} color="#FFD166" icon="radio-button-on" />
          <Gauge label="Battery Status" percentage={20} color={theme.colors.error} icon="battery-dead" />
        </View>

        <Text style={styles.sectionTitle}>Mechanic Notes</Text>
        <View style={styles.notesCard}>
          <Ionicons name="document-text" size={24} color={theme.colors.primary} style={{ marginBottom: 10 }} />
          <Text style={styles.noteText}>&quot;Air filter was replaced. Brake pads are good for another 5,000 km. Recommend changing rear tyres before the monsoon starts as tread depth is down to 3mm.&quot;</Text>
          <Text style={styles.mechanicName}>- Raj (Lead Mechanic)</Text>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: theme.colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 20 : 10,
    paddingBottom: 20,
  },
  backButton: { padding: 5 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: theme.colors.text },
  container: { flex: 1, paddingHorizontal: 20 },
  summaryCard: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: 20,
    marginTop: 10,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    alignItems: 'center',
    ...theme.shadows.primary,
    shadowOpacity: 0.1,
  },
  scoreCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 4,
    borderColor: theme.colors.success,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 20,
  },
  scoreText: { fontSize: 28, fontWeight: 'bold', color: theme.colors.text, marginBottom: -5 },
  scoreSubtext: { fontSize: 12, color: theme.colors.textMuted },
  summaryTextContainer: { flex: 1 },
  summaryTitle: { fontSize: 16, fontWeight: 'bold', color: theme.colors.text, marginBottom: 5 },
  summaryDesc: { fontSize: 13, color: theme.colors.textMuted, lineHeight: 20 },
  sectionTitle: { fontSize: 18, fontWeight: "700", color: theme.colors.text, marginTop: 30, marginBottom: 15 },
  metricsCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  gaugeContainer: { marginBottom: 20 },
  gaugeHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  gaugeLabel: { fontSize: 14, fontWeight: '500', color: theme.colors.text },
  gaugeValue: { fontSize: 14, fontWeight: 'bold' },
  gaugeTrack: { height: 8, backgroundColor: theme.colors.border, borderRadius: 4, overflow: 'hidden' },
  gaugeFill: { height: '100%', borderRadius: 4 },
  notesCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.primary,
  },
  noteText: { fontSize: 15, color: theme.colors.text, lineHeight: 24, fontStyle: 'italic', marginBottom: 15 },
  mechanicName: { fontSize: 14, fontWeight: '600', color: theme.colors.textMuted, textAlign: 'right' }
});
