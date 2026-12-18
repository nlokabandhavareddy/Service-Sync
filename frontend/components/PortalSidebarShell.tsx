import React, { useState } from 'react';
import {
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Header from './Header';
import { clearMobileSession } from '../services/supabase';

export type CustomerPortalKey =
  | 'dashboard'
  | 'vehicles'
  | 'book'
  | 'tracking'
  | 'history'
  | 'payments'
  | 'messages'
  | 'ratings'
  | 'notifications'
  | 'profile';

export interface PortalMenuItem {
  key: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  badge?: number;
}

interface PortalSidebarShellProps {
  activeKey: string;
  userName?: string;
  userEmail?: string;
  portalLabel?: string;
  drawerTitle?: string;
  menuItems?: PortalMenuItem[];
  pendingEstimates?: number;
  unreadNotifications?: number;
  onSelectKey?: (key: any) => void;
  children: React.ReactNode;
}

export function PortalSidebarShell({
  activeKey,
  userName,
  userEmail,
  portalLabel = 'CUSTOMER PORTAL',
  drawerTitle = 'Navigation',
  menuItems,
  unreadNotifications = 0,
  onSelectKey,
  children,
}: PortalSidebarShellProps) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const [drawerOpen, setDrawerOpen] = useState(false);

  const defaultCustomerItems: PortalMenuItem[] = [
    { key: 'dashboard', label: 'Dashboard', icon: 'grid-outline' },
    { key: 'vehicles', label: 'My Vehicles', icon: 'car-outline' },
    { key: 'book', label: 'Book Service', icon: 'calendar-outline' },
    { key: 'tracking', label: 'Live Tracking', icon: 'pulse-outline' },
    { key: 'history', label: 'Service History', icon: 'time-outline' },
    { key: 'payments', label: 'Payments', icon: 'card-outline' },
    { key: 'messages', label: 'Messages', icon: 'chatbubble-outline' },
    { key: 'ratings', label: 'Technician Ratings', icon: 'star-outline' },
    {
      key: 'notifications',
      label: 'Notifications',
      icon: 'notifications-outline',
      badge: unreadNotifications,
    },
    { key: 'profile', label: 'Profile', icon: 'person-circle-outline' },
  ];

  const items = menuItems || defaultCustomerItems;

  const handleNavigate = (key: string) => {
    setDrawerOpen(false);
    if (onSelectKey) {
      onSelectKey(key);
      return;
    }

    switch (key) {
      case 'dashboard':
        router.replace('/(tabs)/dashboard' as any);
        break;
      case 'vehicles':
      case 'book':
      case 'notifications':
        router.replace({ pathname: '/(tabs)/dashboard', params: { tab: key } } as any);
        break;
      case 'history':
        router.replace('/(tabs)/history' as any);
        break;
      case 'profile':
        router.replace('/(tabs)/profile' as any);
        break;
      case 'tracking':
      case 'payments':
      case 'messages':
      case 'ratings':
        router.push({ pathname: '/live-sync', params: { tab: key } } as any);
        break;
    }
  };

  const handleLogout = async () => {
    setDrawerOpen(false);
    await clearMobileSession();
    router.replace('/');
  };

  const renderSidebarCard = () => (
    <View style={styles.sidebarCard}>
      <View style={styles.portalHeader}>
        <Text style={styles.portalTag}>{portalLabel}</Text>
        <Text style={styles.portalName} numberOfLines={1}>
          {userName || 'ServiceSync User'}
        </Text>
        {Boolean(userEmail) && (
          <Text style={styles.portalEmail} numberOfLines={1}>
            {userEmail}
          </Text>
        )}
      </View>

      <ScrollView
        style={styles.navScroll}
        contentContainerStyle={styles.navList}
        showsVerticalScrollIndicator
        nestedScrollEnabled
      >
        {items.map((item) => {
          const active = activeKey === item.key;
          return (
            <TouchableOpacity
              key={item.key}
              onPress={() => handleNavigate(item.key)}
              activeOpacity={0.75}
              style={[styles.navRow, active && styles.navRowActive]}
            >
              <View style={styles.navRowLeft}>
                <Ionicons
                  name={item.icon}
                  size={17}
                  color={active ? '#2563EB' : '#64748B'}
                />
                <Text
                  style={[styles.navLabel, active && styles.navLabelActive]}
                  numberOfLines={1}
                >
                  {item.label}
                </Text>
              </View>
              {item.badge !== undefined && item.badge > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{item.badge}</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity
          onPress={() => void handleLogout()}
          activeOpacity={0.75}
          style={styles.logoutRow}
        >
          <Ionicons name="log-out-outline" size={17} color="#DC2626" />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <Header />

      {!isDesktop && (
        <View style={styles.mobileBar}>
          <TouchableOpacity
            style={styles.menuBtn}
            onPress={() => setDrawerOpen(true)}
          >
            <Ionicons name="menu" size={20} color="#1E293B" />
            <Text style={styles.menuBtnText}>Menu</Text>
          </TouchableOpacity>
          <Text style={styles.mobileIdentity} numberOfLines={1}>
            {userName || portalLabel}
          </Text>
        </View>
      )}

      <View style={styles.bodyOuter}>
        <View style={[styles.bodyContainer, isDesktop && styles.bodyDesktop]}>
          {isDesktop && <View style={styles.sidebarCol}>{renderSidebarCard()}</View>}
          <View style={styles.mainCol}>{children}</View>
        </View>
      </View>

      <Modal visible={drawerOpen} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.drawerWrap}>
            <View style={styles.drawerTop}>
              <Text style={styles.drawerTitle}>{drawerTitle}</Text>
              <TouchableOpacity onPress={() => setDrawerOpen(false)}>
                <Ionicons name="close" size={22} color="#1E293B" />
              </TouchableOpacity>
            </View>
            <View style={styles.drawerBody}>{renderSidebarCard()}</View>
          </View>
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => setDrawerOpen(false)}
          />
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8FAFC' },
  mobileBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  menuBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  menuBtnText: { fontSize: 12, fontWeight: '700', color: '#2563EB' },
  mobileIdentity: { fontSize: 12, fontWeight: '600', color: '#475569', maxWidth: '55%' },
  bodyOuter: { flex: 1, minHeight: 0, width: '100%', alignItems: 'center' },
  bodyContainer: { flex: 1, minHeight: 0, width: '100%', maxWidth: 1240 },
  bodyDesktop: {
    flexDirection: 'row',
    alignItems: 'stretch',
    paddingHorizontal: 20,
    paddingTop: 18,
    gap: 20,
  },
  sidebarCol: { width: 248, maxHeight: '100%', minHeight: 0, paddingBottom: 18 },
  mainCol: { flex: 1, minHeight: 0, height: '100%' },
  sidebarCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    gap: 12,
    maxHeight: '100%',
    flexShrink: 1,
    minHeight: 0,
  },
  portalHeader: {
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 2,
  },
  portalTag: {
    fontSize: 10,
    fontWeight: '700',
    color: '#2563EB',
    letterSpacing: 0.6,
  },
  portalName: { fontSize: 15, fontWeight: '700', color: '#1E293B', marginTop: 2 },
  portalEmail: { fontSize: 11, color: '#64748B' },
  navScroll: { flexShrink: 1, minHeight: 0 },
  navList: { gap: 4, paddingBottom: 6 },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
  },
  navRowActive: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  navRowLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  navLabel: { fontSize: 13, fontWeight: '500', color: '#64748B' },
  navLabelActive: { color: '#2563EB', fontWeight: '600' },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 999,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  badgeText: { fontSize: 11, fontWeight: '700', color: '#2563EB' },
  logoutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    marginTop: 6,
  },
  logoutText: { fontSize: 13, fontWeight: '600', color: '#DC2626' },
  modalBackdrop: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  drawerWrap: {
    width: 285,
    backgroundColor: '#F8FAFC',
    padding: 14,
    height: '100%',
    gap: 10,
  },
  drawerBody: {
    flex: 1,
    minHeight: 0,
  },
  drawerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    paddingTop: 6,
  },
  drawerTitle: { fontSize: 14, fontWeight: '700', color: '#1E293B' },
});
