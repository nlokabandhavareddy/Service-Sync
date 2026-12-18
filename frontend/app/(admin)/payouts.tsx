import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, Platform, StatusBar, ActivityIndicator, useWindowDimensions, ScrollView, FlatList, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { theme } from "../../theme";
import { apiCall } from "../../services/api";

export default function PayoutsScreen() {
  const [mechanics, setMechanics] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  
  const { width } = useWindowDimensions();
  const isLargeScreen = width > 768;

  useEffect(() => {
    fetchMechanics();
  }, []);

  const fetchMechanics = async () => {
    try {
      setFetching(true);
      // Fetch users who are mechanics
      const usersData = await apiCall("/users/", "GET");
      const mechanicsList = usersData.filter((u: any) => u.role === "mechanic");
      
      // Ideally we would fetch wallet balances directly, but for now we'll simulate fetching balances
      // In a real implementation, we'd have an admin endpoint to get all wallet balances
      const mechanicsWithWallets = mechanicsList.map((m: any) => ({
        ...m,
        wallet_balance: Math.floor(Math.random() * 500) + 100 // Mock balance for demonstration
      }));
      
      setMechanics(mechanicsWithWallets);
    } catch (e: any) {
      console.log(e);
    } finally {
      setFetching(false);
    }
  };

  const processPayout = async (mechanicId: number, amount: number) => {
    // In a real app, this would hit the `/wallets/admin/credit` endpoint with a negative amount 
    // or a specific payout endpoint, and integrate with Stripe/PayPal to actually send the money.
    Alert.alert(
      "Confirm Payout",
      `Process payout of $${amount.toFixed(2)} for this mechanic?`,
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Confirm", 
          onPress: async () => {
            try {
              setLoading(true);
              // Mock API call delay
              await new Promise(resolve => setTimeout(resolve, 1000));
              
              // Update local state to reflect payout
              setMechanics(prev => prev.map(m => 
                m.id === mechanicId ? { ...m, wallet_balance: 0 } : m
              ));
              
              if (Platform.OS === 'web') {
                window.alert("Payout processed successfully.");
              }
            } catch (e) {
              Alert.alert("Error", "Failed to process payout");
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const renderMechanic = ({ item }: { item: any }) => (
    <View style={[styles.mechanicCard, isLargeScreen && styles.mechanicCardWeb]}>
      <View style={[styles.mechanicInfo, isLargeScreen && styles.mechanicInfoWeb]}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{item.name.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={styles.mechanicDetails}>
          <Text style={styles.mechanicName}>{item.name}</Text>
          <Text style={styles.mechanicEmail}>{item.email}</Text>
        </View>
      </View>
      
      <View style={styles.walletInfo}>
        <View style={styles.balanceContainer}>
          <Text style={styles.balanceLabel}>Current Balance</Text>
          <Text style={styles.balanceAmount}>${item.wallet_balance.toFixed(2)}</Text>
        </View>
        
        <TouchableOpacity 
          style={[styles.payoutButton, item.wallet_balance <= 0 && styles.payoutButtonDisabled]}
          onPress={() => processPayout(item.id, item.wallet_balance)}
          disabled={item.wallet_balance <= 0 || loading}
        >
          <Text style={styles.payoutButtonText}>Send Payout</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle={isLargeScreen ? "dark-content" : "light-content"} />
      
      {!isLargeScreen && (
        <View style={styles.headerMobile}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitleMobile}>Mechanic Payouts</Text>
          <View style={{ width: 24 }} />
        </View>
      )}

      <View style={styles.container}>
        {isLargeScreen && (
          <View style={styles.headerWeb}>
            <Text style={styles.headerTitleWeb}>Wallet Payouts</Text>
            <Text style={styles.headerSubtitleWeb}>Manage and process earnings for mechanics</Text>
          </View>
        )}

        <View style={[styles.content, isLargeScreen && styles.contentWeb]}>
          <View style={styles.listSection}>
            <View style={styles.sectionHeader}>
              <Ionicons name="wallet-outline" size={24} color={theme.colors.primary} />
              <Text style={styles.sectionTitle}>Mechanic Balances</Text>
            </View>
            
            {fetching ? (
              <ActivityIndicator size="large" color={theme.colors.primary} style={{ marginTop: 40 }} />
            ) : mechanics.length === 0 ? (
              <Text style={styles.emptyText}>No mechanics found.</Text>
            ) : (
              <FlatList
                data={mechanics}
                keyExtractor={(item) => item.id.toString()}
                renderItem={renderMechanic}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 20 }}
              />
            )}
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { 
    flex: 1, 
    backgroundColor: theme.colors.background 
  },
  headerMobile: {
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between',
    padding: 20, 
    paddingTop: Platform.OS === 'android' ? 20 : 10,
    backgroundColor: theme.colors.surface, 
    borderBottomWidth: 1, 
    borderBottomColor: theme.colors.border
  },
  backButton: { padding: 5 },
  headerTitleMobile: { fontSize: 20, fontWeight: 'bold', color: theme.colors.text },
  headerWeb: {
    paddingHorizontal: 32,
    paddingVertical: 24,
    backgroundColor: theme.colors.background,
  },
  headerTitleWeb: {
    fontSize: 28,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 8,
  },
  headerSubtitleWeb: {
    fontSize: 16,
    color: theme.colors.textMuted,
  },
  container: { 
    flex: 1, 
  },
  content: {
    flex: 1,
    padding: 20,
  },
  contentWeb: {
    paddingHorizontal: 32,
    maxWidth: 1000,
    alignSelf: 'center',
    width: '100%',
  },
  listSection: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    padding: 24,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    paddingBottom: 15,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginLeft: 10,
  },
  mechanicCard: {
    flexDirection: 'column',
    justifyContent: 'space-between',
    alignItems: 'stretch',
    padding: 20,
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 15,
  },
  mechanicCardWeb: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mechanicInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  mechanicInfoWeb: {
    marginBottom: 0,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: `${theme.colors.primary}20`,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  avatarText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  mechanicDetails: {
    flex: 1,
  },
  mechanicName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 4,
  },
  mechanicEmail: {
    fontSize: 14,
    color: theme.colors.textMuted,
  },
  walletInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.surface,
    padding: 15,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  balanceContainer: {
    marginRight: 20,
  },
  balanceLabel: {
    fontSize: 12,
    color: theme.colors.textMuted,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  balanceAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.success,
  },
  payoutButton: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: theme.borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  payoutButtonDisabled: {
    backgroundColor: theme.colors.border,
  },
  payoutButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  emptyText: {
    textAlign: 'center',
    color: theme.colors.textMuted,
    marginTop: 40,
    fontSize: 16,
    fontStyle: 'italic',
  }
});
