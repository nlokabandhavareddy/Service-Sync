import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  SafeAreaView, 
  ScrollView,
  Platform,
  Alert,
  TouchableOpacity
} from 'react-native';

export default function ViewAppointments() {
  const [appointments, setAppointments] = useState([
    {
      id: 1,
      service: 'Brakes',
      serviceName: 'Brake Pad Replacement',
      category: 'Repair',
      customerName: 'John Doe',
      customerContact: '1234567890',
      vehicleName: 'Honda Civic',
      vehicleRegNo: 'AB12CD3456',
      issueDesc: 'Squeaking noise',
      appointmentTime: '10:00 AM, 25 Aug',
      status: 'Confirmed',
      servicingStatus: 'Pending',
      amount: '1500',
      jobCard: 'Generated'
    }
  ]);

  const handleAction = (id: number) => {
    if (Platform.OS === 'web') {
      window.alert("Action clicked for appointment " + id);
    } else {
      Alert.alert("Action", "Action clicked for appointment " + id);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Service Centers Appointments</Text>
          </View>

          <ScrollView horizontal contentContainerStyle={{ flexGrow: 1 }}>
            <View style={styles.table}>
              {/* Header Row */}
              <View style={styles.tableHeaderRow}>
                <Text style={[styles.headerCell, { flex: 1 }]}>Service</Text>
                <Text style={[styles.headerCell, { flex: 1.2 }]}>Service Name</Text>
                <Text style={[styles.headerCell, { flex: 1 }]}>Category</Text>
                <Text style={[styles.headerCell, { flex: 1 }]}>Customer Name</Text>
                <Text style={[styles.headerCell, { flex: 1 }]}>Customer Contact</Text>
                <Text style={[styles.headerCell, { flex: 1.2 }]}>Vehicle Name</Text>
                <Text style={[styles.headerCell, { flex: 1 }]}>Vehicle Reg No.</Text>
                <Text style={[styles.headerCell, { flex: 1.2 }]}>Issue Description</Text>
                <Text style={[styles.headerCell, { flex: 1 }]}>Appointment Time</Text>
                <Text style={[styles.headerCell, { flex: 0.8 }]}>Status</Text>
                <Text style={[styles.headerCell, { flex: 0.8 }]}>Servicing Status</Text>
                <Text style={[styles.headerCell, { flex: 1 }]}>Servicing Amount (₹)</Text>
                <Text style={[styles.headerCell, { flex: 0.8 }]}>Job Card</Text>
                <Text style={[styles.headerCell, { flex: 0.8 }]}>Action</Text>
              </View>

              {/* Data Rows */}
              <ScrollView showsVerticalScrollIndicator={false}>
                {appointments.map((item) => (
                  <View key={item.id} style={styles.tableRow}>
                    <Text style={[styles.cell, { flex: 1 }]}>{item.service}</Text>
                    <Text style={[styles.cell, { flex: 1.2 }]}>{item.serviceName}</Text>
                    <Text style={[styles.cell, { flex: 1 }]}>{item.category}</Text>
                    <Text style={[styles.cell, { flex: 1 }]}>{item.customerName}</Text>
                    <Text style={[styles.cell, { flex: 1 }]}>{item.customerContact}</Text>
                    <Text style={[styles.cell, { flex: 1.2 }]}>{item.vehicleName}</Text>
                    <Text style={[styles.cell, { flex: 1 }]}>{item.vehicleRegNo}</Text>
                    <Text style={[styles.cell, { flex: 1.2 }]}>{item.issueDesc}</Text>
                    <Text style={[styles.cell, { flex: 1 }]}>{item.appointmentTime}</Text>
                    <Text style={[styles.cell, { flex: 0.8 }]}>{item.status}</Text>
                    <Text style={[styles.cell, { flex: 0.8 }]}>{item.servicingStatus}</Text>
                    <Text style={[styles.cell, { flex: 1 }]}>{item.amount}</Text>
                    <Text style={[styles.cell, { flex: 0.8 }]}>{item.jobCard}</Text>
                    <View style={[styles.cellContainer, { flex: 0.8 }]}>
                      <TouchableOpacity style={styles.actionButton} onPress={() => handleAction(item.id)}>
                        <Text style={styles.actionButtonText}>Update</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
                
                {appointments.length === 0 && (
                  <View style={styles.emptyContainer}>
                    <Text style={styles.emptyText}>No appointments found</Text>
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
    padding: 10,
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
    minWidth: 1600, // Very wide table to fit all columns without overlapping
    width: '100%',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    backgroundColor: '#ea580c', // Orange
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderTopWidth: 2,
    borderTopColor: '#fff', 
  },
  headerCell: {
    color: '#333',
    fontWeight: 'bold',
    fontSize: 12,
    textAlign: 'center',
    paddingHorizontal: 2,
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
    fontSize: 12,
    color: '#ea580c', // Orange text
    textAlign: 'center',
    fontWeight: '500',
    paddingHorizontal: 2,
  },
  actionButton: {
    backgroundColor: '#ea580c',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 4,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 11,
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
