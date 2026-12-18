import React, { useState, useEffect } from "react";
import { 
  View, 
  Text, 
  FlatList, 
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  StatusBar,
  Platform,
  ActivityIndicator,
  Alert,
  useWindowDimensions
} from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../../theme";
import { apiCall } from "../../services/api";

export default function ManageMechanics() {
  const [mechanics, setMechanics] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { width } = useWindowDimensions();
  const isLargeScreen = width > 768;

  useEffect(() => {
    fetchMechanics();
  }, []);

  const fetchMechanics = async () => {
    try {
      setLoading(true);
      const data = await apiCall("/users/", "GET");
      const filtered = data.filter((u: any) => u.role === "mechanic");
      setMechanics(filtered.map((m: any) => ({
        id: m.id.toString(),
        name: m.name,
        email: m.email,
        phone: m.phone,
        exp: "5 Years", // Dummy for now
        rating: "4.8", // Dummy for now
        status: "Available"
      })));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleAddMechanic = async () => {
    if (Platform.OS !== 'web') {
      Alert.alert("Not Supported", "Please use the web portal to add mechanics");
      return;
    }
    const name = window.prompt("Enter Mechanic Name:");
    if (!name) return;
    const email = window.prompt("Enter Mechanic ID/Email (e.g. emp-1050):");
    if (!email) return;
    
    try {
      setLoading(true);
      await apiCall("/users/admin/mechanic", "POST", {
        name,
        email,
        phone: "1234567890",
        password: "password123"
      });
      window.alert(`Mechanic ${name} added successfully! Default password is password123`);
      fetchMechanics();
    } catch (e: any) {
      window.alert(e.message || "Failed to add mechanic");
      setLoading(false);
    }
  };

  const renderCard = ({ item }: { item: any }) => {
    const isAvailable = item.status === "Available";
    
    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.mechanicInfo}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{item.name.charAt(0)}</Text>
            </View>
            <View>
              <Text style={styles.name}>{item.name}</Text>
              <View style={styles.ratingRow}>
                <Ionicons name="star" size={14} color="#FFE66D" />
                <Text style={styles.ratingText}>{item.rating}</Text>
                <Text style={styles.expText}> • {item.exp} Exp</Text>
              </View>
            </View>
          </View>
          <TouchableOpacity style={styles.actionButton}>
            <Ionicons name="ellipsis-vertical" size={20} color={theme.colors.textMuted} />
          </TouchableOpacity>
        </View>

        <View style={styles.divider} />

        <View style={styles.statusRow}>
          <View style={styles.statusIndicator}>
            <View style={[styles.statusDot, { backgroundColor: isAvailable ? '#4ECDC4' : '#FF6B6B' }]} />
            <Text style={styles.statusText}>{item.status}</Text>
          </View>
          <TouchableOpacity style={styles.assignButton}>
            <Text style={styles.assignButtonText}>Assign Job</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderTableRow = ({ item }: { item: any }) => {
    const isAvailable = item.status === "Available";
    
    return (
      <View style={styles.tableRow}>
        <View style={{ flex: 2, flexDirection: 'row', alignItems: 'center' }}>
          <View style={styles.avatarSmall}>
            <Text style={styles.avatarTextSmall}>{item.name.charAt(0)}</Text>
          </View>
          <View>
            <Text style={{ fontWeight: 'bold', color: theme.colors.text }}>{item.name}</Text>
            <Text style={{ fontSize: 12, color: theme.colors.textMuted }}>{item.email}</Text>
          </View>
        </View>
        
        <Text style={[styles.tableCell, { flex: 1.5 }]}>{item.phone || "N/A"}</Text>
        
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
          <Ionicons name="star" size={14} color="#FFE66D" />
          <Text style={{ marginLeft: 4, fontWeight: 'bold' }}>{item.rating}</Text>
        </View>
        
        <Text style={[styles.tableCell, { flex: 1 }]}>{item.exp}</Text>
        
        <View style={{ flex: 1 }}>
          <View style={styles.statusIndicator}>
            <View style={[styles.statusDot, { backgroundColor: isAvailable ? '#4ECDC4' : '#FF6B6B' }]} />
            <Text style={styles.statusText}>{item.status}</Text>
          </View>
        </View>
        
        <View style={{ flex: 1, flexDirection: 'row', gap: 10 }}>
          <TouchableOpacity style={styles.tableActionButton}>
            <Ionicons name="briefcase-outline" size={18} color={theme.colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.tableActionButton}>
            <Ionicons name="create-outline" size={18} color={theme.colors.textMuted} />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle={isLargeScreen ? "dark-content" : "light-content"} />
      
      {!isLargeScreen && (
        <View style={styles.headerMobile}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitleMobile}>Manage Mechanics</Text>
          <View style={{ width: 24 }} />
        </View>
      )}

      <View style={styles.container}>
        {isLargeScreen && (
          <View style={styles.headerWeb}>
            <Text style={styles.headerTitleWeb}>Staff Management</Text>
            <TouchableOpacity style={styles.addButtonWeb} onPress={handleAddMechanic}>
              <Ionicons name="add" size={18} color="#fff" />
              <Text style={styles.addButtonTextWeb}>Add Mechanic</Text>
            </TouchableOpacity>
          </View>
        )}

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
          </View>
        ) : isLargeScreen ? (
          <View style={styles.tableContainer}>
            <View style={styles.tableHeader}>
              <Text style={[styles.tableHeaderText, { flex: 2 }]}>Mechanic</Text>
              <Text style={[styles.tableHeaderText, { flex: 1.5 }]}>Phone</Text>
              <Text style={[styles.tableHeaderText, { flex: 1 }]}>Rating</Text>
              <Text style={[styles.tableHeaderText, { flex: 1 }]}>Experience</Text>
              <Text style={[styles.tableHeaderText, { flex: 1 }]}>Status</Text>
              <Text style={[styles.tableHeaderText, { flex: 1 }]}>Actions</Text>
            </View>
            <FlatList
              data={mechanics}
              keyExtractor={(item) => item.id}
              renderItem={renderTableRow}
              contentContainerStyle={{ paddingBottom: 20 }}
              showsVerticalScrollIndicator={false}
            />
          </View>
        ) : (
          <FlatList
            data={mechanics}
            keyExtractor={(item) => item.id}
            renderItem={renderCard}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
      
      {!isLargeScreen && (
        <TouchableOpacity style={styles.fab} onPress={handleAddMechanic}>
          <Ionicons name="add" size={24} color={theme.colors.background} />
        </TouchableOpacity>
      )}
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 24,
    backgroundColor: theme.colors.background,
  },
  headerTitleWeb: {
    fontSize: 28,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  addButtonWeb: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: theme.borderRadius.md,
  },
  addButtonTextWeb: {
    color: '#fff',
    fontWeight: 'bold',
    marginLeft: 8,
  },
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: 20,
    paddingBottom: 100, // Space for FAB
  },
  tableContainer: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    marginHorizontal: 32,
    marginBottom: 32,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card,
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    paddingVertical: 16,
    paddingHorizontal: 24,
    backgroundColor: `${theme.colors.primary}10`,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  tableHeaderText: {
    fontWeight: 'bold',
    color: theme.colors.textMuted,
    fontSize: 14,
    textTransform: 'uppercase',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  tableCell: {
    fontSize: 14,
    color: theme.colors.text,
  },
  avatarSmall: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0, 168, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarTextSmall: {
    fontSize: 14,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  tableActionButton: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: theme.colors.background,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mechanicInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(0, 168, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
    borderWidth: 1,
    borderColor: 'rgba(0, 168, 255, 0.3)',
  },
  avatarText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  name: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 4,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    color: '#FFE66D',
    fontSize: 14,
    fontWeight: 'bold',
    marginLeft: 4,
  },
  expText: {
    color: theme.colors.textMuted,
    fontSize: 14,
  },
  actionButton: {
    padding: 5,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginVertical: 15,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    color: theme.colors.text,
    fontSize: 14,
    fontWeight: '500',
  },
  assignButton: {
    backgroundColor: 'rgba(0, 168, 255, 0.1)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.colors.primary,
  },
  assignButtonText: {
    color: theme.colors.primary,
    fontWeight: '600',
    fontSize: 12,
    textTransform: 'uppercase',
  },
  fab: {
    position: 'absolute',
    bottom: 30,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...theme.shadows.primary,
  }
});