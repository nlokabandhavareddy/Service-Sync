import React from 'react';
import {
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
import { safeGoBack } from '../services/navigation';

export default function MobileSelectRoleScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />

      {/* Top Back Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => safeGoBack('/')}
        >
          <Ionicons name="chevron-back" size={18} color="#1E293B" />
          <Text style={styles.backText}>Welcome</Text>
        </TouchableOpacity>
        <Text style={styles.topTitle}>
          Service<Text style={{ color: '#2563EB' }}>Sync</Text>
        </Text>
        <View style={{ width: 72 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.containerInner}>
          <Text style={styles.pageTitle}>Select Your Role</Text>
          <Text style={styles.pageSubtitle}>
            Tap a role card below to continue to your portal.
          </Text>

          {/* CARD 1: CUSTOMER (Royal Blue) */}
          <TouchableOpacity
            activeOpacity={0.86}
            style={[styles.roleCard, styles.customerCard]}
            onPress={() =>
              router.push({ pathname: '/login', params: { role: 'customer' } } as any)
            }
          >
            <View style={[styles.iconBox, { backgroundColor: '#2563EB' }]}>
              <Ionicons name="car-sport" size={26} color="#FFFFFF" />
            </View>
            <View style={styles.roleBody}>
              <Text style={styles.roleName}>Customer</Text>
              <Text style={styles.roleDesc}>
                Manage vehicles, track live service progress &amp; pay securely.
              </Text>
            </View>
            <View style={[styles.arrowCircle, { backgroundColor: '#DBEAFE' }]}>
              <Ionicons name="arrow-forward" size={18} color="#2563EB" />
            </View>
          </TouchableOpacity>

          {/* CARD 2: MECHANIC (Emerald Teal) */}
          <TouchableOpacity
            activeOpacity={0.86}
            style={[styles.roleCard, styles.mechanicCard]}
            onPress={() =>
              router.push({ pathname: '/login', params: { role: 'mechanic' } } as any)
            }
          >
            <View style={[styles.iconBox, { backgroundColor: '#059669' }]}>
              <Ionicons name="construct" size={26} color="#FFFFFF" />
            </View>
            <View style={styles.roleBody}>
              <Text style={styles.roleName}>Mechanic</Text>
              <Text style={styles.roleDesc}>
                Manage assigned job cards, upload inspection photos &amp; estimates.
              </Text>
            </View>
            <View style={[styles.arrowCircle, { backgroundColor: '#D1FAE5' }]}>
              <Ionicons name="arrow-forward" size={18} color="#059669" />
            </View>
          </TouchableOpacity>

          {/* CARD 3: ADMIN (Royal Violet) */}
          <TouchableOpacity
            activeOpacity={0.86}
            style={[styles.roleCard, styles.adminCard]}
            onPress={() =>
              router.push({ pathname: '/login', params: { role: 'admin' } } as any)
            }
          >
            <View style={[styles.iconBox, { backgroundColor: '#7C3AED' }]}>
              <Ionicons name="shield-checkmark" size={26} color="#FFFFFF" />
            </View>
            <View style={styles.roleBody}>
              <View style={styles.adminHeadingRow}>
                <Text style={styles.roleName}>Admin</Text>
                <View style={styles.authBadge}>
                  <Ionicons name="lock-closed" size={10} color="#B45309" />
                  <Text style={styles.authBadgeText}>Authorized Only</Text>
                </View>
              </View>
              <Text style={styles.roleDesc}>
                Approve mechanic applications, assign bays &amp; view revenue reports.
              </Text>
            </View>
            <View style={[styles.arrowCircle, { backgroundColor: '#EDE9FE' }]}>
              <Ionicons name="arrow-forward" size={18} color="#7C3AED" />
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
    backgroundColor: '#F8FAFC',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  backText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E293B',
  },
  topTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#1E293B',
  },
  content: {
    padding: 16,
    flexGrow: 1,
    justifyContent: 'center',
  },
  containerInner: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    gap: 14,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1E293B',
  },
  pageSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: -6,
    marginBottom: 4,
  },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1.5,
    padding: 18,
    gap: 14,
  },
  customerCard: {
    backgroundColor: '#EFF6FF',
    borderColor: '#93C5FD',
  },
  mechanicCard: {
    backgroundColor: '#ECFDF5',
    borderColor: '#6EE7B7',
  },
  adminCard: {
    backgroundColor: '#F5F3FF',
    borderColor: '#C4B5FD',
  },
  iconBox: {
    width: 54,
    height: 54,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleBody: {
    flex: 1,
    gap: 3,
  },
  roleName: {
    fontSize: 17,
    fontWeight: '800',
    color: '#1E293B',
  },
  roleDesc: {
    fontSize: 12,
    color: '#475569',
    lineHeight: 18,
  },
  adminHeadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  authBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  authBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#B45309',
  },
  arrowCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
