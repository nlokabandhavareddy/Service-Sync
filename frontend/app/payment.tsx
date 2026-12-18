import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  TextInput,
  ActivityIndicator,
  ScrollView,
  SafeAreaView,
  StatusBar,
  Platform
} from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../theme";
import { apiCall } from "../services/api";

export default function PaymentScreen() {
  const [bookingId, setBookingId] = useState("");
  const [amount, setAmount] = useState("2500");
  const [paymentMethod, setPaymentMethod] = useState("Card");
  const [loading, setLoading] = useState(false);

  const paymentMethods = ["Card", "UPI", "Cash"];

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

  const makePayment = async () => {
    if (!bookingId || !amount) {
      if (Platform.OS === 'web') {
         window.alert("Please enter Booking ID and Amount");
      } else {
         Alert.alert("Error", "Please enter Booking ID and Amount");
      }
      return;
    }

    try {
      setLoading(true);
      const response = await apiCall("/payments/create-checkout-session", "POST", {
        booking_id: parseInt(bookingId),
        amount: parseFloat(amount),
        payment_method: paymentMethod,
      });

      if (response && response.checkout_url) {
        if (Platform.OS === 'web') {
          window.location.href = response.checkout_url;
        } else {
          import('expo-linking').then(Linking => {
            Linking.openURL(response.checkout_url);
          });
        }
      }
    } catch (error: any) {
      if (Platform.OS === 'web') {
        window.alert(error.message || "Failed to process payment");
      } else {
        Alert.alert("Payment Failed", error.message || "Failed to process payment");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Payment</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        
        <View style={styles.summaryCard}>
           <Text style={styles.summaryLabel}>Total Amount Due</Text>
           <Text style={styles.summaryAmount}>₹ {amount}</Text>
        </View>

        <View style={styles.formContainer}>
          <Text style={styles.sectionLabel}>Booking Details</Text>
          
          <View style={styles.inputContainer}>
            <Ionicons name="pricetag-outline" size={20} color={theme.colors.primary} style={styles.inputIcon} />
            <TextInput 
              style={styles.input} 
              value={bookingId} 
              onChangeText={setBookingId} 
              keyboardType="numeric" 
              placeholder="Enter Booking ID" 
              placeholderTextColor={theme.colors.textMuted}
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={[styles.inputIcon, { color: theme.colors.primary, fontSize: 18, fontWeight: 'bold' }]}>₹</Text>
            <TextInput 
              style={styles.input} 
              value={amount} 
              onChangeText={setAmount} 
              keyboardType="numeric" 
              placeholder="Enter Amount" 
              placeholderTextColor={theme.colors.textMuted}
            />
          </View>

          <Text style={[styles.sectionLabel, { marginTop: 10 }]}>Payment Method</Text>
          <View style={styles.chipsContainer}>
            {paymentMethods.map((method, idx) => (
              <TouchableOpacity 
                key={idx} 
                style={[styles.chip, paymentMethod === method && styles.chipActive]}
                onPress={() => setPaymentMethod(method)}
              >
                {method === "Card" && <Ionicons name="card-outline" size={18} color={paymentMethod === method ? theme.colors.background : theme.colors.textMuted} style={styles.chipIcon} />}
                {method === "UPI" && <Ionicons name="phone-portrait-outline" size={18} color={paymentMethod === method ? theme.colors.background : theme.colors.textMuted} style={styles.chipIcon} />}
                {method === "Cash" && <Ionicons name="cash-outline" size={18} color={paymentMethod === method ? theme.colors.background : theme.colors.textMuted} style={styles.chipIcon} />}
                
                <Text style={[styles.chipText, paymentMethod === method && styles.chipTextActive]}>{method}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            style={styles.button}
            onPress={makePayment}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={theme.colors.background} />
            ) : (
              <View style={styles.buttonContent}>
                <Ionicons name="lock-closed-outline" size={18} color={theme.colors.background} style={{ marginRight: 8 }} />
                <Text style={styles.buttonText}>Pay Securely</Text>
              </View>
            )}
          </TouchableOpacity>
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
  summaryCard: {
    backgroundColor: theme.colors.primary,
    padding: 30,
    borderRadius: theme.borderRadius.lg,
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 30,
    ...theme.shadows.primary,
  },
  summaryLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 16,
    marginBottom: 5,
  },
  summaryAmount: {
    color: theme.colors.background,
    fontSize: 42,
    fontWeight: 'bold',
  },
  formContainer: {
    flex: 1,
  },
  sectionLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: theme.colors.text,
    marginBottom: 15,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    marginBottom: 15,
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
  chipsContainer: {
    flexDirection: "row",
    marginBottom: 30,
    justifyContent: 'space-between'
  },
  chip: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: 15,
    borderRadius: theme.borderRadius.md,
    marginHorizontal: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  chipIcon: {
    marginRight: 6,
  },
  chipText: {
    color: theme.colors.textMuted,
    fontWeight: "600",
    fontSize: 15,
  },
  chipTextActive: {
    color: theme.colors.background,
    fontWeight: "bold",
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
    fontSize: 18,
    fontWeight: "bold",
    letterSpacing: 0.5,
  },
});