import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert, SafeAreaView, Platform, RefreshControl, ScrollView, Dimensions } from "react-native";
import { router } from "expo-router";
import { apiCall } from "../../services/api";
import { theme } from "../../theme";
import { Ionicons } from "@expo/vector-icons";

const { width } = Dimensions.get("window");

export default function MyJobs() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const statuses = ["Pending", "Received", "Inspection", "In Repair", "Quality Check", "Ready"];

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    try {
      setLoading(true);
      const data = await apiCall("/bookings/mechanic", "GET");
      
      const sorted = data.sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setBookings(sorted);
    } catch (error: any) {
      if (Platform.OS === 'web') {
        window.alert("Failed to fetch jobs");
      } else {
        Alert.alert("Error", "Failed to fetch jobs");
      }
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Pending": return "#FFD166";
      case "Received": return "#F4A261";
      case "Inspection": return "#E76F51";
      case "In Repair": return "#118AB2";
      case "Quality Check": return "#06D6A0";
      case "Ready": return theme.colors.success;
      case "Completed": return theme.colors.success;
      case "Cancelled": return theme.colors.error;
      default: return theme.colors.textMuted;
    }
  };

  const renderJob = ({ item }: { item: any }) => (
    <TouchableOpacity style={[styles.jobCard, { borderTopColor: getStatusColor(item.status) }]} onPress={() => router.push({ pathname: '/(mechanic)/jobDetails', params: { id: item.id } })}>
      <View style={styles.jobHeader}>
        <Text style={styles.jobId}>Job #{item.id}</Text>
        <Text style={styles.jobTime}>{new Date(item.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</Text>
      </View>
      
      <Text style={styles.jobTitle}>{item.vehicle?.make} {item.vehicle?.model}</Text>
      
      <View style={styles.jobDetailRow}>
        <Ionicons name="build-outline" size={14} color={theme.colors.textMuted} />
        <Text style={styles.jobDetailText} numberOfLines={1}>
          {item.service_type}
        </Text>
      </View>

      <View style={styles.jobDetailRow}>
        <Ionicons name="car-outline" size={14} color={theme.colors.textMuted} />
        <Text style={styles.jobDetailText} numberOfLines={1}>
          License Plate: {item.vehicle?.license_plate}
        </Text>
      </View>

      <View style={styles.jobDetailRow}>
        <Ionicons name="location-outline" size={14} color={theme.colors.textMuted} />
        <Text style={styles.jobDetailText} numberOfLines={1}>{item.pickup_location || "Service Center"}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Job Queue (Kanban)</Text>
        <TouchableOpacity onPress={fetchJobs} style={styles.refreshButton}>
          <Ionicons name="refresh" size={24} color={theme.colors.primary} />
        </TouchableOpacity>
      </View>

      {loading && bookings.length === 0 ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      ) : (
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false} 
          contentContainerStyle={styles.kanbanBoard}
        >
          {statuses.map(status => {
            const columnJobs = bookings.filter(b => b.status === status);
            return (
              <View key={status} style={styles.column}>
                <View style={[styles.columnHeader, { borderBottomColor: getStatusColor(status) }]}>
                  <Text style={styles.columnTitle}>{status}</Text>
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{columnJobs.length}</Text>
                  </View>
                </View>
                <FlatList
                  data={columnJobs}
                  keyExtractor={(item) => item.id.toString()}
                  renderItem={renderJob}
                  contentContainerStyle={styles.columnList}
                  showsVerticalScrollIndicator={false}
                  ListEmptyComponent={
                    <View style={styles.emptyColumn}>
                      <Text style={styles.emptyColumnText}>No jobs</Text>
                    </View>
                  }
                />
              </View>
            );
          })}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  header: { 
    flexDirection: "row", 
    justifyContent: "space-between", 
    alignItems: "center", 
    padding: 20, 
    backgroundColor: theme.colors.surface, 
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  backButton: { padding: 5 },
  refreshButton: { padding: 5 },
  headerTitle: { fontSize: 20, fontWeight: "bold", color: theme.colors.text },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  kanbanBoard: {
    padding: 15,
  },
  column: {
    width: Platform.OS === 'web' ? 300 : width * 0.75,
    marginRight: 15,
    backgroundColor: '#f8f9fa',
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingBottom: 10,
    maxHeight: '100%',
  },
  columnHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.borderRadius.md,
    borderTopRightRadius: theme.borderRadius.md,
    borderBottomWidth: 3,
  },
  columnTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  badge: {
    backgroundColor: theme.colors.border,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: theme.colors.textMuted,
  },
  columnList: {
    padding: 10,
  },
  jobCard: { 
    backgroundColor: theme.colors.surface, 
    padding: 15, 
    borderRadius: theme.borderRadius.md, 
    marginBottom: 10, 
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderTopWidth: 4,
    ...theme.shadows.card 
  },
  jobHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  jobId: {
    fontSize: 12,
    fontWeight: 'bold',
    color: theme.colors.textMuted,
  },
  jobTime: {
    fontSize: 12,
    color: theme.colors.textMuted,
  },
  jobTitle: { fontSize: 16, fontWeight: "bold", color: theme.colors.text, marginBottom: 10 },
  jobDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  jobDetailText: {
    fontSize: 12,
    color: theme.colors.text,
    marginLeft: 6,
    flex: 1,
  },
  emptyColumn: {
    padding: 20,
    alignItems: 'center',
  },
  emptyColumnText: {
    color: theme.colors.textMuted,
    fontStyle: 'italic',
  }
});
