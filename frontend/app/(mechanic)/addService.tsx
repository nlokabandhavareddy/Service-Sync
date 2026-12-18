import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  SafeAreaView, 
  ScrollView,
  Platform,
  Alert
} from 'react-native';
import { theme } from '../../theme';
import { Ionicons } from '@expo/vector-icons';

export default function AddService() {
  const [serviceName, setServiceName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [deliveryTime, setDeliveryTime] = useState('');
  const [minPrice, setMinPrice] = useState('');

  const handleAddService = () => {
    if (Platform.OS === 'web') {
      window.alert('Service Added successfully!');
    } else {
      Alert.alert('Success', 'Service Added successfully!');
    }
  };

  const renderImageUpload = (label: string) => (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.uploadRow}>
        <TouchableOpacity style={styles.chooseFileButton}>
          <Text style={styles.chooseFileText}>Choose File</Text>
        </TouchableOpacity>
        <Text style={styles.noFileText}>No file chosen</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Add Service</Text>
          </View>

          <View style={styles.cardBody}>
            <View style={styles.row}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Service Name</Text>
                <TextInput 
                  style={styles.input} 
                  value={serviceName}
                  onChangeText={setServiceName}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Service Description</Text>
                <TextInput 
                  style={styles.input} 
                  placeholder="enter description.."
                  placeholderTextColor="#999"
                  value={description}
                  onChangeText={setDescription}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Service Category</Text>
                <View style={styles.pickerContainer}>
                  <TextInput 
                    style={[styles.input, { borderRightWidth: 0, borderTopRightRadius: 0, borderBottomRightRadius: 0, flex: 1 }]} 
                    placeholder="Select Category"
                    placeholderTextColor="#999"
                    value={category}
                    onChangeText={setCategory}
                  />
                  <View style={styles.pickerIcon}>
                    <Ionicons name="chevron-down" size={20} color="#666" />
                  </View>
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Delivery Time</Text>
                <TextInput 
                  style={styles.input} 
                  value={deliveryTime}
                  onChangeText={setDeliveryTime}
                />
              </View>
            </View>

            <View style={[styles.row, { marginTop: 20 }]}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Minimum Price</Text>
                <TextInput 
                  style={styles.input} 
                  keyboardType="numeric"
                  value={minPrice}
                  onChangeText={setMinPrice}
                />
              </View>

              {renderImageUpload("Select service Image 1")}
              {renderImageUpload("Select service Image 2")}
              {renderImageUpload("Select service Image 3")}
            </View>

            <View style={styles.buttonContainer}>
              <TouchableOpacity style={styles.addButton} onPress={handleAddService}>
                <Text style={styles.addButtonText}>Add Service</Text>
              </TouchableOpacity>
            </View>

          </View>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#1a1a1a', // Assuming dark theme for dashboard background
  },
  container: {
    padding: 20,
    alignItems: 'center',
  },
  card: {
    backgroundColor: '#fff',
    width: '100%',
    maxWidth: 1200,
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
    fontSize: 18,
    fontWeight: 'bold',
  },
  cardBody: {
    padding: 30,
  },
  row: {
    flexDirection: Platform.OS === 'web' && window.innerWidth > 768 ? 'row' : 'column',
    justifyContent: 'space-between',
    gap: 15,
  },
  inputGroup: {
    flex: 1,
    marginBottom: Platform.OS === 'web' && window.innerWidth > 768 ? 0 : 15,
  },
  label: {
    color: '#ea580c',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 5,
    height: 40,
    paddingHorizontal: 12,
    fontSize: 14,
    color: '#333',
  },
  pickerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pickerIcon: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderLeftWidth: 0,
    borderTopRightRadius: 5,
    borderBottomRightRadius: 5,
    height: 40,
    paddingHorizontal: 10,
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  uploadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 5,
    height: 40,
  },
  chooseFileButton: {
    backgroundColor: '#f3f4f6',
    height: '100%',
    paddingHorizontal: 15,
    justifyContent: 'center',
    borderRightWidth: 1,
    borderRightColor: '#e5e7eb',
    borderTopLeftRadius: 5,
    borderBottomLeftRadius: 5,
  },
  chooseFileText: {
    color: '#4b5563',
    fontSize: 13,
  },
  noFileText: {
    color: '#9ca3af',
    fontSize: 13,
    paddingHorizontal: 15,
  },
  buttonContainer: {
    alignItems: 'center',
    marginTop: 40,
    marginBottom: 10,
  },
  addButton: {
    backgroundColor: '#ea580c',
    paddingVertical: 10,
    paddingHorizontal: 30,
    borderRadius: 5,
  },
  addButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  }
});
