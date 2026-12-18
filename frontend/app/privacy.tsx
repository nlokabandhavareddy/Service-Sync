import React, { useState } from "react";
import { 
  View, 
  Text, 
  StyleSheet, 
  SafeAreaView,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  Switch,
  Platform,
  Alert
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { safeGoBack } from "../services/navigation";
import { theme } from "../theme";

export default function PrivacyScreen() {
  const [dataSharing, setDataSharing] = useState(false);
  const [locationTracking, setLocationTracking] = useState(true);

  const handlePress = (title: string) => {
    if (Platform.OS === 'web') {
      window.alert(`${title} feature coming soon!`);
    } else {
      Alert.alert("Coming Soon", `${title} feature coming soon!`);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => safeGoBack("/(tabs)/profile")} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Privacy & Security</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        
        <View style={styles.iconContainer}>
          <Ionicons name="shield-checkmark" size={60} color={theme.colors.primary} />
        </View>
        
        <Text style={styles.title}>Your Privacy Matters</Text>
        <Text style={styles.description}>
          We take your privacy and security seriously. Manage your preferences below to control how your data is used and shared.
        </Text>

        <Text style={styles.sectionHeader}>Security Settings</Text>
        <View style={styles.card}>
          <TouchableOpacity style={styles.row} onPress={() => handlePress("Change Password")}>
            <View style={styles.rowLeft}>
              <Ionicons name="key-outline" size={22} color={theme.colors.primary} />
              <Text style={styles.rowText}>Change Password</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={theme.colors.textMuted} />
          </TouchableOpacity>
          <View style={styles.separator} />
          <TouchableOpacity style={styles.row} onPress={() => handlePress("Biometric Authentication")}>
            <View style={styles.rowLeft}>
              <Ionicons name="finger-print-outline" size={22} color={theme.colors.primary} />
              <Text style={styles.rowText}>Biometric Authentication</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={theme.colors.textMuted} />
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionHeader}>Data Preferences</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <View style={styles.rowLeft}>
              <Ionicons name="location-outline" size={22} color={theme.colors.primary} />
              <View style={styles.rowTextContainer}>
                <Text style={styles.rowText}>Location Services</Text>
                <Text style={styles.subText}>Used for live tracking & pickup</Text>
              </View>
            </View>
            <Switch
              trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
              thumbColor={"#fff"}
              onValueChange={setLocationTracking}
              value={locationTracking}
            />
          </View>
          <View style={styles.separator} />
          <View style={styles.row}>
            <View style={styles.rowLeft}>
              <Ionicons name="share-social-outline" size={22} color={theme.colors.primary} />
              <View style={styles.rowTextContainer}>
                <Text style={styles.rowText}>Analytics & Usage Data</Text>
                <Text style={styles.subText}>Help us improve ServiceSync</Text>
              </View>
            </View>
            <Switch
              trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
              thumbColor={"#fff"}
              onValueChange={setDataSharing}
              value={dataSharing}
            />
          </View>
        </View>

        <Text style={styles.sectionHeader}>Legal</Text>
        <View style={styles.card}>
          <TouchableOpacity style={styles.row} onPress={() => handlePress("Privacy Policy Document")}>
            <View style={styles.rowLeft}>
              <Ionicons name="document-text-outline" size={22} color={theme.colors.primary} />
              <Text style={styles.rowText}>Privacy Policy</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={theme.colors.textMuted} />
          </TouchableOpacity>
          <View style={styles.separator} />
          <TouchableOpacity style={styles.row} onPress={() => handlePress("Terms of Service Document")}>
            <View style={styles.rowLeft}>
              <Ionicons name="newspaper-outline" size={22} color={theme.colors.primary} />
              <Text style={styles.rowText}>Terms of Service</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={theme.colors.textMuted} />
          </TouchableOpacity>
        </View>
        
        <View style={{ height: 40 }} />
      </ScrollView>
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
  iconContainer: {
    width: 100,
    height: 100,
    backgroundColor: 'rgba(0, 168, 255, 0.1)',
    borderRadius: 50,
    justifyContent: "center",
    alignItems: "center",
    alignSelf: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(0, 168, 255, 0.3)',
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: theme.colors.text,
    marginBottom: 10,
    textAlign: 'center',
  },
  description: {
    fontSize: 15,
    color: theme.colors.textMuted,
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 22,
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
  rowLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  rowTextContainer: {
    marginLeft: 15,
  },
  rowText: {
    fontSize: 16,
    fontWeight: "500",
    color: theme.colors.text,
    marginLeft: 15,
  },
  subText: {
    fontSize: 13,
    color: theme.colors.textMuted,
    marginTop: 4,
  },
  separator: {
    height: 1,
    backgroundColor: theme.colors.border,
  },
});
