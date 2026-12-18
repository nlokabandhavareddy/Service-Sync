import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  SafeAreaView,
  StatusBar,
  Platform,
  Image
} from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../theme";
import { apiCall } from "../services/api";

export default function VehicleDetails() {
  const [vehicle, setVehicle] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMyVehicle();
  }, []);

  const fetchMyVehicle = async () => {
    try {
      setLoading(true);
      const data = await apiCall("/vehicles/", "GET");
      if (data && data.length > 0) {
        setVehicle(data[0]); // For now, just show the first vehicle
      }
    } catch (error) {
      console.warn("Failed to fetch vehicle", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = () => {
    Alert.alert("Delete Vehicle", "Are you sure you want to delete this vehicle?", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: async () => {
        try {
          await apiCall(`/vehicles/${vehicle.id}`, "DELETE");
          if (Platform.OS === 'web') window.alert("Vehicle deleted");
          router.replace("/(tabs)/profile");
        } catch (e: any) {
          Alert.alert("Error", e.message || "Failed to delete vehicle");
        }
      }}
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Vehicle Details</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        
        {loading ? (
          <ActivityIndicator size="large" color={theme.colors.primary} style={{ marginTop: 50 }} />
        ) : !vehicle ? (
          <View style={styles.emptyCard}>
            <Ionicons name="car-sport-outline" size={60} color={theme.colors.textMuted} />
            <Text style={styles.emptyText}>No vehicles found</Text>
            <TouchableOpacity style={styles.addVehicleBtn} onPress={() => router.push("/vehicle")}>
              <Text style={styles.addVehicleText}>+ Add Vehicle</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.imageBox}>
              <Ionicons name="car-sport" size={90} color={theme.colors.primary} />
              <Text style={styles.vehicleName}>{vehicle.make} {vehicle.model}</Text>
            </View>

            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Ionicons name="information-circle-outline" size={22} color={theme.colors.primary} />
                <Text style={styles.heading}>Information</Text>
              </View>
              
              <View style={styles.row}>
                <Text style={styles.label}>Registration Number</Text>
                <Text style={styles.value}>{vehicle.license_plate}</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.row}>
                <Text style={styles.label}>Brand</Text>
                <Text style={styles.value}>{vehicle.make}</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.row}>
                <Text style={styles.label}>Model</Text>
                <Text style={styles.value}>{vehicle.model}</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.row}>
                <Text style={styles.label}>Year</Text>
                <Text style={styles.value}>{vehicle.year}</Text>
              </View>
            </View>

            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Ionicons name="shield-checkmark-outline" size={22} color={theme.colors.primary} />
                <Text style={styles.heading}>Insurance (Placeholder)</Text>
              </View>
              
              <View style={styles.row}>
                <Text style={styles.label}>Company</Text>
                <Text style={styles.value}>ABC Insurance</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.row}>
                <Text style={styles.label}>Expiry Date</Text>
                <Text style={styles.value}>15 Dec 2027</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.row}>
                <Text style={styles.label}>Policy Number</Text>
                <Text style={styles.value}>INS123456789</Text>
              </View>
            </View>

            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Ionicons name="build-outline" size={22} color={theme.colors.primary} />
                <Text style={styles.heading}>Service Status</Text>
              </View>
              
              <View style={styles.row}>
                <Text style={styles.label}>Status</Text>
                <Text style={styles.statusText}>🟢 Active</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.row}>
                <Text style={styles.label}>Next Service</Text>
                <Text style={styles.value}>20 September 2026</Text>
              </View>
            </View>

            <View style={styles.actionButtons}>
              <TouchableOpacity style={styles.editBtn} onPress={() => router.push({ pathname: '/vehicle', params: { id: vehicle.id, edit: 'true', make: vehicle.make, model: vehicle.model, year: vehicle.year, license_plate: vehicle.license_plate } } as any)}>
                <Ionicons name="pencil" size={20} color="#fff" />
                <Text style={styles.editBtnText}>Edit Vehicle</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
                <Ionicons name="trash" size={20} color="#fff" />
                <Text style={styles.deleteBtnText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </>
        )}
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
  imageBox: {
    alignItems: "center",
    marginTop: 20,
    marginBottom: 30,
    padding: 30,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card,
  },
  vehicleName: {
    fontSize: 24,
    fontWeight: "bold",
    color: theme.colors.text,
    marginTop: 10,
  },
  card: {
    backgroundColor: theme.colors.surface,
    padding: 20,
    borderRadius: theme.borderRadius.md,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  heading: {
    fontSize: 20,
    fontWeight: "bold",
    color: theme.colors.text,
    marginLeft: 10,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 5,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginVertical: 10,
  },
  label: {
    fontSize: 16,
    color: theme.colors.textMuted,
  },
  value: {
    fontSize: 16,
    color: theme.colors.text,
    fontWeight: "600",
  },
  statusText: {
    fontSize: 16,
    color: theme.colors.success,
    fontWeight: "bold",
  },
  emptyCard: {
    backgroundColor: theme.colors.surface,
    padding: 40,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginTop: 50,
  },
  emptyText: {
    color: theme.colors.textMuted,
    fontSize: 18,
    marginTop: 15,
    marginBottom: 25,
  },
  addVehicleBtn: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 25,
    paddingVertical: 12,
    borderRadius: theme.borderRadius.round,
  },
  addVehicleText: {
    color: theme.colors.background,
    fontWeight: 'bold',
    fontSize: 16,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  editBtn: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: theme.colors.primary,
    padding: 15,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  editBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
    marginLeft: 8,
  },
  deleteBtn: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: theme.colors.error,
    padding: 15,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  deleteBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
    marginLeft: 8,
  }
});