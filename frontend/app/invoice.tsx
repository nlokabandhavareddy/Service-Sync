import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  TextInput,
  SafeAreaView,
  StatusBar,
  Platform
} from "react-native";
import * as Linking from "expo-linking";
import { API_BASE_URL, apiCall } from "../services/api";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../theme";

export default function InvoiceScreen() {
  const [bookingId, setBookingId] = useState("");

  useEffect(() => {
    const fetchLatestBooking = async () => {
      try {
        const bookings = await apiCall("/bookings/", "GET");
        if (bookings && bookings.length > 0) {
          setBookingId(bookings[0].id.toString());
        }
      } catch (err) {
        // silently ignore
      }
    };
    fetchLatestBooking();
  }, []);

  const downloadInvoice = () => {
    if (!bookingId) {
      if (Platform.OS === 'web') {
        window.alert("Please enter a Booking ID");
      } else {
        Alert.alert("Error", "Please enter a Booking ID");
      }
      return;
    }
    
    // The backend endpoint returns a PDF file
    const url = `${API_BASE_URL}/reports/invoice/${bookingId}`;
    Linking.openURL(url).catch(err => {
      console.error("Failed to open URL", err);
      if (Platform.OS === 'web') {
        window.alert("Could not download the invoice.");
      } else {
        Alert.alert("Error", "Could not download the invoice.");
      }
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Service Invoice</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        
        <View style={styles.iconContainer}>
          <Ionicons name="document-text" size={80} color={theme.colors.primary} />
        </View>

        <View style={styles.card}>
          <Text style={styles.heading}>Download Your Invoice</Text>
          
          <Text style={styles.description}>Enter your Booking ID below to securely download a detailed PDF invoice for your service.</Text>

          <View style={styles.inputContainer}>
            <Ionicons name="pricetag-outline" size={20} color={theme.colors.primary} style={styles.inputIcon} />
            <TextInput 
              style={styles.input}
              placeholder="Booking ID (e.g. 123)"
              placeholderTextColor={theme.colors.textMuted}
              value={bookingId}
              onChangeText={setBookingId}
              keyboardType="numeric"
            />
          </View>

          <TouchableOpacity
            style={styles.button}
            onPress={downloadInvoice}
          >
            <View style={styles.buttonContent}>
              <Ionicons name="download-outline" size={20} color={theme.colors.background} style={{ marginRight: 8 }} />
              <Text style={styles.buttonText}>Download PDF</Text>
            </View>
          </TouchableOpacity>
        </View>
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
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 30,
    marginBottom: 40,
  },
  card: {
    backgroundColor: theme.colors.surface,
    padding: 25,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card,
  },
  heading: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 10,
    color: theme.colors.text,
    textAlign: 'center',
  },
  description: {
    color: theme.colors.textMuted,
    marginBottom: 25,
    textAlign: 'center',
    fontSize: 15,
    lineHeight: 22,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.md,
    marginBottom: 25,
    paddingHorizontal: 15,
    height: 60,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: theme.colors.text,
  },
  button: {
    backgroundColor: theme.colors.primary,
    padding: 18,
    borderRadius: theme.borderRadius.md,
    alignItems: "center",
    ...theme.shadows.primary,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  buttonText: {
    color: theme.colors.background,
    fontWeight: "bold",
    fontSize: 18,
    letterSpacing: 0.5,
  },
});