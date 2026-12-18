import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ActivityIndicator, Alert, SafeAreaView, ScrollView, Platform, TouchableOpacity } from "react-native";
import { apiCall } from "../../services/api";
import { router } from "expo-router";

export default function ManageUsers() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const data = await apiCall("/admin/users", "GET");
      const customers = data.filter((u: any) => (u.role || '').toLowerCase() === 'customer');
      setUsers(customers);
      setErrorMsg(null);
    } catch (error: any) {
      console.error("Failed to fetch users", error);
      const msg = error.message || "Failed to fetch users";
      setErrorMsg(msg);
      if (msg.includes("credentials") || msg.includes("validate") || msg.includes("401")) {
        router.replace('/adminLogin' as any);
      }
    } finally {
      setLoading(false);
    }
  };

  const getFirstName = (name: string) => name ? name.split(' ')[0] : 'N/A';
  const getLastName = (name: string) => name && name.split(' ').length > 1 ? name.split(' ').slice(1).join(' ') : 'N/A';

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.wrapper}>
        <View style={styles.titleContainer}>
          <Text style={styles.titleText}>All Customers</Text>
        </View>

        <ScrollView horizontal contentContainerStyle={{ flexGrow: 1 }}>
          <View style={styles.table}>
            <View style={styles.tableHeaderRow}>
              <Text style={[styles.headerCell, { flex: 1.5 }]}>First Name</Text>
              <Text style={[styles.headerCell, { flex: 1.5 }]}>Last Name</Text>
              <Text style={[styles.headerCell, { flex: 2 }]}>Email Id</Text>
              <Text style={[styles.headerCell, { flex: 1.5 }]}>Phone No</Text>
              <Text style={[styles.headerCell, { flex: 2.5 }]}>Address</Text>
            </View>

            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#e05828" />
              </View>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                {users.map((item, index) => (
                  <TouchableOpacity 
                    key={item.id} 
                    style={styles.tableRow}
                    onPress={() => router.push({ pathname: '/customerProfile', params: { id: item.id } } as any)}
                  >
                    <Text style={[styles.cell, { flex: 1.5 }]}>{getFirstName(item.name)}</Text>
                    <Text style={[styles.cell, { flex: 1.5 }]}>{getLastName(item.name)}</Text>
                    <Text style={[styles.cell, { flex: 2 }]}>{item.email}</Text>
                    <Text style={[styles.cell, { flex: 1.5 }]}>{item.phone || '1234567890'}</Text>
                    <Text style={[styles.cell, { flex: 2.5 }]}>demo street, Demo City, 123456</Text>
                  </TouchableOpacity>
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
    minWidth: 800,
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
  cell: {
    fontSize: 13,
    color: '#ea580c', // Orange text for rows
    textAlign: 'center',
    fontWeight: '500',
  },
  loadingContainer: {
    padding: 50,
    justifyContent: 'center',
    alignItems: 'center',
  }
});