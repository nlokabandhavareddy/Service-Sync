import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ActivityIndicator, Alert, SafeAreaView, ScrollView, Platform, TouchableOpacity } from "react-native";
import { router } from "expo-router";
import { apiCall } from "../../services/api";

export default function ManageServiceCenters() {
  const [centers, setCenters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetchCenters();
  }, []);

  const fetchCenters = async () => {
    try {
      const data = await apiCall("/service-centers/", "GET");
      setCenters(data || []);
      setErrorMsg(null);
    } catch (error: any) {
      console.error("Failed to fetch service centers", error);
      const msg = error.message || "Failed to fetch service centers";
      setErrorMsg(msg);
      if (msg.includes("credentials") || msg.includes("validate") || msg.includes("401")) {
        router.replace('/adminLogin' as any);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (id: number) => {
    if (Platform.OS === 'web') {
      if (window.confirm("Are you sure you want to delete this service center?")) {
        setCenters(centers.filter(c => c.id !== id));
      }
    } else {
      Alert.alert(
        "Delete Center",
        "Are you sure you want to delete this service center?",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Delete", onPress: () => setCenters(centers.filter(c => c.id !== id)), style: "destructive" }
        ]
      );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.wrapper}>
        <View style={styles.titleContainer}>
          <Text style={styles.titleText}>All Service Centers</Text>
        </View>

        <ScrollView horizontal contentContainerStyle={{ flexGrow: 1 }}>
          <View style={styles.table}>
            <View style={styles.tableHeaderRow}>
              <Text style={[styles.headerCell, { flex: 1 }]}>First Name</Text>
              <Text style={[styles.headerCell, { flex: 1 }]}>Last Name</Text>
              <Text style={[styles.headerCell, { flex: 1.5 }]}>Shop Name</Text>
              <Text style={[styles.headerCell, { flex: 1.5 }]}>Email Id</Text>
              <Text style={[styles.headerCell, { flex: 1 }]}>Phone No</Text>
              <Text style={[styles.headerCell, { flex: 2.5 }]}>Address</Text>
              <Text style={[styles.headerCell, { flex: 0.8 }]}>Action</Text>
            </View>

            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#e05828" />
              </View>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                {centers.map((item, index) => (
                  <View key={item.id} style={styles.tableRow}>
                    <Text style={[styles.cell, { flex: 1 }]}>Firoz</Text>
                    <Text style={[styles.cell, { flex: 1 }]}>Khan</Text>
                    <Text style={[styles.cell, { flex: 1.5 }]}>{item.name}</Text>
                    <Text style={[styles.cell, { flex: 1.5 }]}>firoz@gmail.com</Text>
                    <Text style={[styles.cell, { flex: 1 }]}>{item.phone || '12345678901'}</Text>
                    <Text style={[styles.cell, { flex: 2.5 }]}>{item.address || 'Demo Street, Mumbai, 123456'}</Text>
                    <View style={[styles.cellContainer, { flex: 0.8 }]}>
                      <TouchableOpacity style={styles.deleteButton} onPress={() => handleDelete(item.id)}>
                        <Text style={styles.deleteButtonText}>Delete</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </ScrollView>
            )}
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  wrapper: {
    flex: 1,
    padding: 15,
  },
  titleContainer: {
    backgroundColor: '#f97316', // Orange
    paddingVertical: 15,
    alignItems: 'center',
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    borderWidth: 2,
    borderColor: '#ea580c',
  },
  titleText: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '500',
  },
  table: {
    minWidth: 1000,
    width: '100%',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderTopWidth: 0,
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
    overflow: 'hidden',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    backgroundColor: '#ea580c', // Slightly darker orange for header
    paddingVertical: 12,
    paddingHorizontal: 10,
  },
  headerCell: {
    color: '#333',
    fontWeight: 'bold',
    fontSize: 14,
    textAlign: 'center',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 15,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
    alignItems: 'center',
  },
  cellContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  cell: {
    fontSize: 13,
    color: '#ea580c', // Orange text for rows
    textAlign: 'center',
    fontWeight: '500',
  },
  deleteButton: {
    backgroundColor: '#ea580c',
    paddingHorizontal: 15,
    paddingVertical: 6,
    borderRadius: 4,
  },
  deleteButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  loadingContainer: {
    padding: 50,
    justifyContent: 'center',
    alignItems: 'center',
  }
});
