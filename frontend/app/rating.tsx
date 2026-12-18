import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  ScrollView,
  SafeAreaView,
  StatusBar,
  Platform,
  KeyboardAvoidingView,
  Keyboard
} from "react-native";
import { apiCall } from "../services/api";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../theme";

export default function RatingScreen() {
  const [bookingId, setBookingId] = useState("");
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchLatestBooking = async () => {
      try {
        const bookings = await apiCall("/bookings/", "GET");
        if (bookings && bookings.length > 0) {
          setBookingId(bookings[0].id.toString());
        }
      } catch (err) {
        // silently ignore
      }
    };
    fetchLatestBooking();
  }, []);

  const submitReview = async () => {
    if (!bookingId || rating === 0) {
      if (Platform.OS === 'web') {
        window.alert("Please enter Booking ID and select a rating.");
      } else {
        Alert.alert("Error", "Please enter Booking ID and select a rating.");
      }
      return;
    }

    Keyboard.dismiss();

    try {
      setLoading(true);
      await apiCall("/reviews/", "POST", {
        booking_id: parseInt(bookingId),
        rating: rating,
        comment: feedback,
      });

      if (Platform.OS === 'web') {
        window.alert("Your review has been submitted successfully.");
        setBookingId("");
        setRating(0);
        setFeedback("");
      } else {
        Alert.alert(
          "Thank You!",
          "Your review has been submitted successfully.",
          [{ text: "OK", onPress: () => router.back() }]
        );
      }
    } catch (error: any) {
      if (Platform.OS === 'web') {
        window.alert(error.message || "Failed to submit review");
      } else {
        Alert.alert("Error", error.message || "Failed to submit review");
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
        <Text style={styles.headerTitle}>Rate Service</Text>
        <View style={{ width: 24 }} />
      </View>

      <KeyboardAvoidingView 
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          
          <View style={styles.headerSection}>
            <Ionicons name="star" size={60} color={theme.colors.primary} />
            <Text style={styles.title}>How did we do?</Text>
            <Text style={styles.subtitle}>We would love to hear your feedback!</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Booking ID</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="pricetag-outline" size={20} color={theme.colors.primary} style={styles.inputIcon} />
              <TextInput
                style={styles.inputField}
                placeholder="Booking ID (e.g. 123)"
                placeholderTextColor={theme.colors.textMuted}
                value={bookingId}
                onChangeText={setBookingId}
                keyboardType="numeric"
              />
            </View>

            <Text style={styles.label}>Tap to rate</Text>
            <View style={styles.starContainer}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity
                  key={star}
                  onPress={() => setRating(star)}
                  activeOpacity={0.7}
                  style={styles.starButton}
                >
                  <Ionicons 
                    name={rating >= star ? "star" : "star-outline"} 
                    size={45} 
                    color={rating >= star ? "#FFD700" : theme.colors.border} 
                  />
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Additional Comments</Text>
            <View style={styles.textAreaContainer}>
              <TextInput
                placeholder="Write your feedback..."
                placeholderTextColor={theme.colors.textMuted}
                multiline
                numberOfLines={5}
                style={styles.textArea}
                value={feedback}
                onChangeText={setFeedback}
                textAlignVertical="top"
              />
            </View>
          </View>

          <TouchableOpacity
            style={styles.button}
            onPress={submitReview}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={theme.colors.background} />
            ) : (
              <Text style={styles.buttonText}>Submit Review</Text>
            )}
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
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
  },
  scrollContent: {
    paddingHorizontal: 20,
  },
  headerSection: {
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 30,
  },
  title: {
    marginTop: 15,
    textAlign: "center",
    fontSize: 26,
    fontWeight: "bold",
    color: theme.colors.text,
  },
  subtitle: {
    textAlign: "center",
    marginTop: 8,
    fontSize: 16,
    color: theme.colors.textMuted,
  },
  card: {
    backgroundColor: theme.colors.surface,
    padding: 20,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 20,
    ...theme.shadows.card,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 10,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.md,
    marginBottom: 25,
    paddingHorizontal: 15,
    height: 60,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  inputIcon: {
    marginRight: 10,
  },
  inputField: {
    flex: 1,
    fontSize: 16,
    color: theme.colors.text,
  },
  starContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 30,
    paddingHorizontal: 10,
  },
  starButton: {
    padding: 5,
  },
  textAreaContainer: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.md,
    padding: 15,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  textArea: {
    height: 120,
    color: theme.colors.text,
    fontSize: 16,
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
    fontWeight: "bold",
    fontSize: 18,
    letterSpacing: 0.5,
  },
});