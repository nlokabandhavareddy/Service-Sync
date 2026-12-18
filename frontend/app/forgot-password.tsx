import React, { useState } from "react";
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  SafeAreaView,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  Alert
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { safeGoBack } from "../services/navigation";
import { theme } from "../theme";
import { apiCall } from "../services/api";

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const [step, setStep] = useState(1);
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const handleSendOtp = async () => {
    if (!email) {
      Alert.alert("Error", "Please enter your email.");
      return;
    }

    setLoading(true);
    try {
      const response = await apiCall("/users/forgot-password", "POST", { email });
      setStep(2);
      if (response.demo_otp) {
        Alert.alert("Email Sent!", `(Demo Mode) Your OTP is: ${response.demo_otp}`);
      } else {
        Alert.alert("Email Sent", "If an account exists, an OTP has been sent to your email.");
      }
    } catch (error: any) {
      Alert.alert("Error", error.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    if (!otp || !newPassword) {
      Alert.alert("Error", "Please enter the OTP and a new password.");
      return;
    }

    setLoading(true);
    try {
      await apiCall("/users/reset-password", "POST", { 
        email, 
        otp, 
        new_password: newPassword 
      });
      Alert.alert("Success", "Password reset successfully!", [
        { text: "Login", onPress: () => safeGoBack("/select-role") }
      ]);
    } catch (error: any) {
      Alert.alert("Error", error.message || "Invalid OTP");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView 
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardView}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => safeGoBack("/select-role")} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          <View style={styles.iconContainer}>
            <Ionicons name="lock-closed" size={60} color={theme.colors.primary} />
          </View>
          
          <Text style={styles.title}>{step === 1 ? "Forgot Password?" : "Reset Password"}</Text>
          <Text style={styles.subtitle}>
            {step === 1 
              ? "Enter your email or phone number and we'll send you an OTP to reset your password."
              : "Enter the OTP sent to your email or phone and your new password."}
          </Text>

          {step === 1 ? (
            <View style={styles.inputContainer}>
              <Ionicons name="mail-outline" size={20} color={theme.colors.primary} style={styles.inputIcon} />
              <TextInput
                placeholder="Email or Phone Number"
                placeholderTextColor={theme.colors.textMuted}
                style={styles.input}
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
              />
            </View>
          ) : (
            <>
              <View style={styles.inputContainer}>
                <Ionicons name="key-outline" size={20} color={theme.colors.primary} style={styles.inputIcon} />
                <TextInput
                  placeholder="Enter 4-digit OTP"
                  placeholderTextColor={theme.colors.textMuted}
                  style={styles.input}
                  keyboardType="numeric"
                  value={otp}
                  onChangeText={setOtp}
                  maxLength={4}
                />
              </View>
              <View style={styles.inputContainer}>
                <Ionicons name="lock-closed-outline" size={20} color={theme.colors.primary} style={styles.inputIcon} />
                <TextInput
                  placeholder="New Password"
                  placeholderTextColor={theme.colors.textMuted}
                  style={styles.input}
                  secureTextEntry
                  value={newPassword}
                  onChangeText={setNewPassword}
                />
              </View>
            </>
          )}

          <TouchableOpacity
            style={styles.resetButton}
            onPress={step === 1 ? handleSendOtp : handleReset}
            disabled={loading}
          >
            <Text style={styles.buttonText}>
              {loading ? "Processing..." : (step === 1 ? "Send OTP" : "Reset Password")}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  keyboardView: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 20 : 10,
    paddingBottom: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  content: {
    flex: 1,
    paddingHorizontal: 30,
    paddingTop: 20,
  },
  iconContainer: {
    width: 100,
    height: 100,
    backgroundColor: 'rgba(0, 168, 255, 0.1)',
    borderRadius: 50,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 30,
    alignSelf: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0, 168, 255, 0.3)',
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: theme.colors.text,
    marginBottom: 15,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    color: theme.colors.textMuted,
    textAlign: 'center',
    marginBottom: 40,
    lineHeight: 22,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    marginBottom: 30,
    paddingHorizontal: 15,
    height: 60,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: theme.colors.text,
  },
  resetButton: {
    backgroundColor: theme.colors.primary,
    height: 60,
    borderRadius: theme.borderRadius.md,
    justifyContent: "center",
    alignItems: "center",
    ...theme.shadows.primary,
  },
  buttonText: {
    color: theme.colors.background,
    fontWeight: "bold",
    fontSize: 18,
  },
});
