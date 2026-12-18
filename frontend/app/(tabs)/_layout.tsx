import React, { useEffect, useState } from 'react';
import { Image } from 'react-native';
import { Tabs, useSegments } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getMobileSession } from '../../services/supabase';
import { theme } from '../../theme';

export default function TabLayout() {
  const segments = useSegments();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadAvatar = async () => {
      const sess = await getMobileSession();
      if (active) {
        setAvatarUrl(sess?.profile?.avatar_url || null);
      }
    };
    void loadAvatar();
    return () => {
      active = false;
    };
  }, [segments]);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.secondary,
        tabBarInactiveTintColor: theme.colors.textMuted,
        tabBarStyle: {
          backgroundColor: theme.colors.surfaceSolid,
          borderTopWidth: 1,
          borderTopColor: theme.colors.border,
          paddingBottom: 6,
          paddingTop: 6,
          height: 62,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
      }}>
      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Live Hub',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="car-sport" size={size} color={color ? String(color) : undefined} />
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'History Vault',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="archive" size={size} color={color ? String(color) : undefined} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Account',
          tabBarIcon: ({ color, size, focused }) =>
            avatarUrl ? (
              <Image
                source={{ uri: avatarUrl }}
                style={{
                  width: size + 2,
                  height: size + 2,
                  borderRadius: (size + 2) / 2,
                  borderWidth: focused ? 2 : 1,
                  borderColor: focused ? '#2563EB' : '#CBD5E1',
                }}
              />
            ) : (
              <Ionicons name="person" size={size} color={color ? String(color) : undefined} />
            ),
        }}
      />
    </Tabs>
  );
}
