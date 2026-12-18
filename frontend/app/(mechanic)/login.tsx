import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, SafeAreaView } from "react-native";
import { router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiCall } from "../../services/api";
import { theme } from "../../theme";
import { Ionicons } from "@expo/vector-icons";

export default function MechanicLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    try {
      setLoading(true);
      const data = await apiCall("/users/login", "POST", { email, password });
      
      if (data.role !== "mechanic" && data.role !== "admin") {
        Alert.alert("Error", "Unauthorized: Mechanic access only");
        return;
      }
      
      await AsyncStorage.setItem("access_token", data.access_token);
      await AsyncStorage.setItem("user_role", String(data.role));
      if (data.user_id) {
        await AsyncStorage.setItem("user_id", String(data.user_id));
      }
      
      router.replace("/(mechanic)/mechanicDashboard" as any);
    } catch (error: any) {
      Alert.alert("Login Failed", error.message || "Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.formContainer}>
        <Ionicons name="build" size={60} color={theme.colors.primary} style={styles.icon} />
        <Text style={styles.title}>Mechanic Portal</Text>
        <Text style={styles.subtitle}>Sign in to view your jobs</Text>

        <TextInput
          style={styles.input}
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        
        <TextInput
          style={styles.input}
          placeholder="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Sign In</Text>}
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background, justifyContent: "center" },
  formContainer: { padding: 20, backgroundColor: theme.colors.surface, margin: 20, borderRadius: theme.borderRadius.md, ...theme.shadows.card },
  icon: { alignSelf: "center", marginBottom: 10 },
  title: { fontSize: 24, fontWeight: "bold", color: theme.colors.text, textAlign: "center", marginBottom: 5 },
  subtitle: { fontSize: 16, color: theme.colors.textMuted, textAlign: "center", marginBottom: 20 },
  input: { backgroundColor: theme.colors.background, borderWidth: 1, borderColor: theme.colors.border, padding: 15, borderRadius: theme.borderRadius.sm, marginBottom: 15, fontSize: 16 },
  button: { backgroundColor: theme.colors.primary, padding: 15, borderRadius: theme.borderRadius.md, alignItems: "center", marginTop: 10 },
  buttonText: { color: theme.colors.background, fontSize: 16, fontWeight: "bold" },
  backButton: { marginTop: 20, alignItems: "center" },
  backText: { color: theme.colors.primary, fontSize: 16 },
});
