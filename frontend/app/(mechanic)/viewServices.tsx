import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  SafeAreaView, 
  ScrollView,
  Platform,
  Alert,
  TouchableOpacity,
  Image
} from 'react-native';

export default function ViewServices() {
  const [services, setServices] = useState([
    {
      id: 1,
      image: 'https://images.unsplash.com/photo-1621252179027-94459d278660?q=80&w=200&auto=format&fit=crop', // placeholder bike repair img
      name: 'Rohit Bike Service',
      description: 'Rohit Bike Service',
      category: 'Bike',
      deliveryTime: '1',
      minPrice: '500',
      status: 'Active'
    }
  ]);

  const handleDelete = (id: number) => {
    if (Platform.OS === 'web') {
      if (window.confirm("Are you sure you want to delete this service?")) {
        setServices(services.filter(s => s.id !== id));
      }
    } else {
      Alert.alert(
        "Delete Service",
        "Are you sure you want to delete this service?",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Delete", onPress: () => setServices(services.filter(s => s.id !== id)), style: "destructive" }
        ]
      );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>My Services</Text>
          </View>

          <ScrollView horizontal contentContainerStyle={{ flexGrow: 1 }}>
            <View style={styles.table}>
              {/* Header Row */}
              <View style={styles.tableHeaderRow}>
                <Text style={[styles.headerCell, { flex: 1.5 }]}>Service</Text>
                <Text style={[styles.headerCell, { flex: 2 }]}>Service Name</Text>
                <Text style={[styles.headerCell, { flex: 2 }]}>Description</Text>
                <Text style={[styles.headerCell, { flex: 1.5 }]}>Category</Text>
                <Text style={[styles.headerCell, { flex: 1.5 }]}>Delivery Time</Text>
                <Text style={[styles.headerCell, { flex: 1.5 }]}>Min. Price</Text>
                <Text style={[styles.headerCell, { flex: 1 }]}>Status</Text>
                <Text style={[styles.headerCell, { flex: 1 }]}>Action</Text>
              </View>

              {/* Data Rows */}
              <ScrollView showsVerticalScrollIndicator={false}>
                {services.map((item) => (
                  <View key={item.id} style={styles.tableRow}>
                    <View style={[styles.cellContainer, { flex: 1.5 }]}>
                      <Image source={{ uri: item.image }} style={styles.serviceImage} />
                    </View>
                    <Text style={[styles.cell, { flex: 2 }]}>{item.name}</Text>
                    <Text style={[styles.cell, { flex: 2 }]}>{item.description}</Text>
                    <Text style={[styles.cell, { flex: 1.5 }]}>{item.category}</Text>
                    <Text style={[styles.cell, { flex: 1.5 }]}>{item.deliveryTime}</Text>
                    <Text style={[styles.cell, { flex: 1.5 }]}>{item.minPrice}</Text>
                    <Text style={[styles.cell, { flex: 1 }]}>{item.status}</Text>
                    <View style={[styles.cellContainer, { flex: 1 }]}>
                      <TouchableOpacity style={styles.deleteButton} onPress={() => handleDelete(item.id)}>
                        <Text style={styles.deleteButtonText}>Delete</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
                
                {services.length === 0 && (
                  <View style={styles.emptyContainer}>
                    <Text style={styles.emptyText}>No services found</Text>
                  </View>
                )}
              </ScrollView>
            </View>
          </ScrollView>

        </View>

      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#1a1a1a', // Dashboard dark background
  },
  container: {
    flex: 1,
    padding: 20,
    alignItems: 'center',
  },
  card: {
    backgroundColor: '#fff',
    width: '100%',
    minHeight: 400,
    borderRadius: 10,
    overflow: 'hidden',
  },
  cardHeader: {
    backgroundColor: '#ea580c', // Orange
    paddingVertical: 15,
    alignItems: 'center',
  },
  cardTitle: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
  },
  table: {
    minWidth: 1000,
    width: '100%',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    backgroundColor: '#ea580c', // Orange
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderTopWidth: 2,
    borderTopColor: '#fff', // Small white separation from title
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
    color: '#ea580c', // Orange text
    textAlign: 'center',
    fontWeight: '500',
  },
  serviceImage: {
    width: 80,
    height: 50,
    borderRadius: 4,
    backgroundColor: '#f0f0f0',
  },
  deleteButton: {
    backgroundColor: '#ea580c',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  deleteButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    color: '#999',
    fontSize: 16,
  }
});
