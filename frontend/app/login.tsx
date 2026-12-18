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
import {
  resendConfirmationMobile,
  signInWithRoleMobile,
  UserRole,
} from '../services/supabase';

export default function MobileLoginScreen() {
  const params = useLocalSearchParams<{ role?: string }>();
  const role: UserRole =
    params.role === 'mechanic' || params.role === 'admin' ? params.role : 'customer';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [unconfirmedEmail, setUnconfirmedEmail] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleLogin = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setUnconfirmedEmail(false);
    if (!email.trim() || !password) {
      setErrorMsg('Please enter your email address and password.');
      return;
    }

    setLoading(true);
    const res = await signInWithRoleMobile(email.trim(), password, role);
    setLoading(false);

    if (res.error || !res.session) {
      setErrorMsg(res.error || 'Authentication failed.');
      if (res.unconfirmedEmail) {
        setUnconfirmedEmail(true);
      }
      return;
    }

    const actualRole = res.session.profile.role;
    if (actualRole === 'admin') {
      router.replace('/(admin)/adminDashboard' as any);
    } else if (actualRole === 'mechanic') {
      router.replace('/(mechanic)/mechanicDashboard' as any);
    } else {
      router.replace('/(tabs)/dashboard' as any);
    }
  };

  const handleResendConfirmation = async () => {
    if (!email.trim()) return;
    setResending(true);
    setInfoMsg(null);
    const res = await resendConfirmationMobile(email.trim());
    setResending(false);
    if (res.ok) {
      setErrorMsg(null);
      setUnconfirmedEmail(false);
      setInfoMsg(res.message || 'Verification email sent.');
    } else {
      setErrorMsg(res.error || 'Could not resend verification email.');
    }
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
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  backgroundColor: '#EFF6FF',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons
                  name={
                    role === 'admin'
                      ? 'shield-checkmark'
                      : role === 'mechanic'
                      ? 'construct'
                      : 'car-sport'
                  }
                  size={20}
                  color="#2563EB"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>
                  {role === 'admin'
                    ? 'Admin Login'
                    : role === 'mechanic'
                    ? 'Mechanic Login'
                    : 'Customer Login'}
                </Text>
                <Text style={styles.subtitle}>
                  {role === 'admin'
                    ? 'Secure service center administration access'
                    : role === 'mechanic'
                    ? 'Access your assigned workshop jobs & estimates'
                    : 'Track your vehicles & approve repairs live'}
                </Text>
              </View>
            </View>

            {role === 'admin' && (
              <View style={styles.noticeBox}>
                <Ionicons name="lock-closed" size={14} color="#B45309" />
                <Text style={styles.noticeText}>
                  Restricted Admin Portal. Public admin registration is disabled.
                </Text>
              </View>
            )}

            {errorMsg && (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={16} color="#DC2626" />
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={styles.errorText}>{errorMsg}</Text>
                  {role !== 'admin' && errorMsg.toLowerCase().includes('no account found') && (
                    <TouchableOpacity
                      onPress={() =>
                        router.push({ pathname: '/register', params: { role } } as any)
                      }
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: '#2563EB' }}>
                        Register this email now →
                      </Text>
                    </TouchableOpacity>
                  )}
                  {unconfirmedEmail && (
                    <TouchableOpacity
                      onPress={() => void handleResendConfirmation()}
                      disabled={resending}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: '#2563EB' }}>
                        {resending ? 'Sending verification email...' : 'Resend Verification Email'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            )}

            {infoMsg && (
              <View
                style={[
                  styles.noticeBox,
                  { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' },
                ]}
              >
                <Ionicons name="checkmark-circle" size={16} color="#16A34A" />
                <Text style={[styles.noticeText, { color: '#16A34A' }]}>{infoMsg}</Text>
              </View>
            )}

            <View style={styles.field}>
              <Text style={styles.label}>Email Address</Text>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="Enter your email address"
                placeholderTextColor="#94A3B8"
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Password</Text>
              <View style={styles.passwordRow}>
                <TextInput
                  style={[styles.input, { flex: 1, borderWidth: 0 }]}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Enter password"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity
                  style={styles.eyeBtn}
                  onPress={() => setShowPassword((v) => !v)}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={18}
                    color="#64748B"
                  />
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              style={[styles.submitBtn, loading && { opacity: 0.7 }]}
              onPress={() => void handleLogin()}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.submitText}>
                  Sign In as {role.charAt(0).toUpperCase() + role.slice(1)}
                </Text>
              )}
            </TouchableOpacity>

            {role !== 'admin' && (
              <TouchableOpacity
                style={styles.registerLink}
                onPress={() =>
                  router.push({ pathname: '/register', params: { role } } as any)
                }
              >
                <Text style={styles.registerLinkText}>
                  Don&apos;t have a {role} account?{' '}
                  <Text style={{ color: '#2563EB', fontWeight: '700' }}>Register</Text>
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8FAFC' },
  container: { padding: 16, flexGrow: 1, justifyContent: 'center' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 20,
    gap: 14,
  },
  title: { fontSize: 20, fontWeight: '700', color: '#1E293B' },
  subtitle: { fontSize: 12, color: '#64748B', lineHeight: 18 },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  noticeText: { flex: 1, fontSize: 11, color: '#92400E' },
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
  field: { gap: 6 },
  label: { fontSize: 12, fontWeight: '600', color: '#1E293B' },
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
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
  },
  eyeBtn: { paddingHorizontal: 12, paddingVertical: 10 },
  submitBtn: {
    backgroundColor: '#2563EB',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  submitText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
  registerLink: { alignItems: 'center', paddingTop: 4 },
  registerLinkText: { fontSize: 12, color: '#64748B' },
});
