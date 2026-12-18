import React, { useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';
import { clearMobileSession } from '../services/supabase';

interface MechanicProfileViewProps {
  name: string;
  email: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  specialization?: string;
  experience?: string;
  serviceCenter?: string;
  assignedCount: number;
  avatarUrl?: string | null;
}

function OptionItem({
  icon,
  title,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.optionRow} onPress={onPress}>
      <View style={styles.optionIconBox}>
        <Ionicons name={icon} size={22} color={theme.colors.text} />
      </View>
      <Text style={styles.optionText}>{title}</Text>
      <Ionicons name="chevron-forward" size={20} color={theme.colors.textMuted} />
    </TouchableOpacity>
  );
}

export function MechanicProfileView({
  name,
  email,
  phone,
  address,
  city,
  state,
  postalCode,
  specialization,
  experience,
  serviceCenter,
  assignedCount,
  avatarUrl,
}: MechanicProfileViewProps) {
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const showAvatar = Boolean(avatarUrl && failedUri !== avatarUrl);

  const addrParts = [address, city, state, postalCode].filter(Boolean);
  const addressLine = addrParts.length > 0 ? addrParts.join(', ') : 'Not set';

  const handleLogout = async () => {
    await clearMobileSession();
    router.replace('/');
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header / Avatar matching Customer Profile */}
      <View style={styles.headerContainer}>
        <View style={styles.avatarPlaceholder}>
          {showAvatar && avatarUrl ? (
            <Image
              source={{ uri: avatarUrl }}
              style={styles.avatarImage}
              resizeMode="cover"
              onError={() => setFailedUri(avatarUrl)}
            />
          ) : (
            <Ionicons name="person" size={50} color={theme.colors.background} />
          )}
        </View>
        <Text style={styles.userName}>{name}</Text>
        <Text style={styles.userEmail}>{email}</Text>

        <TouchableOpacity
          style={styles.editBadge}
          onPress={() => router.push('/editProfile' as any)}
        >
          <Ionicons name="create-outline" size={16} color="#FFFFFF" />
          <Text style={styles.editBadgeText}>Edit Profile</Text>
        </TouchableOpacity>
      </View>

      {/* Account Info */}
      <Text style={styles.sectionTitle}>Account Info</Text>
      <View style={styles.card}>
        <View style={styles.infoRow}>
          <View style={styles.infoIconContainer}>
            <Ionicons name="call-outline" size={20} color={theme.colors.primary} />
          </View>
          <View style={styles.infoTextContainer}>
            <Text style={styles.label}>Phone Number</Text>
            <Text style={styles.value}>{phone || 'Not set'}</Text>
          </View>
        </View>
        <View style={styles.separator} />

        <View style={styles.infoRow}>
          <View style={styles.infoIconContainer}>
            <Ionicons name="location-outline" size={20} color={theme.colors.primary} />
          </View>
          <View style={styles.infoTextContainer}>
            <Text style={styles.label}>Registered Address</Text>
            <Text style={styles.value}>{addressLine}</Text>
          </View>
        </View>
        <View style={styles.separator} />

        <View style={styles.infoRow}>
          <View style={styles.infoIconContainer}>
            <Ionicons name="construct-outline" size={20} color={theme.colors.primary} />
          </View>
          <View style={styles.infoTextContainer}>
            <Text style={styles.label}>Specialization &amp; Experience</Text>
            <Text style={styles.value}>
              {specialization || 'Certified Technician'}
              {experience ? ` • ${experience}` : ''}
            </Text>
          </View>
        </View>
        <View style={styles.separator} />

        <View style={styles.infoRow}>
          <View style={styles.infoIconContainer}>
            <Ionicons name="business-outline" size={20} color={theme.colors.primary} />
          </View>
          <View style={styles.infoTextContainer}>
            <Text style={styles.label}>Service Center &amp; Assigned Jobs</Text>
            <Text style={styles.value}>
              {serviceCenter || 'ServiceSync Workshop'} • {assignedCount} Job
              {assignedCount === 1 ? '' : 's'}
            </Text>
          </View>
        </View>
      </View>

      {/* Preferences */}
      <Text style={styles.sectionTitle}>Preferences</Text>
      <View style={styles.optionsCard}>
        <OptionItem
          icon="notifications-outline"
          title="Notification Settings"
          onPress={() => router.push('/settings' as any)}
        />
        <View style={styles.separator} />
        <OptionItem
          icon="shield-checkmark-outline"
          title="Privacy & Security"
          onPress={() => router.push('/privacy' as any)}
        />
        <View style={styles.separator} />
        <OptionItem
          icon="help-circle-outline"
          title="Help & Support"
          onPress={() => router.push('/support' as any)}
        />
      </View>

      <TouchableOpacity style={styles.logoutButton} onPress={() => void handleLogout()}>
        <Ionicons
          name="log-out-outline"
          size={20}
          color={theme.colors.accent}
          style={{ marginRight: 8 }}
        />
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, paddingBottom: 40 },
  headerContainer: {
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 28,
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
    borderWidth: 2,
    borderColor: theme.colors.accent,
    ...theme.shadows.primary,
    overflow: 'hidden',
  },
  avatarImage: { width: '100%', height: '100%' },
  userName: { fontSize: 24, fontWeight: 'bold', color: theme.colors.text },
  userEmail: { fontSize: 16, color: theme.colors.textMuted, marginTop: 4 },
  editBadge: {
    marginTop: 15,
    backgroundColor: '#2563EB',
    paddingVertical: 10,
    paddingHorizontal: 22,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    ...theme.shadows.primary,
  },
  editBadgeText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 10,
    marginLeft: 4,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 25,
    ...theme.shadows.card,
  },
  infoRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  infoIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(79, 70, 229, 0.18)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  infoTextContainer: { flex: 1 },
  label: { color: theme.colors.textMuted, fontSize: 14, marginBottom: 4 },
  value: { fontSize: 16, fontWeight: '600', color: theme.colors.text },
  separator: { height: 1, backgroundColor: theme.colors.border, marginVertical: 12 },
  optionsCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 30,
    ...theme.shadows.card,
  },
  optionRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16 },
  optionIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  optionText: { flex: 1, fontSize: 16, fontWeight: '500', color: theme.colors.text },
  logoutButton: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 61, 0, 0.1)',
    padding: 16,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: theme.colors.accent,
  },
  logoutText: { color: theme.colors.accent, fontWeight: 'bold', fontSize: 16 },
});
