import React, { useState } from "react";
import { 
  View, 
  Text, 
  StyleSheet, 
  SafeAreaView,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  TextInput,
  Platform,
  Alert,
  KeyboardAvoidingView
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { safeGoBack } from "../services/navigation";
import { theme } from "../theme";

export default function SupportScreen() {
  const [issue, setIssue] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  const faqs = [
    { question: "How do I track my service?", answer: "You can track your service in real-time from the Home screen's Active Service tracker." },
    { question: "What is your cancellation policy?", answer: "You can cancel a booking free of charge up to 2 hours before the scheduled time." },
    { question: "How do I use my loyalty points?", answer: "Loyalty points can be applied at checkout when booking your next service." },
  ];

  const toggleFaq = (index: number) => {
    setExpandedFaq(expandedFaq === index ? null : index);
  };

  const handleSubmit = () => {
    if (!issue || !description) {
      if (Platform.OS === 'web') {
        window.alert("Please fill out both the issue title and description.");
      } else {
        Alert.alert("Error", "Please fill out both the issue title and description.");
      }
      return;
    }

    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      if (Platform.OS === 'web') {
        window.alert("Your support ticket has been submitted. Our team will contact you shortly.");
        safeGoBack("/(tabs)/profile");
      } else {
        Alert.alert(
          "Ticket Submitted", 
          "Your support ticket has been submitted. Our team will contact you shortly.",
          [{ text: "OK", onPress: () => safeGoBack("/(tabs)/profile") }]
        );
      }
    }, 1200);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView 
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => safeGoBack("/(tabs)/profile")} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Help & Support</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          
          <View style={styles.contactContainer}>
            <View style={styles.contactCard}>
              <Ionicons name="call" size={28} color={theme.colors.primary} />
              <Text style={styles.contactTitle}>Call Us</Text>
              <Text style={styles.contactDesc}>+1 800 123 4567</Text>
            </View>
            <View style={styles.contactCard}>
              <Ionicons name="mail" size={28} color={theme.colors.primary} />
              <Text style={styles.contactTitle}>Email Us</Text>
              <Text style={styles.contactDesc}>support@servicesync.com</Text>
            </View>
          </View>

          <Text style={styles.sectionHeader}>Frequently Asked Questions</Text>
          <View style={styles.card}>
            {faqs.map((faq, index) => (
              <View key={index}>
                <TouchableOpacity style={styles.row} onPress={() => toggleFaq(index)}>
                  <Text style={styles.rowText}>{faq.question}</Text>
                  <Ionicons name={expandedFaq === index ? "chevron-up" : "chevron-down"} size={20} color={theme.colors.textMuted} />
                </TouchableOpacity>
                {expandedFaq === index && (
                  <View style={styles.faqAnswerContainer}>
                    <Text style={styles.faqAnswerText}>{faq.answer}</Text>
                  </View>
                )}
                {index < faqs.length - 1 && <View style={styles.separator} />}
              </View>
            ))}
          </View>

          <Text style={styles.sectionHeader}>Submit a Ticket</Text>
          <View style={styles.formCard}>
            <Text style={styles.label}>Issue Title</Text>
            <View style={styles.inputContainer}>
              <TextInput
                style={styles.input}
                placeholder="e.g., App crashes on booking"
                placeholderTextColor={theme.colors.textMuted}
                value={issue}
                onChangeText={setIssue}
              />
            </View>

            <Text style={styles.label}>Description</Text>
            <View style={[styles.inputContainer, styles.textAreaContainer]}>
              <TextInput
                style={styles.textArea}
                placeholder="Please describe your issue in detail..."
                placeholderTextColor={theme.colors.textMuted}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                value={description}
                onChangeText={setDescription}
              />
            </View>

            <TouchableOpacity 
              style={styles.submitButton} 
              onPress={handleSubmit}
              disabled={loading}
            >
              <Text style={styles.submitButtonText}>{loading ? "Submitting..." : "Submit Ticket"}</Text>
            </TouchableOpacity>
          </View>

          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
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
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 10,
    maxWidth: 800,
    width: '100%',
    alignSelf: 'center',
  },
  contactContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  contactCard: {
    width: '48%',
    backgroundColor: theme.colors.surface,
    padding: 20,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card,
  },
  contactTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginTop: 10,
    marginBottom: 5,
  },
  contactDesc: {
    fontSize: 12,
    color: theme.colors.textMuted,
    textAlign: 'center',
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 10,
    marginLeft: 4,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 25,
    ...theme.shadows.card,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 18,
  },
  rowText: {
    fontSize: 16,
    fontWeight: "500",
    color: theme.colors.text,
    flex: 1,
    paddingRight: 10,
  },
  faqAnswerContainer: {
    paddingHorizontal: 0,
    paddingBottom: 15,
  },
  faqAnswerText: {
    fontSize: 14,
    color: theme.colors.textMuted,
    lineHeight: 20,
  },
  separator: {
    height: 1,
    backgroundColor: theme.colors.border,
  },
  formCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.textMuted,
    marginBottom: 8,
    marginLeft: 4,
  },
  inputContainer: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: 15,
    height: 55,
    borderWidth: 1,
    borderColor: theme.colors.border,
    justifyContent: 'center',
    marginBottom: 20,
  },
  input: {
    fontSize: 16,
    color: theme.colors.text,
  },
  textAreaContainer: {
    height: 120,
    paddingVertical: 15,
    alignItems: 'flex-start',
  },
  textArea: {
    flex: 1,
    width: '100%',
    fontSize: 16,
    color: theme.colors.text,
  },
  submitButton: {
    backgroundColor: theme.colors.primary,
    height: 55,
    borderRadius: theme.borderRadius.md,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 10,
  },
  submitButtonText: {
    color: theme.colors.background,
    fontWeight: "bold",
    fontSize: 16,
  },
});
