import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, TextInput, SafeAreaView, Platform, StatusBar, Alert, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { theme } from "../../theme";
import { apiCall } from "../../services/api";

export default function AddPartsScreen() {
  const { id } = useLocalSearchParams();
  const [partName, setPartName] = useState("");
  const [cost, setCost] = useState("");
  const [loading, setLoading] = useState(false);

  const submitCost = async () => {
    if (!id) return;
    try {
      setLoading(true);
      await apiCall("/approvals/", "POST", {
        booking_id: parseInt(id as string),
        title: partName,
        description: `Additional part: ${partName}`,
        cost: parseFloat(cost)
      });
      
      if (Platform.OS === 'web') {
        window.alert("Approval Requested: The customer has been notified to approve this additional cost.");
        router.back();
      } else {
        Alert.alert("Approval Requested", "The customer has been notified to approve this additional cost.", [
          { text: "OK", onPress: () => router.back() }
        ]);
      }
    } catch (e: any) {
      if (Platform.OS === 'web') {
        window.alert(e.message || "Failed to request approval");
      } else {
        Alert.alert("Error", e.message || "Failed to request approval");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Add Parts & Cost</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.container}>
        <Text style={styles.label}>Part Name</Text>
        <TextInput 
          style={styles.input} 
          placeholder="e.g. Brake Pads" 
          placeholderTextColor={theme.colors.textMuted}
          value={partName} 
          onChangeText={setPartName} 
        />
        
        <Text style={styles.label}>Estimated Cost ($)</Text>
        <TextInput 
          style={styles.input} 
          placeholder="e.g. 150" 
          placeholderTextColor={theme.colors.textMuted}
          value={cost} 
          onChangeText={setCost} 
          keyboardType="numeric" 
        />

        <TouchableOpacity 
          style={[styles.button, (!partName || !cost || loading) && { opacity: 0.5 }]} 
          onPress={submitCost}
          disabled={!partName || !cost || loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Request Approval from Customer</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: theme.colors.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: 20, paddingTop: Platform.OS === 'android' ? 20 : 10,
    backgroundColor: theme.colors.surface, borderBottomWidth: 1, borderBottomColor: theme.colors.border
  },
  backButton: { padding: 5 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: theme.colors.text },
  container: { padding: 20 },
  label: { fontSize: 16, fontWeight: 'bold', color: theme.colors.text, marginBottom: 8, marginTop: 15 },
  input: {
    backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md, padding: 15, fontSize: 16, color: theme.colors.text
  },
  button: {
    backgroundColor: theme.colors.primary, padding: 18, borderRadius: theme.borderRadius.md,
    alignItems: "center", marginTop: 30
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: "bold" }
});
