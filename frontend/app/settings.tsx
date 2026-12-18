import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Switch,
  SafeAreaView,
  StatusBar,
  Platform,
  ScrollView,
  Alert
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../theme";
import { router } from "expo-router";
import { safeGoBack } from "../services/navigation";
import Constants from "expo-constants";

export default function SettingsScreen() {
  const [darkMode, setDarkMode] = useState(true); // Since app is midnight neon, default true
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  const handlePress = (action: string) => {
    if (action === "Change Password") {
      router.push("/change-password");
    } else if (action === "Payment Methods") {
      router.push("/payment-methods");
    } else if (action === "Privacy Policy") {
      router.push("/privacy-policy");
    } else {
      if (Platform.OS === 'web') {
        window.alert(`${action} pressed`);
      } else {
        Alert.alert("Coming Soon", `${action} is not yet implemented.`);
      }
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => safeGoBack("/(tabs)/profile")} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Preferences</Text>
          
          <View style={styles.card}>
            <View style={styles.row}>
              <View style={styles.rowLeft}>
                <View style={styles.iconContainer}>
                  <Ionicons name="moon-outline" size={20} color={theme.colors.primary} />
                </View>
                <Text style={styles.itemText}>Dark Mode</Text>
              </View>
              <Switch
                value={darkMode}
                onValueChange={setDarkMode}
                trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                thumbColor={theme.colors.background}
              />
            </View>

            <View style={styles.divider} />

            <View style={styles.row}>
              <View style={styles.rowLeft}>
                <View style={styles.iconContainer}>
                  <Ionicons name="notifications-outline" size={20} color={theme.colors.primary} />
                </View>
                <Text style={styles.itemText}>Push Notifications</Text>
              </View>
              <Switch
                value={notificationsEnabled}
                onValueChange={setNotificationsEnabled}
                trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                thumbColor={theme.colors.background}
              />
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          
          <View style={styles.card}>
            <TouchableOpacity style={styles.row} onPress={() => handlePress("Change Password")}>
              <View style={styles.rowLeft}>
                <View style={styles.iconContainer}>
                  <Ionicons name="lock-closed-outline" size={20} color={theme.colors.primary} />
                </View>
                <Text style={styles.itemText}>Change Password</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={theme.colors.textMuted} />
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity style={styles.row} onPress={() => handlePress("Payment Methods")}>
              <View style={styles.rowLeft}>
                <View style={styles.iconContainer}>
                  <Ionicons name="card-outline" size={20} color={theme.colors.primary} />
                </View>
                <Text style={styles.itemText}>Payment Methods</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={theme.colors.textMuted} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          
          <View style={styles.card}>
            <TouchableOpacity style={styles.row} onPress={() => handlePress("Privacy Policy")}>
              <View style={styles.rowLeft}>
                <View style={styles.iconContainer}>
                  <Ionicons name="shield-checkmark-outline" size={20} color={theme.colors.primary} />
                </View>
                <Text style={styles.itemText}>Privacy Policy</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={theme.colors.textMuted} />
            </TouchableOpacity>

            <View style={styles.divider} />

            <View style={styles.row}>
              <View style={styles.rowLeft}>
                <View style={styles.iconContainer}>
                  <Ionicons name="information-circle-outline" size={20} color={theme.colors.primary} />
                </View>
                <Text style={styles.itemText}>App Version</Text>
              </View>
              <Text style={styles.versionText}>{Constants.expoConfig?.version || "1.0.0"}</Text>
            </View>
          </View>
        </View>

        <TouchableOpacity 
          style={styles.logoutButton} 
          onPress={() => {
            // Usually this would clear context/storage, then go to login
            router.replace("/");
          }}
        >
          <Ionicons name="log-out-outline" size={20} color={theme.colors.accent} style={{ marginRight: 8 }} />
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>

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
  section: {
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: theme.colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 10,
    marginLeft: 5,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
    ...theme.shadows.card,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: 'rgba(0, 168, 255, 0.1)', // Light primary color
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  itemText: {
    fontSize: 16,
    color: theme.colors.text,
    fontWeight: '500',
  },
  versionText: {
    fontSize: 16,
    color: theme.colors.textMuted,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginLeft: 60, // Align with text
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surface,
    padding: 16,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginTop: 10,
  },
  logoutText: {
    color: theme.colors.accent,
    fontSize: 16,
    fontWeight: 'bold',
  },
});