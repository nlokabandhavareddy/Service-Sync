'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Profile, UserRole } from '@/types/database';
import { store } from '@/lib/supabase/client';

export interface AuthResult {
  error?: string;
  pendingApproval?: boolean;
  inactiveAccount?: boolean;
  requiresEmailConfirmation?: boolean;
  role?: UserRole;
  approvalStatus?: 'pending' | 'approved' | 'rejected';
}

export interface CustomerRegisterParams {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  address: string;
  city?: string;
  state?: string;
  postalCode?: string;
}

export interface MechanicRegisterParams {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  experience: string;
  specialization: string;
  serviceCenterDetails: string;
  address?: string;
  garageId?: string;
}

interface AuthContextType {
  user: Profile | null;
  role: UserRole | null;
  loading: boolean;
  isAuthenticated: boolean;
  isSupabaseAuthActive: boolean;
  signInWithRole: (
    email: string,
    password: string,
    expectedRole: UserRole,
    rememberMe?: boolean
  ) => Promise<AuthResult>;
  registerCustomer: (params: CustomerRegisterParams) => Promise<AuthResult>;
  registerMechanic: (params: MechanicRegisterParams) => Promise<AuthResult>;
  resetPassword: (email: string) => Promise<{ error?: string }>;
  resendConfirmationEmail: (email: string) => Promise<{ error?: string }>;
  updatePassword: (newPassword: string) => Promise<{ error?: string }>;
  refreshProfile: () => Promise<Profile | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const REMEMBER_EMAIL_KEY = 'servicesync_remembered_email';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const loadAuthenticatedProfile = useCallback(async (): Promise<Profile | null> => {
    try {
      const res = await fetch('/api/auth', { cache: 'no-store' });
      if (!res.ok) {
        setCurrentUser(null);
        return null;
      }
      const json = (await res.json()) as {
        authenticated?: boolean;
        profile?: Profile | null;
      };
      if (!json.authenticated || !json.profile) {
        setCurrentUser(null);
        return null;
      }
      setCurrentUser(json.profile);
      await store.syncFromRemote();
      return json.profile;
    } catch {
      setCurrentUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    const failsafe = setTimeout(() => {
      if (mounted) setLoading(false);
    }, 5000);

    void loadAuthenticatedProfile().finally(() => {
      clearTimeout(failsafe);
    });

    return () => {
      mounted = false;
      clearTimeout(failsafe);
    };
  }, [loadAuthenticatedProfile]);

  const signInWithRole = async (
    email: string,
    password: string,
    expectedRole: UserRole,
    rememberMe = true
  ): Promise<AuthResult> => {
    const cleanEmail = email.trim().toLowerCase();
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'signin',
          email: cleanEmail,
          password,
          expectedRole,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        inactiveAccount?: boolean;
        pendingApproval?: boolean;
        profile?: Profile;
      };

      if (!res.ok || !json.ok || !json.profile) {
        return {
          error: json.error || 'Invalid email or password.',
          inactiveAccount: json.inactiveAccount,
          pendingApproval: json.pendingApproval,
        };
      }

      try {
        if (rememberMe) {
          localStorage.setItem(REMEMBER_EMAIL_KEY, cleanEmail);
        } else {
          localStorage.removeItem(REMEMBER_EMAIL_KEY);
        }
      } catch {
        // Ignore storage errors
      }

      setCurrentUser(json.profile);
      setLoading(false);
      await store.syncFromRemote();
      return {
        role: json.profile.role,
        approvalStatus: json.profile.approval_status || 'approved',
      };
    } catch {
      return { error: 'Could not reach local SQLite authentication server.' };
    }
  };

  const registerCustomer = async (params: CustomerRegisterParams): Promise<AuthResult> => {
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'signup',
          role: 'customer',
          fullName: params.fullName,
          email: params.email,
          phone: params.phone,
          password: params.password,
          address: params.address,
          city: params.city,
          state: params.state,
          postalCode: params.postalCode,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        profile?: Profile;
      };
      if (!res.ok || !json.ok || !json.profile) {
        return { error: json.error || 'Registration failed.' };
      }

      setCurrentUser(json.profile);
      await store.syncFromRemote();
      return {
        role: json.profile.role,
        approvalStatus: json.profile.approval_status || 'approved',
      };
    } catch {
      return { error: 'Could not reach local SQLite server.' };
    }
  };

  const registerMechanic = async (params: MechanicRegisterParams): Promise<AuthResult> => {
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'signup',
          role: 'mechanic',
          fullName: params.fullName,
          email: params.email,
          phone: params.phone,
          password: params.password,
          address: params.address || '',
          experience: params.experience,
          specialization: params.specialization,
          serviceCenterDetails: params.serviceCenterDetails,
          garageId: params.garageId,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        profile?: Profile;
      };
      if (!res.ok || !json.ok || !json.profile) {
        return { error: json.error || 'Registration failed.' };
      }

      setCurrentUser(json.profile);
      await store.syncFromRemote();
      return {
        pendingApproval: false,
        requiresEmailConfirmation: false,
        role: json.profile.role,
        approvalStatus: json.profile.approval_status || 'approved',
      };
    } catch {
      return { error: 'Could not reach local SQLite server.' };
    }
  };

  const resetPassword = async (email: string): Promise<{ error?: string }> => {
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reset_password', email }),
    });
    const json = (await res.json()) as { ok?: boolean; error?: string };
    return json.ok ? {} : { error: json.error || 'Could not verify email.' };
  };

  const resendConfirmationEmail = async (): Promise<{ error?: string }> => {
    return {};
  };

  const updatePassword = async (newPassword: string): Promise<{ error?: string }> => {
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update_password', password: newPassword }),
    });
    const json = (await res.json()) as { ok?: boolean; error?: string };
    return json.ok ? {} : { error: json.error || 'Could not update password.' };
  };

  const signOut = async () => {
    try {
      await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'signout' }),
      });
    } catch {
      // Ignore network failure on signout
    }
    store.clearLocalCache();
    setCurrentUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user: currentUser,
        role: currentUser?.role ?? null,
        loading,
        isAuthenticated: Boolean(currentUser),
        isSupabaseAuthActive: false,
        signInWithRole,
        registerCustomer,
        registerMechanic,
        resetPassword,
        resendConfirmationEmail,
        updatePassword,
        refreshProfile: loadAuthenticatedProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
