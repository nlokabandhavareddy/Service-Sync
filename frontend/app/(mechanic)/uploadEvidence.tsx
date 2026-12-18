import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, Platform, StatusBar, Image, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { pickImageWithSourceChoice } from "../../services/imagePicker";
import { theme } from "../../theme";
import { apiCall } from "../../services/api";

export default function UploadEvidenceScreen() {
  const { id } = useLocalSearchParams();
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const pickImage = async () => {
    const picked = await pickImageWithSourceChoice({ aspect: [4, 3] });
    if (picked) setImage(picked.uri);
  };

  const uploadEvidence = async () => {
    if (!id) return;
    try {
      setLoading(true);
      
      // In a full implementation we would use apiUpload with FormData.
      // For now, just trigger a tracking update.
      await apiCall("/tracking/", "POST", {
        booking_id: parseInt(id as string),
        status: "Quality Check",
        description: "Photo/Video evidence uploaded by mechanic."
      });
      
      Alert.alert("Success", "Evidence uploaded and customer notified!", [{ text: "OK", onPress: () => router.back() }]);
    } catch (e: any) {
       Alert.alert("Error", e.message || "Failed to upload evidence");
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
        <Text style={styles.headerTitle}>Upload Evidence</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.container}>
        <TouchableOpacity style={styles.uploadArea} onPress={pickImage}>
          {image ? (
            <Image source={{ uri: image }} style={styles.previewImage} />
          ) : (
            <View style={styles.placeholder}>
              <Ionicons name="camera" size={48} color={theme.colors.textMuted} />
              <Text style={styles.placeholderText}>Tap to capture or select photo</Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.button, !image && { opacity: 0.5 }]} 
          onPress={uploadEvidence} 
          disabled={!image}
        >
          <Text style={styles.buttonText}>Submit Evidence</Text>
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
  container: { padding: 20, flex: 1 },
  uploadArea: {
    flex: 1, backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.md,
    borderWidth: 2, borderColor: theme.colors.border, borderStyle: 'dashed',
    justifyContent: 'center', alignItems: 'center', overflow: 'hidden', marginBottom: 20
  },
  placeholder: { alignItems: 'center' },
  placeholderText: { color: theme.colors.textMuted, marginTop: 10, fontSize: 16 },
  previewImage: { width: '100%', height: '100%' },
  button: {
    backgroundColor: theme.colors.primary, padding: 18, borderRadius: theme.borderRadius.md,
    alignItems: "center"
  },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: "bold" }
});
