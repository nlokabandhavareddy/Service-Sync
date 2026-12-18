import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, Modal } from 'react-native';

const MOCK_APPOINTMENTS = [
  {
    id: 1,
    image: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?ixlib=rb-1.2.1&auto=format&fit=crop&w=150&q=80',
    serviceName: 'Special Bike Servicing',
    category: 'Bike',
    shopName: 'Firoz Automobiles',
    expert: 'Firoz Khan',
    customerName: 'Murad Ali',
    customerContact: '1234567890',
    vehicleName: 'Yahama FZ-X',
    vehicleReg: 'MH03DW1728',
    issue: 'brake pad change, new back tyre, oil filter',
    time: '2024-08-12\n09:00 - 10:00 am',
    status: 'Booked & Paid',
    servicingStatus: 'Done',
    amount: '3000',
    textColor: '#e05828' // Orange
  },
  {
    id: 2,
    image: 'https://images.unsplash.com/photo-1605810230434-7631ac76ec81?ixlib=rb-1.2.1&auto=format&fit=crop&w=150&q=80',
    serviceName: 'Bike Service By Vitthal',
    category: 'Bike',
    shopName: 'Vitthal AutoMobile',
    expert: 'Vitthal Kumar',
    customerName: 'Rutuja Kumar',
    customerContact: '4564838382',
    vehicleName: 'Yahama FZ-X',
    vehicleReg: 'MH03DW1728',
    issue: 'back tyre change, oil filter, brake pad not working',
    time: '2024-08-12\n01:00 - 02:00 pm',
    status: 'Booked & Paid',
    servicingStatus: 'Done',
    amount: '1000',
    textColor: '#333' // Dark
  },
  {
    id: 3,
    image: 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?ixlib=rb-1.2.1&auto=format&fit=crop&w=150&q=80',
    serviceName: 'Deep Car Servicing',
    category: 'Car',
    shopName: 'Firoz Automobiles',
    expert: 'Firoz Khan',
    customerName: 'Murad Ali',
    customerContact: '1234567890',
    vehicleName: 'Hyundai Creta',
    vehicleReg: 'MH04AB1234',
    issue: 'full interior cleaning, oil change, AC service',
    time: '2024-08-13\n09:00 - 10:00 am',
    status: 'Booked & Paid',
    servicingStatus: 'Done',
    amount: '4500',
    textColor: '#e05828' // Orange
  }
];

export default function AdminAppointments() {
  const [appointments] = useState(MOCK_APPOINTMENTS);
  const [selectedJob, setSelectedJob] = useState<any>(null);

  return (
    <View style={styles.container}>
      <View style={styles.titleContainer}>
        <Text style={styles.titleText}>My Appointments</Text>
      </View>

      <ScrollView horizontal contentContainerStyle={{ flexGrow: 1 }}>
        <View style={styles.table}>
          <View style={styles.tableHeaderRow}>
            <Text style={[styles.headerCell, { width: 80 }]}>Service</Text>
            <Text style={[styles.headerCell, { width: 100 }]}>Service Name</Text>
            <Text style={[styles.headerCell, { width: 80 }]}>Category</Text>
            <Text style={[styles.headerCell, { width: 100 }]}>Shop Name</Text>
            <Text style={[styles.headerCell, { width: 80 }]}>Service Expert</Text>
            <Text style={[styles.headerCell, { width: 90 }]}>Customer Name</Text>
            <Text style={[styles.headerCell, { width: 100 }]}>Customer Contact</Text>
            <Text style={[styles.headerCell, { width: 90 }]}>Vehicle Name</Text>
            <Text style={[styles.headerCell, { width: 100 }]}>Vehicle Reg No.</Text>
            <Text style={[styles.headerCell, { width: 180 }]}>Issue Description</Text>
            <Text style={[styles.headerCell, { width: 100 }]}>Appointment Time</Text>
            <Text style={[styles.headerCell, { width: 70 }]}>Status</Text>
            <Text style={[styles.headerCell, { width: 70 }]}>Servicing Status</Text>
            <Text style={[styles.headerCell, { width: 70 }]}>Amount (₹)</Text>
            <Text style={[styles.headerCell, { width: 80 }]}>Job Card</Text>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {appointments.map((item, index) => (
              <View 
                key={item.id} 
                style={[styles.tableRow, index % 2 === 0 ? styles.evenRow : styles.oddRow]}
              >
                <View style={[styles.cell, { width: 80 }]}>
                  <Image source={{ uri: item.image }} style={styles.serviceImage} />
                </View>
                <Text style={[styles.cell, styles.cellText, { width: 100, color: item.textColor }]}>{item.serviceName}</Text>
                <Text style={[styles.cell, styles.cellText, { width: 80, color: item.textColor }]}>{item.category}</Text>
                <Text style={[styles.cell, styles.cellText, { width: 100, color: item.textColor }]}>{item.shopName}</Text>
                <Text style={[styles.cell, styles.cellText, { width: 80, color: item.textColor }]}>{item.expert}</Text>
                <Text style={[styles.cell, styles.cellText, { width: 90, color: item.textColor }]}>{item.customerName}</Text>
                <Text style={[styles.cell, styles.cellText, { width: 100, color: item.textColor }]}>{item.customerContact}</Text>
                <Text style={[styles.cell, styles.cellText, { width: 90, color: item.textColor }]}>{item.vehicleName}</Text>
                <Text style={[styles.cell, styles.cellText, { width: 100, color: item.textColor }]}>{item.vehicleReg}</Text>
                <Text style={[styles.cell, styles.cellText, { width: 180, color: item.textColor }]}>{item.issue}</Text>
                <Text style={[styles.cell, styles.cellText, { width: 100, color: item.textColor }]}>{item.time}</Text>
                <Text style={[styles.cell, styles.cellText, { width: 70, color: item.textColor }]}>{item.status}</Text>
                <Text style={[styles.cell, styles.cellText, { width: 70, color: item.textColor }]}>{item.servicingStatus}</Text>
                <Text style={[styles.cell, styles.cellText, { width: 70, color: item.textColor }]}>{item.amount}</Text>
                <View style={[styles.cell, { width: 80 }]}>
                  <TouchableOpacity style={styles.viewButton} onPress={() => setSelectedJob(item)}>
                    <Text style={styles.viewButtonText}>View</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </ScrollView>
        </View>
      </ScrollView>

      {/* Job Card Modal */}
      <Modal visible={!!selectedJob} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Job Card Details</Text>
              <TouchableOpacity onPress={() => setSelectedJob(null)} style={styles.closeButton}>
                <Text style={styles.closeButtonText}>X</Text>
              </TouchableOpacity>
            </View>
            
            {selectedJob && (
              <ScrollView style={styles.modalBody}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Service Name:</Text>
                  <Text style={styles.detailValue}>{selectedJob.serviceName}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Shop & Expert:</Text>
                  <Text style={styles.detailValue}>{selectedJob.shopName} ({selectedJob.expert})</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Customer:</Text>
                  <Text style={styles.detailValue}>{selectedJob.customerName} ({selectedJob.customerContact})</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Vehicle:</Text>
                  <Text style={styles.detailValue}>{selectedJob.vehicleName} - {selectedJob.vehicleReg}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Appointment:</Text>
                  <Text style={styles.detailValue}>{selectedJob.time.replace('\n', ' ')}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Issues:</Text>
                  <Text style={styles.detailValue}>{selectedJob.issue}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Amount:</Text>
                  <Text style={styles.detailValue}>₹{selectedJob.amount}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Status:</Text>
                  <Text style={styles.detailValue}>{selectedJob.status} ({selectedJob.servicingStatus})</Text>
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
  },
  titleContainer: {
    backgroundColor: '#FF7A00',
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  titleText: {
    color: '#333',
    fontSize: 24,
    fontWeight: 'bold',
  },
  table: {
    minWidth: 1400,
    backgroundColor: '#fff',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    backgroundColor: '#FF7A00',
    paddingVertical: 12,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    alignItems: 'flex-end',
  },
  headerCell: {
    color: '#333',
    fontWeight: 'bold',
    fontSize: 12,
    textAlign: 'center',
    paddingHorizontal: 4,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    alignItems: 'center',
  },
  evenRow: {
    backgroundColor: '#ffffff',
  },
  oddRow: {
    backgroundColor: '#f0f0f0',
  },
  cell: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  cellText: {
    fontSize: 12,
    textAlign: 'center',
    fontWeight: 'bold',
  },
  serviceImage: {
    width: 60,
    height: 40,
    borderRadius: 4,
    resizeMode: 'cover',
  },
  viewButton: {
    backgroundColor: '#3b82f6', // Blue color for View button
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  viewButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxWidth: 500,
    backgroundColor: '#fff',
    borderRadius: 8,
    overflow: 'hidden',
    elevation: 5,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 5,
  },
  modalHeader: {
    backgroundColor: '#FF7A00',
    padding: 15,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  closeButton: {
    backgroundColor: 'rgba(0,0,0,0.2)',
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  modalBody: {
    padding: 20,
    maxHeight: 400,
  },
  detailRow: {
    flexDirection: 'row',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  detailLabel: {
    width: 120,
    fontWeight: 'bold',
    color: '#666',
    fontSize: 14,
  },
  detailValue: {
    flex: 1,
    color: '#333',
    fontSize: 14,
    fontWeight: '500',
  }
});
