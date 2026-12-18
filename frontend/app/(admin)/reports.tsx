import React from "react";
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  ScrollView, 
  SafeAreaView, 
  StatusBar,
  Platform,
  Alert,
  useWindowDimensions
} from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../../theme";

export default function Reports() {
  const { width } = useWindowDimensions();
  const isLargeScreen = width > 768;

  const handleDownload = (reportType: string) => {
    if (Platform.OS === 'web') {
      window.alert(`Downloading ${reportType}...`);
    } else {
      Alert.alert("Download Started", `Downloading ${reportType}...`);
    }
  };

  const ReportItem = ({ icon, title, description, color = theme.colors.primary }: any) => (
    <TouchableOpacity 
      style={[styles.card, isLargeScreen && styles.cardWeb]} 
      onPress={() => handleDownload(title)}
    >
      <View style={styles.cardLeft}>
        <View style={[styles.iconContainer, { backgroundColor: `${color}15`, borderColor: `${color}30` }]}>
          <Ionicons name={icon} size={24} color={color} />
        </View>
        <View style={styles.textContainer}>
          <Text style={styles.titleText}>{title}</Text>
          <Text style={styles.descText}>{description}</Text>
        </View>
      </View>
      <Ionicons name="download-outline" size={20} color={theme.colors.accent} />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle={isLargeScreen ? "dark-content" : "light-content"} />
      
      {!isLargeScreen && (
        <View style={styles.headerMobile}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitleMobile}>Generate Reports</Text>
          <View style={{ width: 24 }} />
        </View>
      )}

      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        
        {isLargeScreen && (
          <View style={styles.headerWeb}>
            <Text style={styles.headerTitleWeb}>Reports & Analytics</Text>
            <Text style={styles.headerSubtitleWeb}>Export your data and performance metrics</Text>
          </View>
        )}
        
        <View style={[styles.contentContainer, isLargeScreen && styles.contentContainerWeb]}>
          <View style={styles.infoBanner}>
            <Ionicons name="information-circle" size={20} color="#4ECDC4" style={{ marginRight: 10 }} />
            <Text style={styles.infoText}>Select a report to download it in PDF format.</Text>
          </View>

          <Text style={styles.sectionTitle}>Periodic Reports</Text>
          <View style={[isLargeScreen && styles.gridContainer]}>
            <ReportItem 
              icon="today" 
              title="Daily Report" 
              description="Summary of today's bookings and revenue"
              color="#FF6B6B"
            />
            <ReportItem 
              icon="calendar-outline" 
              title="Weekly Report" 
              description="Last 7 days performance metrics"
              color="#FFE66D"
            />
            <ReportItem 
              icon="calendar" 
              title="Monthly Report" 
              description="Comprehensive monthly review"
              color="#4ECDC4"
            />
          </View>

          <Text style={styles.sectionTitle}>Specific Reports</Text>
          <View style={[isLargeScreen && styles.gridContainer]}>
            <ReportItem 
              icon="cash-outline" 
              title="Revenue Report" 
              description="Detailed financial breakdown"
              color="#A8E6CF"
            />
            <ReportItem 
              icon="people-outline" 
              title="Customer Report" 
              description="User acquisition and retention stats"
              color={theme.colors.primary}
            />
            <ReportItem 
              icon="construct-outline" 
              title="Mechanic Performance" 
              description="Ratings, jobs completed, and efficiency"
              color={theme.colors.accent}
            />
          </View>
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
  headerMobile: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 20 : 10,
    paddingBottom: 20,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  backButton: {
    padding: 5,
  },
  headerTitleMobile: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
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
  contentContainer: {
    paddingHorizontal: 20,
  },
  contentContainerWeb: {
    paddingHorizontal: 32,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 20,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(78, 205, 196, 0.1)',
    padding: 16,
    borderRadius: theme.borderRadius.md,
    marginTop: 20,
    marginBottom: 25,
    borderWidth: 1,
    borderColor: 'rgba(78, 205, 196, 0.3)',
  },
  infoText: {
    color: theme.colors.text,
    fontSize: 14,
    flex: 1,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 15,
    marginLeft: 4,
    marginTop: 10,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.surface,
    padding: 16,
    borderRadius: theme.borderRadius.lg,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card,
  },
  cardWeb: {
    width: 'calc(33.333% - 11px)' as any,
    marginBottom: 0,
    minWidth: 300,
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
    borderWidth: 1,
  },
  textContainer: {
    flex: 1,
    marginRight: 10,
  },
  titleText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 4,
  },
  descText: {
    fontSize: 13,
    color: theme.colors.textMuted,
  }
});