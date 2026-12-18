import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView, StatusBar, Platform, Alert, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { safeGoBack } from "../services/navigation";
import { theme } from "../theme";
import { apiCall } from "../services/api";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function ChangePasswordScreen() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      if (Platform.OS === 'web') window.alert("Please fill in all fields.");
      else Alert.alert("Error", "Please fill in all fields.");
      return;
    }

    if (newPassword !== confirmPassword) {
      if (Platform.OS === 'web') window.alert("New passwords do not match.");
      else Alert.alert("Error", "New passwords do not match.");
      return;
    }

    if (newPassword.length < 6) {
      if (Platform.OS === 'web') window.alert("New password must be at least 6 characters.");
      else Alert.alert("Error", "New password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      const token = await AsyncStorage.getItem("access_token");
      await apiCall("/users/password", "PUT", {
        current_password: currentPassword,
        new_password: newPassword,
      }, token);

      if (Platform.OS === 'web') {
        window.alert("Password changed successfully!");
      } else {
        Alert.alert("Success", "Your password has been updated.");
      }
      safeGoBack("/(tabs)/profile");
    } catch (e: any) {
      const errorMsg = e.message || "Failed to change password.";
      if (Platform.OS === 'web') window.alert(errorMsg);
      else Alert.alert("Error", errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => safeGoBack("/(tabs)/profile")} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Change Password</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.container}>
        <Text style={styles.description}>
          Your password must be at least 6 characters and should include a combination of numbers, letters, and special characters.
        </Text>

        <View style={styles.inputContainer}>
          <View style={styles.inputIcon}>
            <Ionicons name="lock-closed-outline" size={20} color={theme.colors.primary} />
          </View>
          <TextInput
            style={styles.input}
            placeholder="Current Password"
            placeholderTextColor={theme.colors.textMuted}
            secureTextEntry={!showCurrentPassword}
            value={currentPassword}
            onChangeText={setCurrentPassword}
          />
          <TouchableOpacity onPress={() => setShowCurrentPassword(!showCurrentPassword)} style={styles.eyeIcon}>
            <Ionicons name={showCurrentPassword ? "eye-outline" : "eye-off-outline"} size={20} color={theme.colors.textMuted} />
          </TouchableOpacity>
        </View>

        <View style={styles.inputContainer}>
          <View style={styles.inputIcon}>
            <Ionicons name="lock-open-outline" size={20} color={theme.colors.primary} />
          </View>
          <TextInput
            style={styles.input}
            placeholder="New Password"
            placeholderTextColor={theme.colors.textMuted}
            secureTextEntry={!showNewPassword}
            value={newPassword}
            onChangeText={setNewPassword}
          />
          <TouchableOpacity onPress={() => setShowNewPassword(!showNewPassword)} style={styles.eyeIcon}>
            <Ionicons name={showNewPassword ? "eye-outline" : "eye-off-outline"} size={20} color={theme.colors.textMuted} />
          </TouchableOpacity>
        </View>

        <View style={styles.inputContainer}>
          <View style={styles.inputIcon}>
            <Ionicons name="checkmark-circle-outline" size={20} color={theme.colors.primary} />
          </View>
          <TextInput
            style={styles.input}
            placeholder="Confirm New Password"
            placeholderTextColor={theme.colors.textMuted}
            secureTextEntry={!showNewPassword}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
          />
        </View>

        <TouchableOpacity 
          style={styles.saveButton} 
          onPress={handleChangePassword}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={theme.colors.background} />
          ) : (
            <Text style={styles.saveButtonText}>Update Password</Text>
          )}
        </TouchableOpacity>
      </View>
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
    paddingTop: 10,
  },
  description: {
    color: theme.colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 25,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 15,
    height: 55,
  },
  inputIcon: {
    paddingHorizontal: 15,
  },
  input: {
    flex: 1,
    color: theme.colors.text,
    fontSize: 16,
    height: "100%",
  },
  eyeIcon: {
    paddingHorizontal: 15,
    height: "100%",
    justifyContent: "center",
  },
  saveButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    height: 55,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 20,
    ...theme.shadows.card,
  },
  saveButtonText: {
    color: theme.colors.background,
    fontSize: 16,
    fontWeight: "bold",
  },
});
