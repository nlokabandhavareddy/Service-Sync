import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity, ActivityIndicator } from "react-native";
import { router } from "expo-router";
import { theme } from "../../theme";
import { Ionicons } from "@expo/vector-icons";
import { apiCall } from "../../services/api";

export default function Earnings() {
  const [loading, setLoading] = useState(true);
  const [wallet, setWallet] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);

  useEffect(() => {
    fetchWalletData();
  }, []);

  const fetchWalletData = async () => {
    try {
      setLoading(true);
      const [walletData, txData] = await Promise.all([
        apiCall("/wallets/me", "GET"),
        apiCall("/wallets/me/transactions", "GET")
      ]);
      setWallet(walletData);
      setTransactions(txData || []);
    } catch (e: any) {
      console.log("Failed to fetch wallet data:", e);
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ title, amount, icon, color }: { title: string, amount: string, icon: any, color: string }) => (
    <View style={styles.statCard}>
      <View style={[styles.iconContainer, { backgroundColor: `${color}15` }]}>
        <Ionicons name={icon} size={24} color={color} />
      </View>
      <Text style={styles.statTitle}>{title}</Text>
      <Text style={styles.statAmount}>{amount}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Earnings & Analytics</Text>
        <View style={{ width: 24 }} />
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={theme.colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          
          <View style={styles.balanceContainer}>
            <Text style={styles.balanceLabel}>Available Balance</Text>
            <Text style={styles.balanceAmount}>${wallet?.balance?.toFixed(2) || "0.00"}</Text>
            <TouchableOpacity style={styles.withdrawButton}>
              <Text style={styles.withdrawText}>Withdraw Funds</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.sectionTitle}>Overview</Text>
          
          <View style={styles.statsGrid}>
            <StatCard title="This Week" amount="$450.00" icon="wallet-outline" color={theme.colors.primary} />
            <StatCard title="Jobs Completed" amount="12" icon="checkmark-circle-outline" color={theme.colors.success} />
            <StatCard title="Hours Logged" amount="34h" icon="time-outline" color="#F4A261" />
            <StatCard title="Rating" amount="4.8 ★" icon="star-outline" color="#FFD166" />
          </View>

          <Text style={styles.sectionTitle}>Recent Transactions</Text>
          
          <View style={styles.transactionsCard}>
            {transactions.length === 0 ? (
              <Text style={{ padding: 15, color: theme.colors.textMuted, textAlign: 'center' }}>No recent transactions.</Text>
            ) : (
              transactions.map((tx, index) => (
                <View key={tx.id} style={[styles.transactionRow, index !== 0 && styles.transactionDivider]}>
                  <View style={styles.transactionInfo}>
                    <Text style={styles.transactionJob}>{tx.description || (tx.transaction_type === 'withdrawal' ? 'Withdrawal' : 'Job Payment')}</Text>
                    <Text style={styles.transactionDate}>{new Date(tx.created_at).toLocaleString()}</Text>
                  </View>
                  <Text style={[styles.transactionAmount, { color: tx.amount < 0 ? theme.colors.text : theme.colors.success }]}>
                    {tx.amount > 0 ? '+' : ''}${Math.abs(tx.amount).toFixed(2)}
                  </Text>
                </View>
              ))
            )}
          </View>

          <View style={{ height: 40 }} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  header: { 
    flexDirection: "row", 
    justifyContent: "space-between", 
    alignItems: "center", 
    padding: 20, 
    backgroundColor: theme.colors.surface, 
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  backButton: {
    padding: 5,
  },
  headerTitle: { fontSize: 20, fontWeight: "bold", color: theme.colors.text },
  content: {
    flex: 1,
    padding: 20,
  },
  balanceContainer: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.lg,
    padding: 25,
    alignItems: 'center',
    marginBottom: 25,
    ...theme.shadows.primary,
  },
  balanceLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 10,
  },
  balanceAmount: {
    color: '#fff',
    fontSize: 36,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  withdrawButton: {
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  withdrawText: {
    color: theme.colors.primary,
    fontWeight: 'bold',
    fontSize: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: theme.colors.text,
    marginBottom: 15,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 25,
  },
  statCard: {
    width: '48%',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: 15,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    ...theme.shadows.card,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  statTitle: {
    fontSize: 12,
    color: theme.colors.textMuted,
    marginBottom: 5,
  },
  statAmount: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  transactionsCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card,
  },
  transactionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
  },
  transactionDivider: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  transactionInfo: {
    flex: 1,
  },
  transactionJob: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 4,
  },
  transactionDate: {
    fontSize: 12,
    color: theme.colors.textMuted,
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: 'bold',
  }
});
