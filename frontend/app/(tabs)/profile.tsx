import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  Platform,
  Image
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from "@expo/vector-icons";
import { PortalSidebarShell } from "../../components/PortalSidebarShell";
import { theme } from "../../theme";
import {
  clearMobileSession,
  fetchMyProfileMobile,
  fetchSyncedWorkspace,
  getMobileSession,
} from "../../services/supabase";

function OptionItem({ icon, title, onPress, color = theme.colors.text }: any) {
  return (
    <TouchableOpacity style={styles.optionRow} onPress={onPress}>
      <View style={styles.optionIconBox}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <Text style={[styles.optionText, { color }]}>{title}</Text>
      <Ionicons name="chevron-forward" size={20} color={theme.colors.textMuted} />
    </TouchableOpacity>
  );
}

export default function ProfileScreen() {
  const [name, setName] = useState("Customer");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("Not set");
  const [addressLine, setAddressLine] = useState("Not set");
  const [vehicleCount, setVehicleCount] = useState(0);
  const [profilePic, setProfilePic] = useState<string | null>(null);
  const [failedPicUri, setFailedPicUri] = useState<string | null>(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const showProfilePic = Boolean(profilePic && failedPicUri !== profilePic);

  const loadProfileData = useCallback(async () => {
    try {
      const sess = await getMobileSession();
      if (!sess) {
        router.replace('/login' as any);
        return;
      }
      const { profile: freshProfile } = await fetchMyProfileMobile();
      const activeProfile = freshProfile || sess.profile;
      setName(activeProfile.full_name || sess.user.email || 'Customer');
      setEmail(activeProfile.email || sess.user.email || '');
      setPhone(activeProfile.phone || 'Not set');
      const addrParts = [
        activeProfile.address,
        activeProfile.city,
        activeProfile.state,
        activeProfile.postal_code,
      ].filter(Boolean);
      setAddressLine(addrParts.length > 0 ? addrParts.join(', ') : 'Not set');
      setProfilePic(activeProfile.avatar_url || null);

      const ws = await fetchSyncedWorkspace();
      const myVehicles = (ws.vehicles || []).filter((v: any) => v.customer_id === sess.user.id);
      const myJobIds = new Set(
        (ws.jobs || []).filter((j: any) => j.customer_id === sess.user.id).map((j: any) => j.id)
      );
      const myPending = (ws.estimate_items || []).filter(
        (ei: any) => ei.status === 'pending' && myJobIds.has(ei.job_id)
      ).length;
      const myUnread = (ws.notifications || []).filter((n: any) => !n.is_read).length;
      setVehicleCount(myVehicles.length);
      setPendingCount(myPending);
      setUnreadCount(myUnread);
    } catch (error) {
      console.warn("Failed to load profile data", error);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadProfileData();
    }, [loadProfileData])
  );

  const logout = async () => {
    try {
      await clearMobileSession();
      await AsyncStorage.clear();
      if (Platform.OS === 'web') {
        window.alert("You have been logged out.");
      } else {
        Alert.alert("Logout", "You have been logged out.");
      }
      router.replace("/");
    } catch (e) {
      console.warn(e);
      if (Platform.OS === 'web') {
        window.alert("Failed to logout completely.");
      } else {
        Alert.alert("Error", "Failed to logout completely.");
      }
    }
  };

  return (
    <PortalSidebarShell
      activeKey="profile"
      userName={name}
      userEmail={email}
      pendingEstimates={pendingCount}
      unreadNotifications={unreadCount}
    >
      <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        
        {/* Header / Avatar */}
        <View style={styles.headerContainer}>
          <View style={styles.avatarPlaceholder}>
            {showProfilePic && profilePic ? (
              <Image
                source={{ uri: profilePic }}
                style={styles.avatarImage}
                resizeMode="cover"
                onError={() => setFailedPicUri(profilePic)}
              />
            ) : (
              <Ionicons name="person" size={50} color={theme.colors.background} />
            )}
          </View>
          <Text style={styles.userName}>{name}</Text>
          <Text style={styles.userEmail}>{email}</Text>
          
          <TouchableOpacity 
            style={styles.editBadge}
            onPress={() => router.push("/editProfile" as any)}
          >
            <Ionicons name="create-outline" size={16} color="#FFFFFF" />
            <Text style={styles.editBadgeText}>Edit Profile</Text>
          </TouchableOpacity>
        </View>

        {/* Info Card */}
        <Text style={styles.sectionTitle}>Account Info</Text>
        <View style={styles.card}>
          <View style={styles.infoRow}>
            <View style={styles.infoIconContainer}>
              <Ionicons name="call-outline" size={20} color={theme.colors.primary} />
            </View>
            <View style={styles.infoTextContainer}>
              <Text style={styles.label}>Phone Number</Text>
              <Text style={styles.value}>{phone}</Text>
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
              <Ionicons name="car-outline" size={20} color={theme.colors.primary} />
            </View>
            <View style={styles.infoTextContainer}>
              <Text style={styles.label}>Registered Vehicles</Text>
              <Text style={styles.value}>{vehicleCount} Vehicle{vehicleCount === 1 ? '' : 's'}</Text>
            </View>
          </View>
        </View>

        {/* Options */}
        <Text style={styles.sectionTitle}>Preferences</Text>
        <View style={styles.optionsCard}>
          <OptionItem icon="notifications-outline" title="Notification Settings" onPress={() => router.push("/settings")} />
          <View style={styles.separator} />
          <OptionItem icon="shield-checkmark-outline" title="Privacy & Security" onPress={() => router.push("/privacy")} />
          <View style={styles.separator} />
          <OptionItem icon="help-circle-outline" title="Help & Support" onPress={() => router.push("/support")} />
        </View>

        <TouchableOpacity style={styles.logoutButton} onPress={logout}>
          <Ionicons name="log-out-outline" size={20} color={theme.colors.accent} style={{marginRight: 8}} />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>

      </ScrollView>
    </PortalSidebarShell>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  headerContainer: {
    alignItems: "center",
    marginTop: 20,
    marginBottom: 30,
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: theme.colors.primary,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 15,
    borderWidth: 2,
    borderColor: theme.colors.accent,
    ...theme.shadows.primary,
    overflow: "hidden",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  userName: {
    fontSize: 24,
    fontWeight: "bold",
    color: theme.colors.text,
  },
  userEmail: {
    fontSize: 16,
    color: theme.colors.textMuted,
    marginTop: 4,
  },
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
  editBadgeText: {
    color: '#FFFFFF',
    fontWeight: "700",
    fontSize: 14,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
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
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
  },
  infoIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(79, 70, 229, 0.18)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  infoTextContainer: {
    flex: 1,
  },
  label: {
    color: theme.colors.textMuted,
    fontSize: 14,
    marginBottom: 4,
  },
  value: {
    fontSize: 16,
    fontWeight: "600",
    color: theme.colors.text,
  },
  separator: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginVertical: 12,
  },
  optionsCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 30,
    ...theme.shadows.card,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
  },
  optionIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  optionText: {
    flex: 1,
    fontSize: 16,
    fontWeight: "500",
  },
  logoutButton: {
    flexDirection: "row",
    backgroundColor: 'rgba(255, 61, 0, 0.1)',
    padding: 16,
    borderRadius: theme.borderRadius.md,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: theme.colors.accent,
  },
  logoutText: {
    color: theme.colors.accent,
    fontWeight: "bold",
    fontSize: 16,
  }
});