import React from 'react';
import {
  Image,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function MobileWelcomeScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.welcomeCard}>
          {/* Car Emblem + Brand */}
          <View style={styles.brandBlock}>
            <View style={styles.iconBadge}>
              <Ionicons name="car-outline" size={28} color="#2563EB" />
            </View>
            <Text style={styles.brandText}>
              Service<Text style={{ color: '#2563EB' }}>Sync</Text>
            </Text>
            <Text style={styles.brandSubtext}>
              Real-Time Vehicle Service Transparency
            </Text>
          </View>

          {/* Clean Blue Vehicle Showcase */}
          <View style={styles.imageFrame}>
            <Image
              source={{
                uri: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&q=80&w=1200',
              }}
              style={styles.heroImage}
              resizeMode="cover"
            />
          </View>

          {/* Headline */}
          <View style={styles.headlineBlock}>
            <Text style={styles.headline}>
              Your Vehicle.{'\n'}
              <Text style={{ color: '#2563EB' }}>Your Service.</Text>
              {'\n'}Your Control.
            </Text>
            <Text style={styles.description}>
              Live digital job cards, annotated visual inspection proof, owner-approved estimates, and permanent vehicle service history.
            </Text>
          </View>

          {/* Primary Pill CTA -> Page 2 Role Selection */}
          <View style={styles.actionsBlock}>
            <TouchableOpacity
              style={styles.primaryBtn}
              activeOpacity={0.85}
              onPress={() => router.push('/select-role' as any)}
            >
              <Text style={styles.primaryBtnText}>Get Started</Text>
              <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 18,
  },
  welcomeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 22,
    gap: 20,
    alignItems: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  brandBlock: {
    alignItems: 'center',
    gap: 6,
  },
  iconBadge: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  brandText: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1E293B',
  },
  brandSubtext: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  imageFrame: {
    width: '100%',
    borderRadius: 16,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#DBEAFE',
    padding: 6,
  },
  heroImage: {
    width: '100%',
    height: 190,
    borderRadius: 12,
  },
  headlineBlock: {
    alignItems: 'center',
    gap: 8,
  },
  headline: {
    fontSize: 26,
    fontWeight: '800',
    color: '#1E293B',
    textAlign: 'center',
    lineHeight: 33,
  },
  description: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 19,
  },
  actionsBlock: {
    width: '100%',
    gap: 10,
    alignItems: 'center',
  },
  primaryBtn: {
    width: '100%',
    backgroundColor: '#2563EB',
    borderRadius: 999,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
