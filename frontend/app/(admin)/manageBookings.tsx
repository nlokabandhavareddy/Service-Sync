import React, { useEffect, useState } from "react";
import { 
  View, 
  Text, 
  FlatList, 
  StyleSheet, 
  ActivityIndicator, 
  Alert, 
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Platform,
  useWindowDimensions
} from "react-native";
import { apiCall } from "../../services/api";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../../theme";

export default function ManageBookings() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { width } = useWindowDimensions();
  const isLargeScreen = width > 768;

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      const data = await apiCall("/bookings/admin", "GET");
      setBookings(data);
    } catch (error: any) {
      if (Platform.OS === 'web') {
        window.alert(error.message || "Failed to fetch bookings");
      } else {
        Alert.alert("Error", error.message || "Failed to fetch bookings");
      }
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (id: number, newStatus: string) => {
    try {
      await apiCall(`/tracking/`, "POST", {
        booking_id: id,
        status: newStatus,
        description: `Admin updated status to ${newStatus}`
      });
      if (Platform.OS === 'web') {
        window.alert("Booking status updated");
      } else {
        Alert.alert("Success", "Booking status updated");
      }
      fetchBookings();
    } catch (error: any) {
      if (Platform.OS === 'web') {
        window.alert(error.message || "Failed to update status");
      } else {
        Alert.alert("Error", error.message || "Failed to update status");
      }
    }
  };

  const exportCSV = () => {
    if (bookings.length === 0) {
      if (Platform.OS === 'web') window.alert("No bookings to export");
      else Alert.alert("Export Failed", "No bookings to export");
      return;
    }
    
    const headers = ["ID", "Customer", "Vehicle", "Service", "Date", "Status"];
    const rows = bookings.map(b => [
      b.id,
      b.customer || "Customer",
      b.vehicle ? `${b.vehicle.make} ${b.vehicle.model}` : "Vehicle Info",
      b.service_type || "Service",
      b.date || "Date TBA",
      b.status || "Pending"
    ]);
    
    const csvContent = [
      headers.join(","),
      ...rows.map(r => r.join(","))
    ].join("\n");
    
    if (Platform.OS === 'web') {
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `bookings_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      Alert.alert("Export", "CSV export is only supported on Web in this demo.");
    }
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'completed': return '#4ECDC4';
      case 'in progress': return theme.colors.primary;
      case 'cancelled': return '#FF6B6B';
      default: return theme.colors.accent; // Pending
    }
  };

  const renderCard = ({ item }: { item: any }) => {
    const statusColor = getStatusColor(item.status);
    
    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View>
            <Text style={styles.customer}>{item.customer || "Customer"}</Text>
            <Text style={styles.vehicleText}>{item.vehicle ? `${item.vehicle.make} ${item.vehicle.model}` : "Vehicle Info"}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: `${statusColor}20`, borderColor: statusColor }]}>
            <Text style={[styles.statusText, { color: statusColor }]}>{item.status || "Pending"}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.detailsRow}>
          <View style={styles.detailItem}>
            <Ionicons name="construct-outline" size={16} color={theme.colors.textMuted} />
            <Text style={styles.detailText}>{item.service_type || "Service"}</Text>
          </View>
          <View style={styles.detailItem}>
            <Ionicons name="calendar-outline" size={16} color={theme.colors.textMuted} />
            <Text style={styles.detailText}>{item.date || "Date TBA"}</Text>
          </View>
        </View>

        {(item.status === "Pending" || !item.status) && (
          <View style={styles.actionContainer}>
            <TouchableOpacity 
              style={styles.acceptButton} 
              onPress={() => updateStatus(item.id, "In Progress")}
            >
              <Ionicons name="checkmark-circle-outline" size={18} color={theme.colors.background} style={{ marginRight: 6 }} />
              <Text style={styles.acceptButtonText}>Accept</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.cancelButton} 
              onPress={() => updateStatus(item.id, "Cancelled")}
            >
              <Ionicons name="close-circle-outline" size={18} color="#FF6B6B" style={{ marginRight: 6 }} />
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  const renderTableRow = ({ item }: { item: any }) => {
    const statusColor = getStatusColor(item.status);
    
    return (
      <View style={styles.tableRow}>
        <Text style={[styles.tableCell, { flex: 0.5 }]}>#{item.id || '-'}</Text>
        <Text style={[styles.tableCell, { flex: 1.5, fontWeight: 'bold' }]}>{item.customer || "Customer"}</Text>
        <Text style={[styles.tableCell, { flex: 1.5 }]}>{item.vehicle ? `${item.vehicle.make} ${item.vehicle.model}` : "Vehicle Info"}</Text>
        <Text style={[styles.tableCell, { flex: 1.5 }]}>{item.service_type || "Service"}</Text>
        <Text style={[styles.tableCell, { flex: 1 }]}>{item.date || "Date TBA"}</Text>
        <View style={{ flex: 1 }}>
          <View style={[styles.statusBadge, { backgroundColor: `${statusColor}20`, borderColor: statusColor, alignSelf: 'flex-start' }]}>
            <Text style={[styles.statusText, { color: statusColor }]}>{item.status || "Pending"}</Text>
          </View>
        </View>
        <View style={{ flex: 1, flexDirection: 'row', gap: 8 }}>
          {(item.status === "Pending" || !item.status) && (
            <>
              <TouchableOpacity onPress={() => updateStatus(item.id, "In Progress")}>
                <Ionicons name="checkmark-circle" size={24} color={theme.colors.success} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => updateStatus(item.id, "Cancelled")}>
                <Ionicons name="close-circle" size={24} color={theme.colors.error} />
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle={isLargeScreen ? "dark-content" : "light-content"} />
      
      {!isLargeScreen && (
        <View style={styles.headerMobile}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitleMobile}>Manage Bookings</Text>
          <View style={{ width: 24 }} />
        </View>
      )}

      <View style={styles.container}>
        {isLargeScreen && (
          <View style={styles.headerWeb}>
            <Text style={styles.headerTitleWeb}>All Bookings</Text>
            <TouchableOpacity style={styles.exportButton} onPress={exportCSV}>
              <Ionicons name="download-outline" size={18} color="#fff" />
              <Text style={styles.exportButtonText}>Export CSV</Text>
            </TouchableOpacity>
          </View>
        )}

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={styles.loadingText}>Loading bookings...</Text>
          </View>
        ) : bookings.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="calendar-outline" size={64} color={theme.colors.textMuted} />
            <Text style={styles.emptyText}>No bookings found</Text>
          </View>
        ) : isLargeScreen ? (
          <View style={styles.tableContainer}>
            <View style={styles.tableHeader}>
              <Text style={[styles.tableHeaderText, { flex: 0.5 }]}>ID</Text>
              <Text style={[styles.tableHeaderText, { flex: 1.5 }]}>Customer</Text>
              <Text style={[styles.tableHeaderText, { flex: 1.5 }]}>Vehicle</Text>
              <Text style={[styles.tableHeaderText, { flex: 1.5 }]}>Service</Text>
              <Text style={[styles.tableHeaderText, { flex: 1 }]}>Date</Text>
              <Text style={[styles.tableHeaderText, { flex: 1 }]}>Status</Text>
              <Text style={[styles.tableHeaderText, { flex: 1 }]}>Actions</Text>
            </View>
            <FlatList
              data={bookings}
              keyExtractor={(item) => item.id?.toString() || Math.random().toString()}
              renderItem={renderTableRow}
              contentContainerStyle={{ paddingBottom: 20 }}
              showsVerticalScrollIndicator={false}
            />
          </View>
        ) : (
          <FlatList
            data={bookings}
            keyExtractor={(item) => item.id?.toString() || Math.random().toString()}
            renderItem={renderCard}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  headerMobile: {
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
  headerTitleMobile: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  headerWeb: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 24,
    backgroundColor: theme.colors.background,
  },
  headerTitleWeb: {
    fontSize: 28,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  exportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: theme.borderRadius.md,
  },
  exportButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    marginLeft: 8,
  },
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: theme.colors.textMuted,
    fontSize: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    marginTop: 12,
    color: theme.colors.textMuted,
    fontSize: 18,
  },
  listContent: {
    padding: 20,
  },
  tableContainer: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    marginHorizontal: 32,
    marginBottom: 32,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card,
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    paddingVertical: 16,
    paddingHorizontal: 24,
    backgroundColor: `${theme.colors.primary}10`,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  tableHeaderText: {
    fontWeight: 'bold',
    color: theme.colors.textMuted,
    fontSize: 14,
    textTransform: 'uppercase',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  tableCell: {
    fontSize: 14,
    color: theme.colors.text,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  customer: {
    fontWeight: "bold", 
    fontSize: 18, 
    color: theme.colors.text,
    marginBottom: 4,
  },
  vehicleText: {
    fontSize: 14,
    color: theme.colors.textMuted,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 12,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginVertical: 15,
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailText: {
    color: theme.colors.text,
    fontSize: 14,
    marginLeft: 6,
  },
  actionContainer: {
    flexDirection: "row", 
    justifyContent: "space-between", 
    marginTop: 20,
  },
  acceptButton: {
    flexDirection: 'row',
    backgroundColor: theme.colors.primary, 
    paddingVertical: 12, 
    borderRadius: theme.borderRadius.md, 
    flex: 1, 
    marginRight: 8, 
    alignItems: "center",
    justifyContent: 'center',
  },
  acceptButtonText: {
    color: theme.colors.background, 
    fontWeight: "bold",
    fontSize: 15,
  },
  cancelButton: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 107, 107, 0.1)', 
    borderWidth: 1,
    borderColor: '#FF6B6B',
    paddingVertical: 12, 
    borderRadius: theme.borderRadius.md, 
    flex: 1, 
    marginLeft: 8, 
    alignItems: "center",
    justifyContent: 'center',
  },
  cancelButtonText: {
    color: "#FF6B6B", 
    fontWeight: "bold",
    fontSize: 15,
  }
});