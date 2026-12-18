import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Header from '../components/Header';
import { safeGoBack } from '../services/navigation';
import { registerUserMobile } from '../services/supabase';

export default function MobileRegisterScreen() {
  const params = useLocalSearchParams<{ role?: string }>();
  const role: 'customer' | 'mechanic' =
    params.role === 'mechanic' ? 'mechanic' : 'customer';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [experience, setExperience] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [serviceCenterName, setServiceCenterName] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleRegister = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!fullName.trim() || !email.trim() || !phone.trim() || !password) {
      setErrorMsg('Please fill in all required fields.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setLoading(true);
    const res = await registerUserMobile({
      role,
      fullName,
      email,
      phone,
      password,
      address,
      city,
      state: stateName,
      postalCode,
      experience,
      specialization,
      serviceCenterDetails: serviceCenterName,
    });
    setLoading(false);

    if (!res.ok) {
      setErrorMsg(res.error || 'Registration failed.');
      return;
    }
    if (res.autoSignedIn) {
      router.replace(
        (role === 'mechanic'
          ? '/(mechanic)/mechanicDashboard'
          : '/(tabs)/dashboard') as any
      );
      return;
    }
    setSuccessMsg(res.message || 'Account created successfully.');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <Header />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
          <TouchableOpacity
            onPress={() => safeGoBack('/select-role')}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 12 }}
          >
            <Ionicons name="chevron-back" size={16} color="#2563EB" />
            <Text style={{ fontSize: 12, fontWeight: '600', color: '#2563EB' }}>
              Back to Role Selection
            </Text>
          </TouchableOpacity>
          <View style={styles.card}>
            <Text style={styles.title}>
              {role === 'mechanic' ? 'Mechanic Registration' : 'Customer Registration'}
            </Text>
            <Text style={styles.subtitle}>
              {role === 'mechanic'
                ? 'Create your technician account synced with ServiceSync Web.'
                : 'Create your vehicle owner account synced with ServiceSync Web.'}
            </Text>

            {errorMsg && (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={16} color="#DC2626" />
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            )}

            {successMsg && (
              <View style={styles.successBox}>
                <Ionicons name="checkmark-circle" size={16} color="#16A34A" />
                <Text style={styles.successText}>{successMsg}</Text>
              </View>
            )}

            <TextInput
              style={styles.input}
              placeholder="Full Name"
              placeholderTextColor="#94A3B8"
              value={fullName}
              onChangeText={setFullName}
            />
            <TextInput
              style={styles.input}
              placeholder="Email Address"
              placeholderTextColor="#94A3B8"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <TextInput
              style={styles.input}
              placeholder="Phone Number"
              placeholderTextColor="#94A3B8"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
            <TextInput
              style={styles.input}
              placeholder="Password (min 6 chars)"
              placeholderTextColor="#94A3B8"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
            <TextInput
              style={styles.input}
              placeholder="Confirm Password"
              placeholderTextColor="#94A3B8"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
            />
            <TextInput
              style={styles.input}
              placeholder="Street Address"
              placeholderTextColor="#94A3B8"
              value={address}
              onChangeText={setAddress}
            />

            {role === 'customer' ? (
              <View style={styles.row}>
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="City"
                  placeholderTextColor="#94A3B8"
                  value={city}
                  onChangeText={setCity}
                />
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="State"
                  placeholderTextColor="#94A3B8"
                  value={stateName}
                  onChangeText={setStateName}
                />
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="ZIP"
                  placeholderTextColor="#94A3B8"
                  value={postalCode}
                  onChangeText={setPostalCode}
                />
              </View>
            ) : (
              <>
                <TextInput
                  style={styles.input}
                  placeholder="Experience (e.g. 6 Years ASE)"
                  placeholderTextColor="#94A3B8"
                  value={experience}
                  onChangeText={setExperience}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Specialization (e.g. Brakes & Diagnostics)"
                  placeholderTextColor="#94A3B8"
                  value={specialization}
                  onChangeText={setSpecialization}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Service Center Name"
                  placeholderTextColor="#94A3B8"
                  value={serviceCenterName}
                  onChangeText={setServiceCenterName}
                />
              </>
            )}

            <TouchableOpacity
              style={[styles.submitBtn, loading && { opacity: 0.7 }]}
              onPress={() => void handleRegister()}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.submitText}>Create Account</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.loginLink}
              onPress={() => router.push({ pathname: '/login', params: { role } } as any)}
            >
              <Text style={styles.loginLinkText}>
                Already have an account?{' '}
                <Text style={{ color: '#2563EB', fontWeight: '700' }}>Sign In</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8FAFC' },
  container: { padding: 16, paddingBottom: 32 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 20,
    gap: 12,
  },
  title: { fontSize: 20, fontWeight: '700', color: '#1E293B' },
  subtitle: { fontSize: 12, color: '#64748B', lineHeight: 17 },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  errorText: { flex: 1, fontSize: 12, color: '#DC2626' },
  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  successText: { flex: 1, fontSize: 12, color: '#16A34A' },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#1E293B',
  },
  row: { flexDirection: 'row', gap: 8 },
  submitBtn: {
    backgroundColor: '#2563EB',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  submitText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
  loginLink: { alignItems: 'center', paddingTop: 4 },
  loginLinkText: { fontSize: 12, color: '#64748B' },
});
