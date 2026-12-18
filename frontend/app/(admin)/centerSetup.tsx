import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity, TextInput, SafeAreaView, Platform, StatusBar, Alert, ActivityIndicator, useWindowDimensions, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { theme } from "../../theme";
import { apiCall } from "../../services/api";

export default function CenterSetupScreen() {
  const [centerId, setCenterId] = useState<number | null>(null);
  const [centerName, setCenterName] = useState("");
  const [address, setAddress] = useState("");
  const [capacity, setCapacity] = useState("");
  const [loading, setLoading] = useState(false);
  const { width } = useWindowDimensions();
  const isLargeScreen = width > 768;

  useEffect(() => {
    fetchCenter();
  }, []);

  const fetchCenter = async () => {
    try {
      setLoading(true);
      const data = await apiCall("/service-centers/", "GET");
      if (data && data.length > 0) {
        const center = data[0];
        setCenterId(center.id);
        setCenterName(center.name);
        setAddress(center.address);
        setCapacity(center.capacity?.toString() || "");
      }
    } catch (e: any) {
      console.log(e);
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    try {
      setLoading(true);
      const payload = {
        name: centerName,
        address: address,
        capacity: parseInt(capacity) || 0,
        latitude: 0,
        longitude: 0,
        contact_phone: ""
      };
      
      if (centerId) {
        await apiCall(`/service-centers/${centerId}`, "PUT", payload);
      } else {
        await apiCall("/service-centers/", "POST", payload);
      }
      
      if (Platform.OS === 'web') {
        window.alert("Service Center settings saved.");
      } else {
        Alert.alert("Success", "Service Center settings saved.", [{ text: "OK", onPress: () => router.back() }]);
      }
    } catch (e: any) {
      if (Platform.OS === 'web') {
        window.alert(e.message || "Failed to save settings");
      } else {
        Alert.alert("Error", e.message || "Failed to save settings");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle={isLargeScreen ? "dark-content" : "light-content"} />
      
      {!isLargeScreen && (
        <View style={styles.headerMobile}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitleMobile}>Center Setup</Text>
          <View style={{ width: 24 }} />
        </View>
      )}

      <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        {isLargeScreen && (
          <View style={styles.headerWeb}>
            <Text style={styles.headerTitleWeb}>Service Center Configuration</Text>
            <Text style={styles.headerSubtitleWeb}>Manage your location details and capacity</Text>
          </View>
        )}

        <View style={[styles.formContainer, isLargeScreen && styles.formContainerWeb]}>
          <View style={styles.formSection}>
            <View style={styles.sectionHeader}>
              <Ionicons name="business-outline" size={20} color={theme.colors.primary} />
              <Text style={styles.sectionTitle}>Basic Information</Text>
            </View>
            
            <Text style={styles.label}>Center Name</Text>
            <TextInput 
              style={styles.input} 
              value={centerName} 
              onChangeText={setCenterName} 
              placeholder="e.g. Downtown Auto Repair"
              placeholderTextColor={theme.colors.textMuted}
            />
            
            <Text style={styles.label}>Address</Text>
            <TextInput 
              style={[styles.input, { height: 100 }]} 
              value={address} 
              onChangeText={setAddress} 
              placeholder="Full street address"
              placeholderTextColor={theme.colors.textMuted}
              multiline
              textAlignVertical="top"
            />
          </View>

          <View style={styles.formSection}>
            <View style={styles.sectionHeader}>
              <Ionicons name="options-outline" size={20} color={theme.colors.primary} />
              <Text style={styles.sectionTitle}>Operations</Text>
            </View>

            <Text style={styles.label}>Daily Capacity (Cars)</Text>
            <TextInput 
              style={styles.input} 
              value={capacity} 
              onChangeText={setCapacity} 
              keyboardType="numeric" 
              placeholder="e.g. 15"
              placeholderTextColor={theme.colors.textMuted}
            />
          </View>

          <TouchableOpacity 
            style={[styles.button, loading && { opacity: 0.7 }]} 
            onPress={saveSettings}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="save-outline" size={20} color="#fff" style={{ marginRight: 8 }} />
                <Text style={styles.buttonText}>Save Configuration</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { 
    flex: 1, 
    backgroundColor: theme.colors.background 
  },
  headerMobile: {
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between',
    padding: 20, 
    paddingTop: Platform.OS === 'android' ? 20 : 10,
    backgroundColor: theme.colors.surface, 
    borderBottomWidth: 1, 
    borderBottomColor: theme.colors.border
  },
  backButton: { padding: 5 },
  headerTitleMobile: { fontSize: 20, fontWeight: 'bold', color: theme.colors.text },
  headerWeb: {
    paddingHorizontal: 32,
    paddingVertical: 24,
    backgroundColor: theme.colors.background,
  },
  headerTitleWeb: {
    fontSize: 28,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 8,
  },
  headerSubtitleWeb: {
    fontSize: 16,
    color: theme.colors.textMuted,
  },
  container: { 
    flex: 1, 
  },
  formContainer: {
    padding: 20,
  },
  formContainerWeb: {
    paddingHorizontal: 32,
    maxWidth: 800,
  },
  formSection: {
    backgroundColor: theme.colors.surface,
    padding: 24,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 24,
    ...theme.shadows.card,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginLeft: 10,
  },
  label: { 
    fontSize: 14, 
    fontWeight: 'bold', 
    color: theme.colors.textMuted, 
    marginBottom: 8, 
    marginTop: 4,
    textTransform: 'uppercase',
  },
  input: {
    backgroundColor: theme.colors.background, 
    borderWidth: 1, 
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md, 
    padding: 15, 
    fontSize: 16, 
    color: theme.colors.text,
    marginBottom: 16,
  },
  button: {
    flexDirection: 'row',
    backgroundColor: theme.colors.primary, 
    padding: 18, 
    borderRadius: theme.borderRadius.md,
    alignItems: "center",
    justifyContent: "center",
    ...theme.shadows.primary,
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: "bold" }
});
