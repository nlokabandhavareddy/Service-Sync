import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity, SafeAreaView, ActivityIndicator, Platform, StatusBar } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { theme } from "../theme";
import { apiCall } from "../services/api";

export default function ServiceHistoryScreen() {
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const data = await apiCall("/bookings/", "GET");
      const pastBookings = data.filter((b: any) => b.status === "Completed" || b.status === "Ready");
      setHistory(pastBookings);
    } catch (error) {
      console.error("Failed to fetch history", error);
    } finally {
      setLoading(false);
    }
  };

  const renderItem = ({ item }: { item: any }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.date}>{new Date(item.date).toLocaleDateString()}</Text>
        <Text style={styles.cost}>${item.amount || '0.00'}</Text>
      </View>
      <Text style={styles.serviceType}>{item.service_type}</Text>
      <TouchableOpacity style={styles.detailsBtn} onPress={() => router.push('/invoice')}>
        <Text style={styles.detailsText}>View Invoice</Text>
        <Ionicons name="chevron-forward" size={16} color={theme.colors.primary} />
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Service History</Text>
        <View style={{ width: 24 }} />
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={theme.colors.primary} style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={history}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="document-text-outline" size={60} color={theme.colors.textMuted} />
              <Text style={styles.emptyText}>No past services found.</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: theme.colors.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: 20, paddingTop: Platform.OS === 'android' ? 20 : 10,
    backgroundColor: theme.colors.surface, borderBottomWidth: 1, borderBottomColor: theme.colors.border
  },
  backButton: { padding: 5 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: theme.colors.text },
  list: { padding: 20 },
  card: {
    backgroundColor: theme.colors.surface, padding: 20, borderRadius: theme.borderRadius.md,
    marginBottom: 15, borderWidth: 1, borderColor: theme.colors.border, ...theme.shadows.card
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  date: { color: theme.colors.textMuted, fontSize: 14 },
  cost: { color: theme.colors.primary, fontWeight: 'bold', fontSize: 16 },
  serviceType: { fontSize: 18, fontWeight: 'bold', color: theme.colors.text, marginBottom: 15 },
  detailsBtn: { flexDirection: 'row', alignItems: 'center' },
  detailsText: { color: theme.colors.primary, fontWeight: '600', marginRight: 5 },
  emptyContainer: { alignItems: 'center', marginTop: 100 },
  emptyText: { color: theme.colors.textMuted, marginTop: 10, fontSize: 16 }
});
