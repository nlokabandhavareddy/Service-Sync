import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity, TextInput, SafeAreaView, Platform, StatusBar, Alert, ActivityIndicator, useWindowDimensions, ScrollView, FlatList } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { theme } from "../../theme";
import { apiCall } from "../../services/api";

export default function ManageCategoriesScreen() {
  const [categories, setCategories] = useState<any[]>([]);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryDesc, setNewCategoryDesc] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const { width } = useWindowDimensions();
  const isLargeScreen = width > 768;

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setFetching(true);
      const data = await apiCall("/categories/", "GET");
      setCategories(data || []);
    } catch (e: any) {
      console.log(e);
    } finally {
      setFetching(false);
    }
  };

  const addCategory = async () => {
    if (!newCategoryName.trim()) {
      Alert.alert("Error", "Category name is required");
      return;
    }
    
    try {
      setLoading(true);
      const payload = {
        name: newCategoryName,
        description: newCategoryDesc,
        icon_name: "list-outline" // Default icon
      };
      
      await apiCall("/categories/", "POST", payload);
      setNewCategoryName("");
      setNewCategoryDesc("");
      fetchCategories();
      
      if (Platform.OS === 'web') {
        window.alert("Category added successfully.");
      }
    } catch (e: any) {
      if (Platform.OS === 'web') {
        window.alert(e.message || "Failed to add category");
      } else {
        Alert.alert("Error", e.message || "Failed to add category");
      }
    } finally {
      setLoading(false);
    }
  };

  const deleteCategory = async (id: number) => {
    const confirmDelete = () => async () => {
      try {
        setLoading(true);
        await apiCall(`/categories/${id}`, "DELETE");
        fetchCategories();
      } catch (e: any) {
        Alert.alert("Error", "Failed to delete category");
      } finally {
        setLoading(false);
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm("Are you sure you want to delete this category?")) {
        confirmDelete()();
      }
    } else {
      Alert.alert(
        "Confirm Delete",
        "Are you sure you want to delete this category?",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Delete", style: "destructive", onPress: confirmDelete() }
        ]
      );
    }
  };

  const renderCategory = ({ item }: { item: any }) => (
    <View style={styles.categoryCard}>
      <View style={styles.categoryInfo}>
        <View style={styles.iconContainer}>
          <Ionicons name={item.icon_name || "list-outline"} size={24} color={theme.colors.primary} />
        </View>
        <View style={styles.categoryTexts}>
          <Text style={styles.categoryName}>{item.name}</Text>
          {item.description ? <Text style={styles.categoryDesc}>{item.description}</Text> : null}
        </View>
      </View>
      <TouchableOpacity style={styles.deleteButton} onPress={() => deleteCategory(item.id)}>
        <Ionicons name="trash-outline" size={20} color={theme.colors.error} />
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle={isLargeScreen ? "dark-content" : "light-content"} />
      
      {!isLargeScreen && (
        <View style={styles.headerMobile}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitleMobile}>Manage Categories</Text>
          <View style={{ width: 24 }} />
        </View>
      )}

      <View style={styles.container}>
        {isLargeScreen && (
          <View style={styles.headerWeb}>
            <Text style={styles.headerTitleWeb}>Service Categories</Text>
            <Text style={styles.headerSubtitleWeb}>Add and manage categories for your services</Text>
          </View>
        )}

        <View style={[styles.content, isLargeScreen && styles.contentWeb]}>
          <View style={styles.formSection}>
            <Text style={styles.sectionTitle}>Add New Category</Text>
            
            <Text style={styles.label}>Name</Text>
            <TextInput 
              style={styles.input} 
              value={newCategoryName} 
              onChangeText={setNewCategoryName} 
              placeholder="e.g. Engine Maintenance"
              placeholderTextColor={theme.colors.textMuted}
            />
            
            <Text style={styles.label}>Description</Text>
            <TextInput 
              style={[styles.input, { height: 80 }]} 
              value={newCategoryDesc} 
              onChangeText={setNewCategoryDesc} 
              placeholder="Brief description"
              placeholderTextColor={theme.colors.textMuted}
              multiline
              textAlignVertical="top"
            />

            <TouchableOpacity 
              style={[styles.button, loading && { opacity: 0.7 }]} 
              onPress={addCategory}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Ionicons name="add-circle-outline" size={20} color="#fff" style={{ marginRight: 8 }} />
                  <Text style={styles.buttonText}>Add Category</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.listSection}>
            <Text style={styles.sectionTitle}>Existing Categories</Text>
            {fetching ? (
              <ActivityIndicator size="large" color={theme.colors.primary} style={{ marginTop: 20 }} />
            ) : categories.length === 0 ? (
              <Text style={styles.emptyText}>No categories found.</Text>
            ) : (
              <FlatList
                data={categories}
                keyExtractor={(item) => item.id.toString()}
                renderItem={renderCategory}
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
    height: 'auto',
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
  categoryCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 10,
  },
  categoryInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: `${theme.colors.primary}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  categoryTexts: {
    flex: 1,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  categoryDesc: {
    fontSize: 14,
    color: theme.colors.textMuted,
    marginTop: 4,
  },
  deleteButton: {
    padding: 10,
  },
  emptyText: {
    textAlign: 'center',
    color: theme.colors.textMuted,
    marginTop: 20,
    fontStyle: 'italic',
  }
});
