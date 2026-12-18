import React from "react";
import { 
  ScrollView, 
  View, 
  Text, 
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  StatusBar,
  Platform 
} from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../../theme";

export default function Analytics() {
  
  const MetricCard = ({ icon, title, value, color, progress }: any) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.iconContainer}>
          <Ionicons name={icon} size={24} color={color} />
        </View>
        <Text style={styles.value}>{value}</Text>
      </View>
      <Text style={styles.titleText}>{title}</Text>
      <View style={styles.progressBarContainer}>
        <View style={[styles.progressBar, { width: `${progress}%`, backgroundColor: color }]} />
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Analytics</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>

        <View style={styles.revenueCard}>
          <Text style={styles.revenueTitle}>Total Revenue</Text>
          <Text style={styles.revenueValue}>₹4,25,000</Text>
          <View style={styles.trendContainer}>
            <Ionicons name="trending-up" size={16} color="#4ECDC4" />
            <Text style={styles.trendText}>+12.5% from last month</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Key Metrics</Text>
        
        <View style={styles.grid}>
          <MetricCard icon="people" title="Total Users" value="150" color="#4ECDC4" progress={75} />
          <MetricCard icon="car-sport" title="Registered Vehicles" value="120" color="#FF6B6B" progress={60} />
          <MetricCard icon="calendar" title="Bookings this Month" value="85" color="#FFE66D" progress={45} />
          <MetricCard icon="build" title="Active Mechanics" value="20" color="#A8E6CF" progress={90} />
        </View>
        
        <View style={styles.insightsCard}>
          <Text style={styles.insightsTitle}>Quick Insights</Text>
          <View style={styles.insightRow}>
            <Ionicons name="checkmark-circle" size={20} color="#4ECDC4" style={styles.insightIcon} />
            <Text style={styles.insightText}>User acquisition is up by 8% this week.</Text>
          </View>
          <View style={styles.insightRow}>
            <Ionicons name="warning" size={20} color="#FFE66D" style={styles.insightIcon} />
            <Text style={styles.insightText}>Booking drop-off rate increased slightly.</Text>
          </View>
          <View style={styles.insightRow}>
            <Ionicons name="star" size={20} color={theme.colors.accent} style={styles.insightIcon} />
            <Text style={styles.insightText}>Average mechanic rating is 4.6/5.0.</Text>
          </View>
        </View>
        
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 20 : 10,
    paddingBottom: 20,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  backButton: {
    padding: 5,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
  },
  revenueCard: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.lg,
    padding: 24,
    marginTop: 20,
    marginBottom: 25,
    ...theme.shadows.primary,
  },
  revenueTitle: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 16,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
  },
  revenueValue: {
    color: theme.colors.background,
    fontSize: 36,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  trendContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  trendText: {
    color: theme.colors.text,
    fontSize: 12,
    fontWeight: 'bold',
    marginLeft: 6,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 15,
    marginLeft: 4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  card: {
    width: '48%',
    backgroundColor: theme.colors.surface,
    padding: 20,
    borderRadius: theme.borderRadius.lg,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  value: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  titleText: {
    fontSize: 13,
    color: theme.colors.textMuted,
    marginBottom: 12,
  },
  progressBarContainer: {
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 3,
  },
  insightsCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: 20,
    marginTop: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card,
  },
  insightsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 16,
  },
  insightRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  insightIcon: {
    marginRight: 12,
    marginTop: 2,
  },
  insightText: {
    flex: 1,
    color: theme.colors.text,
    fontSize: 14,
    lineHeight: 20,
  }
});