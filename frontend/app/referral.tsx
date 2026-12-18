import React from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, Share, StatusBar, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { theme } from '../theme';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';

export default function ReferralScreen() {
  const referralCode = "SYNC50";

  const onShare = async () => {
    try {
      await Share.share({
        message: `Use my code ${referralCode} to get ₹50 off your first service on ServiceSync!`,
      });
    } catch (error: any) {
      console.warn(error.message);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Refer & Earn</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeInDown.delay(100).springify()} style={styles.bannerCard}>
          <Ionicons name="gift" size={60} color="#FFD166" style={styles.bannerIcon} />
          <Text style={styles.bannerTitle}>Earn ₹50 for every friend!</Text>
          <Text style={styles.bannerDesc}>When they book their first service, you both get ₹50 credited to your wallet.</Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200).springify()} style={styles.codeContainer}>
          <Text style={styles.codeLabel}>Your Referral Code</Text>
          <View style={styles.codeBox}>
            <Text style={styles.codeText}>{referralCode}</Text>
            <TouchableOpacity style={styles.copyBtn} onPress={onShare}>
              <Ionicons name="copy-outline" size={20} color={theme.colors.background} />
              <Text style={styles.copyBtnText}>Copy</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(300).springify()} style={styles.statsContainer}>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>12</Text>
            <Text style={styles.statLabel}>Friends Invited</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.statBox}>
            <Text style={styles.statValue}>₹600</Text>
            <Text style={styles.statLabel}>Earned</Text>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(400).springify()}>
          <TouchableOpacity style={styles.shareButton} onPress={onShare}>
            <Ionicons name="share-social" size={20} color={theme.colors.background} style={{ marginRight: 10 }} />
            <Text style={styles.shareButtonText}>Share Link</Text>
          </TouchableOpacity>
        </Animated.View>
        
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: theme.colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 20 : 10,
    paddingBottom: 20,
  },
  backButton: { padding: 5 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: theme.colors.text },
  container: { flex: 1, paddingHorizontal: 20 },
  bannerCard: {
    backgroundColor: `${theme.colors.primary}20`,
    borderRadius: theme.borderRadius.lg,
    padding: 30,
    alignItems: 'center',
    marginTop: 10,
    borderWidth: 1,
    borderColor: theme.colors.primary,
  },
  bannerIcon: { marginBottom: 15 },
  bannerTitle: { fontSize: 22, fontWeight: 'bold', color: theme.colors.text, marginBottom: 10, textAlign: 'center' },
  bannerDesc: { fontSize: 14, color: theme.colors.textMuted, textAlign: 'center', lineHeight: 22 },
  codeContainer: { marginTop: 30 },
  codeLabel: { fontSize: 14, fontWeight: '600', color: theme.colors.textMuted, marginBottom: 10, textTransform: 'uppercase' },
  codeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderWidth: 2,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    overflow: 'hidden',
  },
  codeText: { flex: 1, fontSize: 20, fontWeight: 'bold', color: theme.colors.text, textAlign: 'center', letterSpacing: 2 },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 18,
  },
  copyBtnText: { color: theme.colors.background, fontWeight: 'bold', marginLeft: 5 },
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    marginTop: 30,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: 20,
  },
  statBox: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 24, fontWeight: 'bold', color: theme.colors.primary, marginBottom: 5 },
  statLabel: { fontSize: 12, color: theme.colors.textMuted, textTransform: 'uppercase' },
  divider: { width: 1, backgroundColor: theme.colors.border },
  shareButton: {
    flexDirection: 'row',
    backgroundColor: theme.colors.primary,
    padding: 18,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 40,
    ...theme.shadows.primary,
  },
  shareButtonText: { color: theme.colors.background, fontSize: 16, fontWeight: 'bold' },
});
