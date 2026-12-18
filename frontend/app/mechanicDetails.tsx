import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  StatusBar,
  Platform,
  Image,
  Alert,
  ActivityIndicator,
  TextInput,
  Dimensions
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../theme";
import { apiCall } from "../services/api";
import { MOCK_PROVIDERS } from "./booking";
import Header from "../components/Header";
import Footer from "../components/Footer";

const { width } = Dimensions.get('window');
const isLarge = width > 768;

export default function MechanicDetailsScreen() {
  const params = useLocalSearchParams();
  const vehicleId = params.vehicleId as string;
  const providerId = params.providerId as string;
  const vehicleMake = params.vehicleMake as string || "Toyota";
  
  const [provider, setProvider] = useState<any>(null);
  const [loadingProvider, setLoadingProvider] = useState(true);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [aiCost, setAiCost] = useState<number | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Form states
  const [phone, setPhone] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [address, setAddress] = useState("");
  const [bookingDate, setBookingDate] = useState("");

  useEffect(() => {
    // Try to find in mock first (in case it's a fallback)
    const mockProvider = MOCK_PROVIDERS.find(p => p.id.toString() === providerId);
    
    // Fetch from API
    apiCall(`/service-centers/${providerId}`, "GET")
      .then(res => {
        setProvider(res);
      })
      .catch(err => {
        console.warn("API Error, falling back to mock:", err);
        setProvider(mockProvider);
      })
      .finally(() => setLoadingProvider(false));
  }, [providerId]);

  useEffect(() => {
    if (provider) {
      setAiLoading(true);
      apiCall("/ai/predict-cost", "POST", {
        vehicle_type: "Car",
        vehicle_brand: vehicleMake,
        service_type: provider.type
      })
      .then(res => setAiCost(res.estimated_cost_inr))
      .catch(err => console.log("AI Prediction Error", err))
      .finally(() => setAiLoading(false));
    }
  }, [provider]);

  if (loadingProvider) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color={theme.colors.primary} style={{marginTop: 50}} />
      </SafeAreaView>
    );
  }

  if (!provider) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <Text style={{color: '#fff', textAlign: 'center', marginTop: 50}}>Provider not found</Text>
      </SafeAreaView>
    );
  }

  const handleBook = () => {
    const finalPrice = aiCost ? `₹${aiCost}` : provider.price;
    Alert.alert(
      "Confirm Booking",
      `Book ${provider.type} service at ${provider.name} for roughly ${finalPrice}?`,
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Confirm", 
          onPress: async () => {
            try {
              setBookingLoading(true);
              const response = await apiCall("/bookings/", "POST", {
                vehicle_id: parseInt(vehicleId),
                service_type: `${provider.type} at ${provider.name}`,
                date: bookingDate || new Date().toISOString(),
                notes: `Booked by ${firstName} ${lastName}. Addr: ${address}. Phone: ${phone}`
              });
              Alert.alert("Success", "Service Booked Successfully!", [{ 
                text: "OK", 
                onPress: () => router.push({ pathname: '/dashboard' }) 
              }]);
            } catch (error: any) {
              Alert.alert("Error", error.message || "Failed to book service");
            } finally {
              setBookingLoading(false);
            }
          } 
        }
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <Header />

      <ScrollView style={styles.container} showsVerticalScrollIndicator={false} contentContainerStyle={{alignItems: 'center'}}>
        
        <View style={[styles.contentWrapper, isLarge && styles.contentWrapperWeb]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
          
          <Text style={styles.pageTitle}>Booking Appointment For {provider.type} Servicing</Text>
          
          <View style={styles.storeHeader}>
            <Text style={styles.storeName}>{provider.name}</Text>
            <View style={styles.storeStats}>
              <View style={styles.statBadge}>
                <Ionicons name="star" size={16} color="#FFD700" />
                <Text style={styles.statText}>{provider.rating}</Text>
              </View>
              <View style={styles.statBadge}>
                <Ionicons name="location" size={16} color={theme.colors.primary} />
                <Text style={styles.statText}>{provider.distance}</Text>
              </View>
            </View>
          </View>

          <View style={styles.formContainer}>
            <View style={[styles.formGrid, isLarge && styles.formGridWeb]}>
              
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Phone No</Text>
                <TextInput 
                  style={styles.input} 
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>First Name</Text>
                <TextInput 
                  style={styles.input} 
                  value={firstName}
                  onChangeText={setFirstName}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Last Name</Text>
                <TextInput 
                  style={styles.input} 
                  value={lastName}
                  onChangeText={setLastName}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Address</Text>
                <TextInput 
                  style={styles.input} 
                  value={address}
                  onChangeText={setAddress}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Booking Date (YYYY-MM-DD)</Text>
                <TextInput 
                  style={styles.input} 
                  value={bookingDate}
                  onChangeText={setBookingDate}
                  placeholder="e.g. 2024-10-25"
                />
              </View>
              
            </View>

            <TouchableOpacity style={styles.bookBtn} onPress={handleBook} disabled={bookingLoading}>
              {bookingLoading ? <ActivityIndicator color="#fff" /> : (
                <>
                  <Text style={styles.bookBtnText}>Checkout</Text>
                  <Ionicons name="arrow-forward" size={20} color="#fff" style={{marginHorizontal: 10}} />
                  <Text style={styles.bookBtnText}>{aiCost ? `₹${aiCost}` : provider.price}</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

        </View>
        <View style={{ height: 100 }} />
      </ScrollView>

      <Footer />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: theme.colors.background },
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  contentWrapper: {
    width: '100%',
    padding: 20,
    marginTop: 20,
  },
  contentWrapperWeb: {
    maxWidth: 800,
    alignSelf: 'center',
  },
  backButton: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    marginBottom: 20 
  },
  backText: {
    fontSize: 16,
    marginLeft: 5,
    color: theme.colors.text,
  },
  pageTitle: { 
    fontSize: 24, 
    fontWeight: 'bold', 
    color: theme.colors.text,
    marginBottom: 20,
  },
  storeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 30,
  },
  storeName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  storeStats: {
    flexDirection: 'row',
  },
  statBadge: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff',
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, marginLeft: 10,
    borderWidth: 1, borderColor: '#ddd'
  },
  statText: { marginLeft: 5, color: '#333', fontWeight: '600' },
  
  formContainer: {
    backgroundColor: '#fff',
    padding: 30,
    borderRadius: theme.borderRadius.lg,
    ...theme.shadows.card,
  },
  formGrid: {
    flexDirection: 'column',
    gap: 20,
    marginBottom: 30,
  },
  formGridWeb: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  inputGroup: {
    width: isLarge ? '48%' : '100%',
  },
  label: {
    fontSize: 14,
    fontWeight: 'bold',
    color: theme.colors.primary,
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: theme.borderRadius.md,
    height: 50,
    borderWidth: 1,
    borderColor: '#ddd',
    paddingHorizontal: 15,
    fontSize: 16,
    color: '#333',
  },
  bookBtn: {
    backgroundColor: theme.colors.primary, 
    flexDirection: 'row', 
    justifyContent: 'center', 
    alignItems: 'center',
    padding: 18, 
    borderRadius: theme.borderRadius.md, 
    ...theme.shadows.primary,
    marginTop: 10,
    width: 250,
    alignSelf: 'center'
  },
  bookBtnText: { color: '#fff', fontSize: 18, fontWeight: 'bold' }
});
