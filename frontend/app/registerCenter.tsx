import React, { useState } from "react";
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  Alert, 
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StatusBar,
  ScrollView,
  Dimensions
} from "react-native";
import { router } from "expo-router";
import { SYNC_BASE_URL } from "../services/api";
import Header from "../components/Header";
import Footer from "../components/Footer";

const { width } = Dimensions.get('window');
const isLarge = width > 768;

export default function RegisterCenterScreen() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [shopName, setShopName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [contactNo, setContactNo] = useState("");
  const [street, setStreet] = useState("");
  const [city, setCity] = useState("");
  const [pincode, setPincode] = useState("");
  
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!firstName || !shopName || !email || !contactNo || !password) {
      if (Platform.OS === 'web') {
        window.alert("Please fill in all required fields.");
      } else {
        Alert.alert("Missing Fields", "Please fill in all required fields.");
      }
      return;
    }

    try {
      setLoading(true);
      const fullAddress = [street, city, pincode].filter(Boolean).join(', ');
      let lat = 0;
      let lng = 0;

      // Forward-geocode address via ServiceSync Web Geocode API so distance filtering works accurately
      try {
        const geoRes = await fetch(`${SYNC_BASE_URL}/api/geocode?q=${encodeURIComponent(fullAddress)}`);
        const geo = await geoRes.json();
        if (geo?.ok && typeof geo.latitude === 'number' && typeof geo.longitude === 'number') {
          lat = geo.latitude;
          lng = geo.longitude;
        }
      } catch {
        // Fallback if geocode endpoint is unreachable
      }

      if (!lat && !lng) {
        throw new Error('Could not resolve coordinates from that street, city & pincode.');
      }

      const garage = {
        id: 'gar-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
        name: shopName.trim(),
        address: fullAddress,
        city: city.trim(),
        state: '',
        postal_code: pincode.trim(),
        latitude: lat,
        longitude: lng,
        phone: contactNo.trim(),
        email: email.replace(/\s+/g, '') || undefined,
        operating_hours: 'Mon-Sat: 8:30 AM - 7:00 PM',
        services_offered: ['General Service', 'Brake Service', 'Oil Change'],
        rating_avg: 5.0,
        rating_count: 0,
        total_bays: 6,
        is_active: true,
        created_at: new Date().toISOString(),
      };

      const rpcRes = await fetch(`${SYNC_BASE_URL}/api/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_garage',
          payload: { garage },
        }),
      });

      const rpcJson = await rpcRes.json().catch(() => ({}));
      if (!rpcRes.ok || rpcJson?.ok === false) {
        throw new Error(rpcJson?.error || 'Could not register service center in SQLite.');
      }
      
      // Normally, you would also create a user account for the owner, 
      // but for simplicity matching the UI requirement we just create the center.
      // (Depending on backend design, there might be a specific endpoint for owner registration)
      
      if (Platform.OS === 'web') {
        window.alert("Service Center registered successfully!");
        router.push('/');
      } else {
        Alert.alert("Success", "Service Center registered successfully!", [
          { text: "OK", onPress: () => router.push('/') }
        ]);
      }
    } catch (error: any) {
      if (Platform.OS === 'web') {
        window.alert(error.message || "Could not create service center");
      } else {
        Alert.alert("Registration Failed", error.message || "Could not create service center");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <Header />
      
      <KeyboardAvoidingView 
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          
          <View style={styles.registerCard}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Register Service Center Here!!!</Text>
            </View>

            <View style={styles.cardBody}>
              <View style={[styles.formGrid, isLarge && styles.formGridWeb]}>
                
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
                  <Text style={styles.label}>Shop Name</Text>
                  <TextInput 
                    style={styles.input} 
                    value={shopName}
                    onChangeText={setShopName}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Email Id</Text>
                  <TextInput 
                    style={styles.input} 
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={email}
                    onChangeText={setEmail}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Password</Text>
                  <TextInput 
                    secureTextEntry 
                    style={styles.input} 
                    value={password}
                    onChangeText={setPassword}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Contact No</Text>
                  <TextInput 
                    style={styles.input} 
                    keyboardType="phone-pad" 
                    value={contactNo}
                    onChangeText={setContactNo}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Street</Text>
                  <TextInput 
                    style={styles.input} 
                    value={street}
                    onChangeText={setStreet}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>City</Text>
                  <TextInput 
                    style={styles.input} 
                    value={city}
                    onChangeText={setCity}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Pincode</Text>
                  <TextInput 
                    style={styles.input} 
                    keyboardType="numeric"
                    value={pincode}
                    onChangeText={setPincode}
                  />
                </View>
                
              </View>

              <TouchableOpacity 
                style={styles.button} 
                onPress={handleRegister}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.buttonText}>Register Center</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
          
        </ScrollView>
      </KeyboardAvoidingView>
      
      <Footer />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    padding: 20,
    paddingVertical: 50,
  },
  registerCard: {
    width: '100%',
    maxWidth: 700,
    backgroundColor: '#fff',
    borderRadius: 15,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 15,
    elevation: 8,
  },
  cardHeader: {
    backgroundColor: '#6366f1',
    padding: 20,
    alignItems: 'center',
  },
  cardTitle: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
  },
  cardBody: {
    padding: 30,
    paddingBottom: 40,
  },
  formGrid: {
    flexDirection: 'column',
    gap: 20,
    marginBottom: 35,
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
    fontSize: 13,
    fontWeight: 'bold',
    color: '#6366f1',
    marginBottom: 8,
    marginLeft: 5,
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 10,
    height: 45,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    paddingHorizontal: 15,
    fontSize: 15,
    color: '#333',
  },
  button: {
    backgroundColor: '#6366f1',
    height: 50,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    alignSelf: 'center',
    width: 200,
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: "bold",
  },
});
