import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, Platform, StatusBar, ActivityIndicator, Alert, ScrollView, Linking } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { theme } from "../../theme";
import { apiCall } from "../../services/api";

export default function JobDetailsScreen() {
  const { id } = useLocalSearchParams();
  const [job, setJob] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const STATUS_FLOW = ["Pending", "Received", "Inspection", "In Repair", "Quality Check", "Ready"];

  useEffect(() => {
    if (id) {
      fetchJobDetails();
    }
  }, [id]);

  const fetchJobDetails = async () => {
    try {
      setLoading(true);
      const data = await apiCall(`/bookings/mechanic`, "GET");
      const currentJob = data.find((j: any) => j.id.toString() === id?.toString());
      if (currentJob) {
        setJob(currentJob);
      }
    } catch (e) {
      console.log(e);
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptBooking = async () => {
    try {
      setActionLoading(true);
      await apiCall(`/bookings/${id}/accept`, "PUT");
      await fetchJobDetails();
      
      // Also add initial tracking
      await apiCall("/tracking/", "POST", {
        booking_id: parseInt(id as string),
        status: "Received",
        description: "Vehicle received by mechanic"
      });
      
      if (Platform.OS === 'web') window.alert("Booking Accepted!");
      else Alert.alert("Success", "Booking Accepted!");
    } catch (e: any) {
      if (Platform.OS === 'web') window.alert(e.message || "Failed to accept");
      else Alert.alert("Error", e.message || "Failed to accept");
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectBooking = async () => {
    Alert.alert("Reject Booking", "Are you sure you want to reject this booking? It will be removed from your pending list.", [
      { text: "Cancel", style: "cancel" },
      { text: "Reject", style: "destructive", onPress: async () => {
        try {
          setActionLoading(true);
          await apiCall(`/bookings/${id}`, "DELETE");
          if (Platform.OS === 'web') window.alert("Booking Rejected");
          router.back();
        } catch (e: any) {
          if (Platform.OS === 'web') window.alert(e.message || "Failed to reject");
          else Alert.alert("Error", e.message || "Failed to reject");
        } finally {
          setActionLoading(false);
        }
      }}
    ]);
  };

  const handleUpdateStatus = async (newStatus: string) => {
    try {
      setActionLoading(true);
      await apiCall("/tracking/", "POST", {
        booking_id: parseInt(id as string),
        status: newStatus,
        description: `Status updated to ${newStatus}`
      });
      await fetchJobDetails();
    } catch (e: any) {
      if (Platform.OS === 'web') window.alert(e.message || "Failed to update status");
      else Alert.alert("Error", e.message || "Failed to update status");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCompleteService = async () => {
    let laborCostStr: string | null = null;
    if (Platform.OS === 'web') {
      laborCostStr = window.prompt("Enter Total Labor Cost ($):", "50");
    } else {
      // In a real app we'd use a modal, but for simple React Native alerting without inputs we can use a fixed value or custom modal
      // To keep it simple, we'll assume a standard 50 if we can't prompt easily on native without extra libraries
      laborCostStr = "50";
      Alert.alert("Labor Cost", "Using default $50 labor cost for this demo.");
    }

    if (laborCostStr === null) return;
    
    const laborCost = parseFloat(laborCostStr) || 0;
    
    try {
      setActionLoading(true);
      // Generate Invoice
      await apiCall("/invoices/", "POST", {
        booking_id: parseInt(id as string),
        total_labor: laborCost,
        total_parts: 0, // In reality, we'd sum the parts from the backend, but we'll let the backend or frontend handle it. Let's assume 0 for now if not fetching parts sum.
        tax: laborCost * 0.1
      });
      
      if (Platform.OS === 'web') window.alert("Service Completed & Invoice Generated!");
      else Alert.alert("Success", "Service Completed & Invoice Generated!");
    } catch (e: any) {
      if (Platform.OS === 'web') window.alert(e.message || "Failed to complete service");
      else Alert.alert("Error", e.message || "Failed to complete service");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading || !job) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ActivityIndicator size="large" color={theme.colors.primary} style={{ marginTop: 50 }} />
      </SafeAreaView>
    );
  }

  const isPending = job.status === "Pending" && !job.mechanic_id;
  const currentStatusIndex = STATUS_FLOW.indexOf(job.status);
  const nextStatus = currentStatusIndex !== -1 && currentStatusIndex < STATUS_FLOW.length - 1 ? STATUS_FLOW[currentStatusIndex + 1] : null;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Job #{job.id}</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.infoCard}>
          <Text style={styles.label}>Vehicle</Text>
          <Text style={styles.value}>{job.vehicle?.make} {job.vehicle?.model}</Text>
          <Text style={styles.label}>Service Type</Text>
          <Text style={styles.value}>{job.service_type}</Text>
          <Text style={styles.label}>Current Status</Text>
          <Text style={[styles.value, { color: theme.colors.primary }]}>{job.status}</Text>
        </View>

        {isPending ? (
          <>
            <TouchableOpacity style={[styles.actionBtn, { backgroundColor: theme.colors.primary }]} onPress={handleAcceptBooking} disabled={actionLoading}>
              {actionLoading ? <ActivityIndicator color="#fff" /> : (
                <>
                  <Ionicons name="checkmark-circle-outline" size={24} color="#fff" />
                  <Text style={[styles.actionText, { color: '#fff' }]}>Accept Booking</Text>
                </>
              )}
            </TouchableOpacity>
            
            <TouchableOpacity style={[styles.actionBtn, { backgroundColor: theme.colors.error, borderColor: theme.colors.error }]} onPress={handleRejectBooking} disabled={actionLoading}>
              {actionLoading ? <ActivityIndicator color="#fff" /> : (
                <>
                  <Ionicons name="close-circle-outline" size={24} color="#fff" />
                  <Text style={[styles.actionText, { color: '#fff' }]}>Reject Booking</Text>
                </>
              )}
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={styles.sectionTitle}>Status Progression</Text>
            {nextStatus ? (
              <TouchableOpacity style={styles.statusBtn} onPress={() => handleUpdateStatus(nextStatus)} disabled={actionLoading}>
                {actionLoading ? <ActivityIndicator color={theme.colors.primary} /> : (
                  <>
                    <Ionicons name="arrow-forward-circle-outline" size={24} color={theme.colors.primary} />
                    <Text style={styles.statusBtnText}>Move to {nextStatus}</Text>
                  </>
                )}
              </TouchableOpacity>
            ) : job.status === "Ready" ? (
              <TouchableOpacity style={[styles.actionBtn, { backgroundColor: theme.colors.success, borderColor: theme.colors.success }]} onPress={handleCompleteService} disabled={actionLoading}>
                 {actionLoading ? <ActivityIndicator color="#fff" /> : (
                  <>
                    <Ionicons name="checkmark-done-circle-outline" size={24} color="#fff" />
                    <Text style={[styles.actionText, { color: '#fff' }]}>Complete Service & Invoice</Text>
                  </>
                )}
              </TouchableOpacity>
            ) : null}

            <Text style={[styles.sectionTitle, { marginTop: 20 }]}>Actions</Text>
            <TouchableOpacity style={styles.actionBtn} onPress={() => router.push({ pathname: '/(mechanic)/uploadEvidence', params: { id: job.id } })}>
              <Ionicons name="camera-outline" size={24} color={theme.colors.primary} />
              <Text style={styles.actionText}>Upload Photo/Video Evidence</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionBtn} onPress={() => router.push({ pathname: '/(mechanic)/addParts', params: { id: job.id } })}>
              <Ionicons name="construct-outline" size={24} color={theme.colors.primary} />
              <Text style={styles.actionText}>Add Parts & Cost</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionBtn} onPress={() => router.push({ pathname: '/chat', params: { bookingId: job.id } } as any)}>
              <Ionicons name="chatbubble-ellipses-outline" size={24} color={theme.colors.primary} />
              <Text style={styles.actionText}>Chat with Customer</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionBtn} onPress={() => Linking.openURL('tel:+1234567890').catch(err => Alert.alert("Error", "Calling is not supported on your device/simulator."))}>
              <Ionicons name="call-outline" size={24} color={theme.colors.primary} />
              <Text style={styles.actionText}>Call Customer</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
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
  container: { padding: 20 },
  infoCard: {
    backgroundColor: theme.colors.surface, padding: 20, borderRadius: theme.borderRadius.md,
    marginBottom: 20, borderWidth: 1, borderColor: theme.colors.border
  },
  label: { fontSize: 13, color: theme.colors.textMuted, marginTop: 10 },
  value: { fontSize: 18, fontWeight: 'bold', color: theme.colors.text, marginTop: 4 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: theme.colors.text, marginBottom: 15 },
  actionBtn: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: theme.colors.surface,
    padding: 15, borderRadius: theme.borderRadius.md, marginBottom: 15,
    borderWidth: 1, borderColor: theme.colors.border
  },
  actionText: { fontSize: 16, fontWeight: '600', color: theme.colors.text, marginLeft: 15 },
  statusBtn: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: `${theme.colors.primary}15`,
    padding: 15, borderRadius: theme.borderRadius.md, marginBottom: 15,
    borderWidth: 1, borderColor: `${theme.colors.primary}30`,
    justifyContent: 'center'
  },
  statusBtnText: { fontSize: 16, fontWeight: '600', color: theme.colors.primary, marginLeft: 10 }
});
