import React, { useState } from "react";
import {
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Image,
  View,
  SafeAreaView,
  StatusBar,
  Platform
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { pickImageWithSourceChoice } from '../services/imagePicker';
import { apiCall, apiUpload } from "../services/api";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../theme";

export default function Vehicle() {
  const params = useLocalSearchParams();
  const editMode = params.edit === 'true';
  const vehicleId = params.id as string;

  const [make, setMake] = useState((params.make as string) || "");
  const [model, setModel] = useState((params.model as string) || "");
  const [year, setYear] = useState((params.year as string) || "");
  const [licensePlate, setLicensePlate] = useState((params.license_plate as string) || "");
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const pickImage = async () => {
    const picked = await pickImageWithSourceChoice({ aspect: [4, 3] });
    if (picked) {
      setImage(picked.uri);
    }
  };

  const saveVehicle = async () => {
    if (!make || !model || !year || !licensePlate) {
      Alert.alert("Missing Fields", "Please fill all fields.");
      return;
    }

    try {
      setLoading(true);

      let savedVehicle;
      if (editMode && vehicleId) {
        savedVehicle = await apiCall(`/vehicles/${vehicleId}`, "PUT", {
          make,
          model,
          year: parseInt(year) || new Date().getFullYear(),
          license_plate: licensePlate,
        });
      } else {
        savedVehicle = await apiCall("/vehicles/", "POST", {
          make,
          model,
          year: parseInt(year) || new Date().getFullYear(),
          license_plate: licensePlate,
        });
      }

      try {
        if (image) {
          const formData = new FormData();
          const filename = image.split('/').pop() || 'upload.jpg';
          const match = /\.(\w+)$/.exec(filename);
          const type = match ? `image/${match[1]}` : `image`;

          if (Platform.OS === 'web') {
            const res = await fetch(image);
            const blob = await res.blob();
            formData.append('file', blob, filename);
          } else {
            formData.append('file', { uri: image, name: filename, type } as any);
          }

          await apiUpload(`/vehicles/${savedVehicle.id}/image`, formData);
        }
      } catch (imgError) {
        console.warn("Failed to upload image", imgError);
        // Don't fail the whole save process if image upload fails
      }

      Alert.alert("Success", editMode ? "Vehicle Updated Successfully!" : "Vehicle Added Successfully!", [
        { text: "OK", onPress: () => router.back() }
      ]);
    } catch (error: any) {
      Alert.alert("Error", error.message || "Failed to save vehicle");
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
        <Text style={styles.headerTitle}>{editMode ? 'Edit Vehicle' : 'Add Vehicle'}</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>

        <View style={styles.formContainer}>
          <Text style={styles.sectionLabel}>Vehicle Details</Text>

          <View style={styles.inputContainer}>
            <Ionicons name="car-outline" size={20} color={theme.colors.primary} style={styles.inputIcon} />
            <TextInput
              placeholder="Make (e.g. Toyota)"
              placeholderTextColor={theme.colors.textMuted}
              style={styles.input}
              value={make}
              onChangeText={setMake}
            />
          </View>

          <View style={styles.inputContainer}>
            <Ionicons name="build-outline" size={20} color={theme.colors.primary} style={styles.inputIcon} />
            <TextInput
              placeholder="Model (e.g. Corolla)"
              placeholderTextColor={theme.colors.textMuted}
              style={styles.input}
              value={model}
              onChangeText={setModel}
            />
          </View>

          <View style={styles.row}>
            <View style={[styles.inputContainer, { flex: 1, marginRight: 10 }]}>
              <Ionicons name="calendar-outline" size={20} color={theme.colors.primary} style={styles.inputIcon} />
              <TextInput
                placeholder="Year"
                placeholderTextColor={theme.colors.textMuted}
                style={styles.input}
                keyboardType="numeric"
                value={year}
                onChangeText={setYear}
              />
            </View>

            <View style={[styles.inputContainer, { flex: 1 }]}>
              <Ionicons name="id-card-outline" size={20} color={theme.colors.primary} style={styles.inputIcon} />
              <TextInput
                placeholder="License Plate"
                placeholderTextColor={theme.colors.textMuted}
                style={styles.input}
                autoCapitalize="characters"
                value={licensePlate}
                onChangeText={setLicensePlate}
              />
            </View>
          </View>

          <Text style={[styles.sectionLabel, { marginTop: 10 }]}>Vehicle Photo</Text>
          <TouchableOpacity style={styles.imageUploadBox} onPress={pickImage} activeOpacity={0.8}>
            {image ? (
              <Image source={{ uri: image }} style={styles.previewImage} />
            ) : (
              <View style={styles.placeholderContainer}>
                <Ionicons name="camera-outline" size={40} color={theme.colors.textMuted} />
                <Text style={styles.imageButtonText}>Tap to upload photo</Text>
              </View>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.button}
            onPress={saveVehicle}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={theme.colors.background} />
            ) : (
              <Text style={styles.buttonText}>Save Vehicle</Text>
            )}
          </TouchableOpacity>
        </View>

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
  formContainer: {
    marginTop: 10,
  },
  sectionLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: theme.colors.text,
    marginBottom: 15,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    marginBottom: 15,
    paddingHorizontal: 15,
    height: 60,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: theme.colors.text,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  imageUploadBox: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderStyle: 'dashed',
    borderRadius: theme.borderRadius.md,
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 30,
    overflow: 'hidden',
  },
  placeholderContainer: {
    alignItems: 'center',
  },
  imageButtonText: {
    marginTop: 10,
    color: theme.colors.textMuted,
    fontSize: 16,
    fontWeight: '500',
  },
  previewImage: {
    width: "100%",
    height: "100%",
    resizeMode: 'cover',
  },
  button: {
    backgroundColor: theme.colors.primary,
    padding: 18,
    borderRadius: theme.borderRadius.md,
    alignItems: "center",
    ...theme.shadows.primary,
  },
  buttonText: {
    color: theme.colors.background,
    fontSize: 18,
    fontWeight: "bold",
    letterSpacing: 0.5,
  },
});