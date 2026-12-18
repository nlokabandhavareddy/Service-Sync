import React, { useState, useEffect, useRef } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { launchFromCamera, launchFromLibrary } from "../services/imagePicker";
import {
  fetchMyProfileMobile,
  getMobileSession,
  updateMyProfileMobile,
} from "../services/supabase";
import { theme } from "../theme";

export default function EditProfileScreen() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [stateVal, setStateVal] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [profilePic, setProfilePic] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<string>("customer");
  const [initialLoading, setInitialLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);

  // PC / Browser live webcam capture state
  const [webcamModalOpen, setWebcamModalOpen] = useState(false);
  const [webcamError, setWebcamError] = useState<string | null>(null);
  const videoRef = useRef<any>(null);
  const streamRef = useRef<any>(null);

  const stopWebcamStream = () => {
    if (streamRef.current && typeof streamRef.current.getTracks === "function") {
      streamRef.current.getTracks().forEach((track: any) => track.stop());
    }
    streamRef.current = null;
  };

  useEffect(() => {
    if (!webcamModalOpen || Platform.OS !== "web") return;
    let cancelled = false;

    const startCamera = async () => {
      setWebcamError(null);
      try {
        const mediaDevices = (globalThis as any)?.navigator?.mediaDevices;
        if (!mediaDevices?.getUserMedia) {
          setWebcamError("Webcam access is unavailable in this browser. Use Choose from Files.");
          return;
        }
        const stream = await mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 640 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t: any) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play?.().catch(() => undefined);
        }
      } catch (err: any) {
        if (!cancelled) {
          setWebcamError(
            err?.message || "Could not access PC camera. Please allow camera permission."
          );
        }
      }
    };

    void startCamera();
    return () => {
      cancelled = true;
      stopWebcamStream();
    };
  }, [webcamModalOpen]);

  const goBackOneStep = () => {
    stopWebcamStream();
    if (router.canGoBack()) {
      router.back();
    } else if (userRole === "mechanic") {
      router.replace("/(mechanic)/mechanicDashboard?tab=profile" as any);
    } else if (userRole === "admin") {
      router.replace("/(admin)/adminDashboard?tab=settings" as any);
    } else {
      router.replace("/(tabs)/profile" as any);
    }
  };

  useEffect(() => {
    let active = true;
    const loadRegisteredProfile = async () => {
      try {
        const sess = await getMobileSession();
        if (!sess) {
          if (active) router.replace("/login" as any);
          return;
        }
        const { profile } = await fetchMyProfileMobile();
        const p = profile || sess.profile;
        if (!active) return;
        setUserRole(p.role || "customer");
        setName(p.full_name || "");
        setEmail(p.email || sess.user.email || "");
        setPhone(p.phone || "");
        setAddress(p.address || "");
        setCity(p.city || "");
        setStateVal(p.state || "");
        setPostalCode(p.postal_code || "");
        setProfilePic(p.avatar_url || null);
      } catch (error) {
        console.warn("Failed to load registered profile", error);
      } finally {
        if (active) setInitialLoading(false);
      }
    };
    void loadRegisteredProfile();
    return () => {
      active = false;
      stopWebcamStream();
    };
  }, []);

  const handleCameraOption = async () => {
    setPhotoModalOpen(false);
    if (Platform.OS === "web") {
      setWebcamModalOpen(true);
      return;
    }
    const asset = await launchFromCamera({ aspect: [1, 1], base64: true });
    if (asset) {
      setProfilePic(
        asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri
      );
    }
  };

  const handleCaptureFromWebcam = () => {
    const video = videoRef.current;
    if (!video || typeof document === "undefined") return;
    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, width, height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    setProfilePic(dataUrl);
    stopWebcamStream();
    setWebcamModalOpen(false);
  };

  const handleFilesOption = async () => {
    setPhotoModalOpen(false);
    const asset = await launchFromLibrary({ aspect: [1, 1], base64: true });
    if (asset) {
      setProfilePic(
        asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri
      );
    }
  };

  const handleDeletePhoto = () => {
    setPhotoModalOpen(false);
    setProfilePic(null);
  };

  const notifyError = (title: string, message: string) => {
    if (Platform.OS === "web") {
      window.alert(message);
    } else {
      Alert.alert(title, message);
    }
  };

  const handleSave = async () => {
    if (!name.trim()) {
      notifyError("Missing Name", "Please enter your full name.");
      return;
    }

    setSaving(true);
    try {
      const res = await updateMyProfileMobile({
        full_name: name,
        phone,
        address,
        city,
        state: stateVal,
        postal_code: postalCode,
        avatar_url: profilePic,
      });

      if (!res.ok) {
        notifyError("Update Failed", res.error || "Could not save profile changes.");
        return;
      }

      goBackOneStep();
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardView}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={goBackOneStep} style={styles.backButton}>
            <Ionicons name="arrow-back" size={22} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Edit Profile</Text>
          <View style={{ width: 40 }} />
        </View>

        {initialLoading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={styles.loadingText}>Loading your registered profile...</Text>
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator>
            <View style={styles.avatarContainer}>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setPhotoModalOpen(true)}
                style={styles.avatarPlaceholder}
              >
                {profilePic ? (
                  <Image source={{ uri: profilePic }} style={styles.avatarImage} />
                ) : (
                  <Ionicons name="person" size={48} color="#FFFFFF" />
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.changeAvatarBtn}
                onPress={() => setPhotoModalOpen(true)}
              >
                <Ionicons name="camera" size={16} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Full Name</Text>
              <View style={styles.inputContainer}>
                <Ionicons
                  name="person-outline"
                  size={20}
                  color={theme.colors.primary}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  value={name}
                  onChangeText={setName}
                  placeholder="Enter your full name"
                  placeholderTextColor={theme.colors.textMuted}
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Registered Email Address</Text>
              <View style={[styles.inputContainer, styles.readOnlyInputContainer]}>
                <Ionicons
                  name="mail-outline"
                  size={20}
                  color={theme.colors.textMuted}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={[styles.input, styles.readOnlyInput]}
                  value={email}
                  editable={false}
                  placeholder="Registered email"
                  placeholderTextColor={theme.colors.textMuted}
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Phone Number</Text>
              <View style={styles.inputContainer}>
                <Ionicons
                  name="call-outline"
                  size={20}
                  color={theme.colors.primary}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  placeholder="Enter your phone number"
                  placeholderTextColor={theme.colors.textMuted}
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Address</Text>
              <View style={styles.inputContainer}>
                <Ionicons
                  name="home-outline"
                  size={20}
                  color={theme.colors.primary}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  value={address}
                  onChangeText={setAddress}
                  placeholder="Street address"
                  placeholderTextColor={theme.colors.textMuted}
                />
              </View>
            </View>

            <View style={styles.rowGap}>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.label}>City</Text>
                <View style={styles.inputContainer}>
                  <TextInput
                    style={styles.input}
                    value={city}
                    onChangeText={setCity}
                    placeholder="City"
                    placeholderTextColor={theme.colors.textMuted}
                  />
                </View>
              </View>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.label}>State</Text>
                <View style={styles.inputContainer}>
                  <TextInput
                    style={styles.input}
                    value={stateVal}
                    onChangeText={setStateVal}
                    placeholder="State"
                    placeholderTextColor={theme.colors.textMuted}
                  />
                </View>
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Postal Code</Text>
              <View style={styles.inputContainer}>
                <Ionicons
                  name="pin-outline"
                  size={20}
                  color={theme.colors.primary}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  value={postalCode}
                  onChangeText={setPostalCode}
                  placeholder="Postal code"
                  placeholderTextColor={theme.colors.textMuted}
                />
              </View>
            </View>

            <TouchableOpacity
              style={[styles.saveButton, saving && styles.saveButtonDisabled]}
              onPress={() => void handleSave()}
              disabled={saving}
            >
              <Text style={styles.buttonText}>{saving ? "Saving..." : "Save Changes"}</Text>
            </TouchableOpacity>

            <View style={{ height: 40 }} />
          </ScrollView>
        )}
      </KeyboardAvoidingView>

      {/* Profile Picture 3-Option Picker */}
      <Modal visible={photoModalOpen} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Profile Picture Options</Text>

            <TouchableOpacity
              style={styles.modalOptionBtn}
              onPress={() => void handleCameraOption()}
            >
              <Ionicons name="camera-outline" size={20} color="#2563EB" />
              <Text style={styles.modalOptionText}>Camera</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modalOptionBtn}
              onPress={() => void handleFilesOption()}
            >
              <Ionicons name="images-outline" size={20} color="#2563EB" />
              <Text style={styles.modalOptionText}>Choose from Files</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modalOptionBtn, styles.modalDeleteBtn]}
              onPress={handleDeletePhoto}
            >
              <Ionicons name="trash-outline" size={20} color="#DC2626" />
              <Text style={styles.modalDeleteText}>Delete Profile Picture</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modalCancelBtn}
              onPress={() => setPhotoModalOpen(false)}
            >
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* PC / Web Webcam Capture Modal */}
      <Modal visible={webcamModalOpen} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { maxWidth: 460 }]}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <Text style={styles.modalTitle}>PC Camera Capture</Text>
              <TouchableOpacity
                onPress={() => {
                  stopWebcamStream();
                  setWebcamModalOpen(false);
                }}
              >
                <Ionicons name="close" size={22} color="#1E293B" />
              </TouchableOpacity>
            </View>

            {webcamError ? (
              <Text style={{ fontSize: 13, color: "#DC2626", paddingVertical: 12 }}>
                {webcamError}
              </Text>
            ) : Platform.OS === "web" ? (
              <View style={styles.webcamPreviewWrap}>
                {React.createElement("video", {
                  ref: videoRef,
                  autoPlay: true,
                  playsInline: true,
                  muted: true,
                  style: {
                    width: "100%",
                    height: 280,
                    borderRadius: 12,
                    objectFit: "cover",
                    backgroundColor: "#0F172A",
                  },
                })}
              </View>
            ) : null}

            <View style={{ flexDirection: "row", gap: 10 }}>
              <TouchableOpacity
                style={[styles.modalCancelBtn, { flex: 1, borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 10 }]}
                onPress={() => {
                  stopWebcamStream();
                  setWebcamModalOpen(false);
                }}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              {!webcamError && (
                <TouchableOpacity
                  style={[styles.saveButton, { flex: 1, marginTop: 0, height: 44 }]}
                  onPress={handleCaptureFromWebcam}
                >
                  <Text style={[styles.buttonText, { fontSize: 14 }]}>Capture Photo</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </Modal>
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "android" ? 20 : 12,
    paddingBottom: 14,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: theme.colors.text,
  },
  loadingWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    color: theme.colors.textMuted,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 10,
    maxWidth: 640,
    width: "100%",
    alignSelf: "center",
  },
  avatarContainer: {
    alignSelf: "center",
    marginBottom: 28,
    position: "relative",
  },
  avatarPlaceholder: {
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: theme.colors.primary,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "#DBEAFE",
    ...theme.shadows.primary,
    overflow: "hidden",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  changeAvatarBtn: {
    position: "absolute",
    bottom: 0,
    right: 0,
    backgroundColor: theme.colors.primary,
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  rowGap: {
    flexDirection: "row",
    gap: 12,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: theme.colors.text,
    marginBottom: 6,
    marginLeft: 2,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: 14,
    height: 52,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  readOnlyInputContainer: {
    backgroundColor: "#F1F5F9",
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: theme.colors.text,
  },
  readOnlyInput: {
    color: theme.colors.textMuted,
  },
  saveButton: {
    backgroundColor: "#2563EB",
    height: 54,
    borderRadius: theme.borderRadius.md,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 12,
    ...theme.shadows.primary,
  },
  saveButtonDisabled: {
    opacity: 0.65,
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 16,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalCard: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 18,
    gap: 10,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1E293B",
    marginBottom: 4,
  },
  modalOptionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },
  modalOptionText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1E293B",
  },
  modalDeleteBtn: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
  },
  modalDeleteText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#DC2626",
  },
  modalCancelBtn: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    marginTop: 2,
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#64748B",
  },
  webcamPreviewWrap: {
    width: "100%",
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#0F172A",
  },
});
