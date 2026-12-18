import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, StatusBar, Platform, ScrollView, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { theme } from "../theme";
import { apiCall } from "../services/api";

export default function PaymentMethodsScreen() {
  const [userName, setUserName] = useState("LOADING...");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUser();
  }, []);

  const fetchUser = async () => {
    try {
      // Fetch the logged in user profile
      const user = await apiCall("/users/me", "GET");
      if (user && user.name) {
        setUserName(user.name.toUpperCase());
      } else {
        setUserName("USER");
      }
    } catch (err) {
      console.log("Error fetching user", err);
      setUserName("GUEST");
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
        <Text style={styles.headerTitle}>Payment Methods</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionTitle}>Payment Information</Text>
        
        <View style={styles.infoBox}>
          <Ionicons name="shield-checkmark" size={24} color={theme.colors.success} style={{ marginRight: 10 }} />
          <Text style={styles.infoText}>
            All payments and saved cards are securely managed by our payment processor, Stripe. 
            When you pay for an invoice, you will be securely redirected to Stripe checkout to enter or select your saved payment details. 
            We do not store any full card details on our servers.
          </Text>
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
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginTop: 10,
    marginBottom: 15,
  },
  cardContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)', // Light look for card
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    ...theme.shadows.card,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 25,
  },
  primaryBadge: {
    backgroundColor: `${theme.colors.primary}20`,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  primaryText: {
    color: theme.colors.primary,
    fontSize: 12,
    fontWeight: 'bold',
  },
  cardNumber: {
    fontSize: 22,
    letterSpacing: 2,
    color: '#333',
    fontWeight: '600',
    marginBottom: 20,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cardLabel: {
    fontSize: 11,
    color: '#888',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  cardValue: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#333',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: `${theme.colors.primary}10`,
    paddingVertical: 15,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: `${theme.colors.primary}50`,
    borderStyle: 'dashed',
    marginBottom: 30,
  },
  addButtonText: {
    color: theme.colors.primary,
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: `${theme.colors.success}10`,
    padding: 15,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
  },
  infoText: {
    flex: 1,
    color: theme.colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
  }
});
