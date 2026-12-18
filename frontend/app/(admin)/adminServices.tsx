import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Platform, ActivityIndicator } from 'react-native';

// Using mock data matching the screenshot
const MOCK_SERVICES = [
  {
    id: 1,
    image: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?ixlib=rb-1.2.1&auto=format&fit=crop&w=150&q=80',
    serviceName: 'Special Bike Servicing',
    description: 'Special Bike Servicing',
    shopName: 'Firoz Automobiles',
    expert: 'Firoz Khan',
    category: 'Bike',
    deliveryTime: '1',
    minPrice: '200',
    status: 'Active',
    textColor: '#333' // Dark gray/black for first row
  },
  {
    id: 2,
    image: 'https://images.unsplash.com/photo-1605810230434-7631ac76ec81?ixlib=rb-1.2.1&auto=format&fit=crop&w=150&q=80',
    serviceName: 'Deep Car Servicing',
    description: 'We perform deep car cleaning activities using different professional tools',
    shopName: 'Firoz Automobiles',
    expert: 'Firoz Khan',
    category: 'Car',
    deliveryTime: '7',
    minPrice: '1500',
    status: 'Active',
    textColor: '#e05828' // Orange for second row to match image precisely
  }
];

export default function AdminServices() {
  const [services, setServices] = useState(MOCK_SERVICES);
  const [loading, setLoading] = useState(false);

  // In a real app, we would fetch services here
  // useEffect(() => {
  //   const fetchServices = async () => { ... }
  // }, []);

  const handleDelete = (id: number) => {
    if (Platform.OS === 'web') {
      if (window.confirm("Are you sure you want to delete this service?")) {
        setServices(services.filter(s => s.id !== id));
      }
    } else {
      // Alert for mobile
    }
  };

  return (
    <View style={styles.container}>
      {/* Table Header / Title */}
      <View style={styles.titleContainer}>
        <Text style={styles.titleText}>All Services</Text>
      </View>

      {/* Main Table */}
      <ScrollView horizontal contentContainerStyle={{ flexGrow: 1 }}>
        <View style={styles.table}>
          {/* Header Row */}
          <View style={styles.tableHeaderRow}>
            <Text style={[styles.headerCell, { flex: 1 }]}>Service</Text>
            <Text style={[styles.headerCell, { flex: 1.5 }]}>Service Name</Text>
            <Text style={[styles.headerCell, { flex: 2.5 }]}>Description</Text>
            <Text style={[styles.headerCell, { flex: 1.5 }]}>Shop Name</Text>
            <Text style={[styles.headerCell, { flex: 1 }]}>Mechanic</Text>
            <Text style={[styles.headerCell, { flex: 1 }]}>Category</Text>
            <Text style={[styles.headerCell, { flex: 1 }]}>Delivery Time</Text>
            <Text style={[styles.headerCell, { flex: 1 }]}>Status</Text>
            <Text style={[styles.headerCell, { flex: 1 }]}>Min Prize</Text>
            <Text style={[styles.headerCell, { flex: 1 }]}>Actions</Text>
          </View>

          {/* Table Body */}
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#FF7A00" />
            </View>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false}>
              {services.map((item, index) => (
                <View 
                  key={item.id} 
                  style={[styles.tableRow, index % 2 === 0 ? styles.evenRow : styles.oddRow]}
                >
                  <View style={[styles.cell, { flex: 1 }]}>
                    <Image source={{ uri: item.image }} style={styles.serviceImage} />
                  </View>
                  
                  <Text style={[styles.cell, styles.cellText, { flex: 1.5, color: item.textColor || '#333' }]}>{item.serviceName}</Text>
                  <Text style={[styles.cell, styles.cellText, { flex: 2.5, color: item.textColor || '#333' }]}>{item.description}</Text>
                  <Text style={[styles.cell, styles.cellText, { flex: 1.5, color: item.textColor || '#333' }]}>{item.shopName}</Text>
                  <Text style={[styles.cell, styles.cellText, { flex: 1, color: item.textColor || '#333' }]}>{item.expert}</Text>
                  <Text style={[styles.cell, styles.cellText, { flex: 1, color: item.textColor || '#333' }]}>{item.category}</Text>
                  <Text style={[styles.cell, styles.cellText, { flex: 1, color: item.textColor || '#333' }]}>{item.deliveryTime}</Text>
                  <Text style={[styles.cell, styles.cellText, { flex: 1, color: item.textColor || '#333' }]}>{item.status}</Text>
                  <View style={[styles.cell, { flex: 1 }]}>
                    {item.id === 1 ? (
                      <View style={styles.priceTag}>
                        <Text style={styles.priceText}>{item.minPrice}</Text>
                      </View>
                    ) : (
                      <Text style={[styles.cellText, { color: item.textColor || '#333', fontWeight: 'bold' }]}>{item.minPrice}</Text>
                    )}
                  </View>
                  <View style={[styles.cell, styles.actionCell, { flex: 1 }]}>
                    <TouchableOpacity style={[styles.actionButton, styles.deleteButton]} onPress={() => handleDelete(item.id)}>
                      <Text style={styles.actionButtonText}>Delete</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </ScrollView>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff', 
    padding: 0, // removed padding for full page width
  },
  titleContainer: {
    backgroundColor: '#FF7A00', 
    paddingVertical: 15,
    alignItems: 'center',
    width: '100%', // make it span full width
  },
  titleText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  table: {
    minWidth: 1000, 
    width: '100%', // added 100% width
    backgroundColor: '#fff',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    backgroundColor: '#FF7A00', 
    paddingVertical: 12,
    paddingHorizontal: 10,
  },
  headerCell: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 13,
    textAlign: 'center',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 15,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    alignItems: 'center',
  },
  evenRow: {
    backgroundColor: '#f9f9f9',
  },
  oddRow: {
    backgroundColor: '#ffffff',
  },
  cell: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 5,
  },
  cellText: {
    fontSize: 13,
    color: '#333',
    textAlign: 'center',
  },
  serviceImage: {
    width: 80,
    height: 50,
    borderRadius: 4,
    resizeMode: 'cover',
  },
  priceTag: {
    backgroundColor: '#3b82f6', 
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 4,
  },
  priceText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 13,
  },
  actionCell: {
    flexDirection: 'row',
    gap: 5,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  actionButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 4,
    marginBottom: 4,
  },
  deleteButton: {
    backgroundColor: '#FF7A00', 
  },
  actionButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 11,
  },
  loadingContainer: {
    padding: 50,
    justifyContent: 'center',
    alignItems: 'center',
  }
});
