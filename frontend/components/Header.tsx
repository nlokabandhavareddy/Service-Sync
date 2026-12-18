import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, Dimensions } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { clearMobileSession, getMobileSession, MobileSession } from '../services/supabase';

const { width } = Dimensions.get('window');

export default function Header() {
  const [session, setSession] = useState<MobileSession | null>(null);

  useEffect(() => {
    void getMobileSession().then(setSession);
  }, []);

  const handleLogout = async () => {
    await clearMobileSession();
    setSession(null);
    router.replace('/');
  };

  return (
    <View style={styles.header}>
      <TouchableOpacity
        style={styles.leftSection}
        onPress={() => router.push('/')}
        activeOpacity={0.85}
      >
        <View style={styles.logoBox}>
          <Ionicons name="build" size={16} color="#FFFFFF" />
        </View>
        <View style={{ flexShrink: 1 }}>
          <View style={styles.brandRow}>
            <Text style={styles.brandName}>ServiceSync</Text>
            <View style={styles.hubBadge}>
              <Text style={styles.hubText}>Cloud Sync</Text>
            </View>
          </View>
          <Text style={styles.subtitle} numberOfLines={1}>
            Vehicle Service Transparency
          </Text>
        </View>
      </TouchableOpacity>

      <View style={styles.rightSection}>
        {session ? (
          <>
            <TouchableOpacity
              style={styles.pillBtn}
              onPress={() => {
                const r = session.profile.role;
                if (r === 'admin') router.push('/(admin)/adminDashboard' as any);
                else if (r === 'mechanic') router.push('/(mechanic)/mechanicDashboard' as any);
                else router.push('/(tabs)/dashboard' as any);
              }}
            >
              <Text style={styles.pillBtnText}>Dashboard</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.primaryPillBtn} onPress={() => void handleLogout()}>
              <Ionicons name="log-out-outline" size={14} color="#DC2626" />
              <Text style={styles.logoutText}>Logout</Text>
            </TouchableOpacity>
          </>
        ) : (
          <TouchableOpacity style={styles.bluePillBtn} onPress={() => router.push('/select-role' as any)}>
            <Text style={styles.bluePillText}>Sign In</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: width > 768 ? 32 : 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingTop: Platform.OS === 'android' ? 38 : 12,
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  logoBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
  },
  hubBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: '#DBEAFE',
  },
  hubText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#2563EB',
  },
  subtitle: {
    fontSize: 11,
    color: '#64748B',
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pillBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  pillBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E293B',
  },
  primaryPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  logoutText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#DC2626',
  },
  bluePillBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#2563EB',
  },
  bluePillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
