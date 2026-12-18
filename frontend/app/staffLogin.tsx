import React, { useState } from "react";
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  Alert, 
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
  SafeAreaView,
  StatusBar
} from "react-native";
import { router } from "expo-router";
import { apiCall } from "../services/api";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from "@expo/vector-icons";

const { width, height } = Dimensions.get("window");

export default function StaffLoginScreen() {
  const [employeeId, setEmployeeId] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!employeeId || !password) {
      Alert.alert("Missing Fields", "Please enter both Employee ID and password.");
      return;
    }

    try {
      setLoading(true);
      // Assuming employeeId acts as username/email for the backend
      const data = await apiCall("/users/login", "POST", { email: employeeId, password });

      if (!data?.access_token) {
        throw new Error("No token received from the server.");
      }

      await AsyncStorage.setItem("access_token", data.access_token);
      await AsyncStorage.setItem("user_role", String(data.role || "mechanic"));
      if (data.user_id) {
        await AsyncStorage.setItem("user_id", String(data.user_id));
      }

      const role = String(data.role || "mechanic").toLowerCase();
      
      if (role === "admin") {
        router.replace("/(admin)/adminDashboard");
      } else {
        router.replace("/mechanicDashboard");
      }
    } catch (error: any) {
      if (Platform.OS === 'web') {
        window.alert(error.message || "Invalid credentials");
      } else {
        Alert.alert("Login Failed", error.message || "Invalid credentials");
      }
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
        <View style={styles.topSection}>
          <Ionicons name="build" size={48} color="#fff" style={styles.wrenchIcon} />
          <Text style={styles.brandTitle}>ServiceSync staff</Text>
          <Text style={styles.tagline}>Auto Masters · Chennai</Text>
        </View>

        <View style={styles.bottomSection}>
          <View style={styles.formContainer}>
            <Text style={styles.label}>Employee ID</Text>
            <View style={styles.inputContainer}>
              <TextInput
                placeholder="EMP-1042"
                placeholderTextColor="#A0A0A0"
                style={styles.input}
                autoCapitalize="none"
                value={employeeId}
                onChangeText={setEmployeeId}
              />
            </View>

            <Text style={styles.label}>Password</Text>
            <View style={styles.inputContainer}>
              <TextInput
                placeholder="••••••••"
                placeholderTextColor="#A0A0A0"
                secureTextEntry
                style={styles.input}
                value={password}
                onChangeText={setPassword}
              />
            </View>

            <TouchableOpacity
              style={styles.loginButton}
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Sign in</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.backArrowButton}
              onPress={() => router.back()}
            >
              <Ionicons name="arrow-down" size={24} color="#333" />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111',
  },
  keyboardView: {
    flex: 1,
  },
  topSection: {
    flex: 0.45,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: '#111',
  },
  wrenchIcon: {
    marginBottom: 20,
    transform: [{ rotate: '45deg' }],
  },
  brandTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: '#fff',
  },
  tagline: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
    fontWeight: "500",
  },
  bottomSection: {
    flex: 0.55,
    backgroundColor: '#fff',
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    paddingHorizontal: 24,
    paddingTop: 40,
  },
  formContainer: {
    flex: 1,
  },
  label: {
    fontSize: 14,
    color: '#444',
    marginBottom: 8,
    fontWeight: "600",
  },
  inputContainer: {
    backgroundColor: '#fff',
    borderRadius: 8,
    marginBottom: 20,
    paddingHorizontal: 15,
    height: 50,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
  loginButton: {
    backgroundColor: '#111',
    height: 50,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 10,
  },
  buttonText: {
    color: '#fff',
    fontWeight: "bold",
    fontSize: 16,
  },
  backArrowButton: {
    alignSelf: 'center',
    marginTop: 20,
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#eee',
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 40 : 20,
  }
});
