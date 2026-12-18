import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, Platform, StatusBar, TextInput, Alert, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { apiCall } from '../../services/api';

export default function RegisterAdmin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!email || !password) {
      if (Platform.OS === 'web') window.alert("Please fill in all fields.");
      else Alert.alert("Error", "Please fill in all fields.");
      return;
    }

    try {
      setLoading(true);
      // Since the UI only has Email and Password, we'll derive a name from the email
      // if the backend requires it.
      await apiCall('/admin/register', 'POST', {
        name: email.split('@')[0], 
        email,
        password,
        role: 'ADMIN'
      });
      
      if (Platform.OS === 'web') {
        window.alert("New Admin registered successfully!");
      } else {
        Alert.alert("Success", "New Admin registered successfully!");
      }
      setEmail('');
      setPassword('');
    } catch (error: any) {
      if (Platform.OS === 'web') window.alert(error.message || "Registration failed");
      else Alert.alert("Error", error.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />

      <View style={styles.container}>
        <View style={styles.cardContainer}>
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardHeaderText}>Admin Register</Text>
            </View>

            <View style={styles.formContent}>
              <Text style={styles.label}>Email Id</Text>
              <TextInput 
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="admin100@gmail.com"
                placeholderTextColor="#999"
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <Text style={styles.label}>Password</Text>
              <TextInput 
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />

              <View style={styles.buttonContainer}>
                <TouchableOpacity 
                  style={[styles.registerButton, loading && { opacity: 0.7 }]} 
                  onPress={handleRegister}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Text style={styles.registerButtonText}>Register</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#202020', // Dark background from screenshot
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    marginTop: -80, // slightly elevate to match visual center
  },
  cardContainer: {
    shadowColor: '#ea580c',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 20,
    elevation: 15,
    borderRadius: 15,
  },
  card: {
    backgroundColor: '#262626', // slightly lighter dark color for card
    width: 400,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#3a3a3a',
    padding: 5,
  },
  cardHeader: {
    backgroundColor: '#ea580c', // Orange
    paddingVertical: 12,
    alignItems: 'center',
    margin: 15,
    marginBottom: 5,
    borderRadius: 8,
  },
  cardHeaderText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  formContent: {
    padding: 25,
    paddingTop: 10,
  },
  label: {
    color: '#ea580c', // Orange label text
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
    marginTop: 15,
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 5,
    paddingVertical: 10,
    paddingHorizontal: 15,
    fontSize: 16,
    color: '#333',
  },
  buttonContainer: {
    alignItems: 'center',
    marginTop: 25,
    marginBottom: 10,
  },
  registerButton: {
    backgroundColor: '#ea580c', // Orange
    paddingVertical: 10,
    paddingHorizontal: 40,
    borderRadius: 5,
  },
  registerButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  }
});
