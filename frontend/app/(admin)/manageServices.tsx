import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity, TextInput, SafeAreaView, Platform, StatusBar, Alert, ActivityIndicator, useWindowDimensions, ScrollView, FlatList } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { theme } from "../../theme";
import { apiCall } from "../../services/api";

export default function ManageServicesScreen() {
  const [services, setServices] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [newServiceName, setNewServiceName] = useState("");
  const [newServiceDesc, setNewServiceDesc] = useState("");
  const [newServicePrice, setNewServicePrice] = useState("");
  const [newServiceDuration, setNewServiceDuration] = useState("");
  
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const { width } = useWindowDimensions();
  const isLargeScreen = width > 768;

  useEffect(() => {
    fetchCategories();
    fetchServices();
  }, []);

  const fetchCategories = async () => {
    try {
      const data = await apiCall("/categories/", "GET");
      setCategories(data || []);
      if (data && data.length > 0 && selectedCategory === null) {
        setSelectedCategory(data[0].id);
      }
    } catch (e: any) {
      console.log(e);
    }
  };

  const fetchServices = async () => {
    try {
      setFetching(true);
      const data = await apiCall("/services/", "GET");
      setServices(data || []);
    } catch (e: any) {
      console.log(e);
    } finally {
      setFetching(false);
    }
  };

  const addService = async () => {
    if (!newServiceName.trim() || !newServicePrice || !selectedCategory) {
      Alert.alert("Error", "Name, Price, and Category are required");
      return;
    }
    
    try {
      setLoading(true);
      const payload = {
        category_id: selectedCategory,
        name: newServiceName,
        description: newServiceDesc,
        base_price: parseFloat(newServicePrice),
        estimated_duration_mins: parseInt(newServiceDuration) || 60
      };
      
      await apiCall("/services/", "POST", payload);
      
      setNewServiceName("");
      setNewServiceDesc("");
      setNewServicePrice("");
      setNewServiceDuration("");
      fetchServices();
      
      if (Platform.OS === 'web') {
        window.alert("Service added successfully.");
      }
    } catch (e: any) {
      if (Platform.OS === 'web') {
        window.alert(e.message || "Failed to add service");
      } else {
        Alert.alert("Error", e.message || "Failed to add service");
      }
    } finally {
      setLoading(false);
    }
  };

  const deleteService = async (id: number) => {
    const confirmDelete = () => async () => {
      try {
        setLoading(true);
        await apiCall(`/services/${id}`, "DELETE");
        fetchServices();
      } catch (e: any) {
        Alert.alert("Error", "Failed to delete service");
      } finally {
        setLoading(false);
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm("Are you sure you want to delete this service?")) {
        confirmDelete()();
      }
    } else {
      Alert.alert(
        "Confirm Delete",
        "Are you sure you want to delete this service?",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Delete", style: "destructive", onPress: confirmDelete() }
        ]
      );
    }
  };

  const renderService = ({ item }: { item: any }) => {
    const categoryName = categories.find(c => c.id === item.category_id)?.name || "Unknown";
    return (
      <View style={styles.serviceCard}>
        <View style={styles.serviceInfo}>
          <Text style={styles.serviceName}>{item.name}</Text>
          <Text style={styles.serviceCategoryBadge}>{categoryName}</Text>
          {item.description ? <Text style={styles.serviceDesc}>{item.description}</Text> : null}
          <View style={styles.serviceMetaRow}>
            <View style={styles.metaBadge}>
              <Ionicons name="cash-outline" size={14} color={theme.colors.success} />
              <Text style={styles.metaText}>${item.base_price.toFixed(2)}</Text>
            </View>
            <View style={styles.metaBadge}>
              <Ionicons name="time-outline" size={14} color={theme.colors.primary} />
              <Text style={styles.metaText}>{item.estimated_duration_mins} mins</Text>
            </View>
          </View>
        </View>
        <TouchableOpacity style={styles.deleteButton} onPress={() => deleteService(item.id)}>
          <Ionicons name="trash-outline" size={20} color={theme.colors.error} />
        </TouchableOpacity>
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
          <Text style={styles.headerTitleMobile}>Manage Services</Text>
          <View style={{ width: 24 }} />
        </View>
      )}

      <View style={styles.container}>
        {isLargeScreen && (
          <View style={styles.headerWeb}>
            <Text style={styles.headerTitleWeb}>Services Catalog</Text>
            <Text style={styles.headerSubtitleWeb}>Add and manage services offered</Text>
          </View>
        )}

        <View style={[styles.content, isLargeScreen && styles.contentWeb]}>
          <ScrollView style={styles.formSection} showsVerticalScrollIndicator={false}>
            <Text style={styles.sectionTitle}>Add New Service</Text>
            
            <Text style={styles.label}>Category</Text>
            {categories.length === 0 ? (
              <Text style={{ color: theme.colors.error, marginBottom: 16 }}>Please create a Category first.</Text>
            ) : (
              <View style={styles.categoryPicker}>
                {categories.map(cat => (
                  <TouchableOpacity 
                    key={cat.id} 
                    style={[styles.categoryOption, selectedCategory === cat.id && styles.categoryOptionSelected]}
                    onPress={() => setSelectedCategory(cat.id)}
                  >
                    <Text style={[styles.categoryOptionText, selectedCategory === cat.id && styles.categoryOptionTextSelected]}>
                      {cat.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
            
            <Text style={styles.label}>Service Name</Text>
            <TextInput 
              style={styles.input} 
              value={newServiceName} 
              onChangeText={setNewServiceName} 
              placeholder="e.g. Synthetic Oil Change"
              placeholderTextColor={theme.colors.textMuted}
            />

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Base Price ($)</Text>
                <TextInput 
                  style={styles.input} 
                  value={newServicePrice} 
                  onChangeText={setNewServicePrice} 
                  placeholder="e.g. 50"
                  keyboardType="numeric"
                  placeholderTextColor={theme.colors.textMuted}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Duration (Mins)</Text>
                <TextInput 
                  style={styles.input} 
                  value={newServiceDuration} 
                  onChangeText={setNewServiceDuration} 
                  placeholder="e.g. 60"
                  keyboardType="numeric"
                  placeholderTextColor={theme.colors.textMuted}
                />
              </View>
            </View>
            
            <Text style={styles.label}>Description</Text>
            <TextInput 
              style={[styles.input, { height: 80 }]} 
              value={newServiceDesc} 
              onChangeText={setNewServiceDesc} 
              placeholder="Detailed description of the service"
              placeholderTextColor={theme.colors.textMuted}
              multiline
              textAlignVertical="top"
            />

            <TouchableOpacity 
              style={[styles.button, (loading || categories.length === 0) && { opacity: 0.7 }]} 
              onPress={addService}
              disabled={loading || categories.length === 0}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Ionicons name="add-circle-outline" size={20} color="#fff" style={{ marginRight: 8 }} />
                  <Text style={styles.buttonText}>Add Service</Text>
                </>
              )}
            </TouchableOpacity>
          </ScrollView>

          <View style={styles.listSection}>
            <Text style={styles.sectionTitle}>Existing Services</Text>
            {fetching ? (
              <ActivityIndicator size="large" color={theme.colors.primary} style={{ marginTop: 20 }} />
            ) : services.length === 0 ? (
              <Text style={styles.emptyText}>No services found.</Text>
            ) : (
              <FlatList
                data={services}
                keyExtractor={(item) => item.id.toString()}
                renderItem={renderService}
                showsVerticalScrollIndicator={false}
              />
            )}
          </View>
        </View>
      </View>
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
  content: {
    flex: 1,
    padding: 20,
  },
  contentWeb: {
    paddingHorizontal: 32,
    maxWidth: 1000,
    flexDirection: 'row',
    gap: 30,
  },
  formSection: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    padding: 24,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 24,
    ...theme.shadows.card,
  },
  listSection: {
    flex: 1.5,
    backgroundColor: theme.colors.surface,
    padding: 24,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 24,
    ...theme.shadows.card,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    paddingBottom: 10,
  },
  label: { 
    fontSize: 14, 
    fontWeight: 'bold', 
    color: theme.colors.textMuted, 
    marginBottom: 8, 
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
    padding: 15, 
    borderRadius: theme.borderRadius.md,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 10,
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: "bold" },
  categoryPicker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 16,
  },
  categoryOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  categoryOptionSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  categoryOptionText: {
    color: theme.colors.text,
    fontSize: 14,
  },
  categoryOptionTextSelected: {
    color: '#fff',
    fontWeight: 'bold',
  },
  serviceCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 15,
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 10,
  },
  serviceInfo: {
    flex: 1,
  },
  serviceName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 4,
  },
  serviceCategoryBadge: {
    fontSize: 12,
    color: theme.colors.primary,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  serviceDesc: {
    fontSize: 14,
    color: theme.colors.textMuted,
    marginBottom: 10,
  },
  serviceMetaRow: {
    flexDirection: 'row',
    gap: 15,
  },
  metaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.surface,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  metaText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  deleteButton: {
    padding: 10,
    justifyContent: 'center',
  },
  emptyText: {
    textAlign: 'center',
    color: theme.colors.textMuted,
    marginTop: 20,
    fontStyle: 'italic',
  }
});
