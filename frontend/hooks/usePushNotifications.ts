import { useState, useEffect, useRef } from 'react';
import { Platform, LogBox } from 'react-native';
import Constants from 'expo-constants';
import { apiCall } from '../services/api';
import AsyncStorage from '@react-native-async-storage/async-storage';

LogBox.ignoreLogs([
  'expo-notifications: Android Push notifications',
  'Cannot find native module',
]);

function canUseNativeNotifications(): boolean {
  if (Platform.OS === 'web') return false;
  const execEnv = (Constants as unknown as { executionEnvironment?: string }).executionEnvironment;
  const isExpoGo =
    Constants.appOwnership === 'expo' || execEnv === 'storeClient';
  if (isExpoGo) return false;
  // Require non-ExpoGo standalone/dev-client runtime before loading expo-notifications (ExpoApplication)
  const expoGlobal = (globalThis as unknown as { expo?: { modules?: Record<string, unknown> } }).expo;
  if (expoGlobal?.modules && !expoGlobal.modules.ExpoApplication) {
    return false;
  }
  return true;
}

export function usePushNotifications() {
  const [expoPushToken, setExpoPushToken] = useState<string | undefined>();
  const [notification, setNotification] = useState<unknown>(undefined);
  const notificationListener = useRef<{ remove?: () => void } | null>(null);
  const responseListener = useRef<{ remove?: () => void } | null>(null);

  useEffect(() => {
    if (!canUseNativeNotifications()) {
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const Notifications = await import('expo-notifications');
        if (cancelled) return;

        Notifications.setNotificationHandler({
          handleNotification: async () => ({
            shouldShowAlert: true,
            shouldPlaySound: true,
            shouldSetBadge: false,
            shouldShowBanner: true,
            shouldShowList: true,
          }),
        });

        const token = await registerForPushNotificationsAsync();
        if (!cancelled && token) {
          setExpoPushToken(token);
          void sendPushTokenToBackend(token);
        }

        if (!cancelled) {
          notificationListener.current = Notifications.addNotificationReceivedListener((notif) => {
            setNotification(notif);
          });

          responseListener.current = Notifications.addNotificationResponseReceivedListener(
            (response) => {
              console.log('Notification Response:', response);
            }
          );
        }
      } catch {
        // Ignore unsupported notification setup on Expo Go or web runtimes
      }
    })();

    return () => {
      cancelled = true;
      try {
        notificationListener.current?.remove?.();
        responseListener.current?.remove?.();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, []);

  return { expoPushToken, notification };
}

export async function sendPushTokenToBackend(token: string) {
  try {
    const userToken = await AsyncStorage.getItem('userToken');
    if (userToken) {
      await apiCall('/users/push-token', 'PUT', { token });
    }
  } catch (error) {
    console.log('Failed to send push token to backend:', error);
  }
}

export async function registerForPushNotificationsAsync(): Promise<string | undefined> {
  if (!canUseNativeNotifications()) {
    return undefined;
  }

  try {
    const Notifications = await import('expo-notifications');
    const Device = await import('expo-device');

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });
    }

    if (Device.isDevice) {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      if (finalStatus !== 'granted') {
        return undefined;
      }
      const projectId =
        Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
      const pushTokenString = (
        await Notifications.getExpoPushTokenAsync({
          projectId,
        })
      ).data;
      return pushTokenString;
    }
  } catch {
    // Ignore when native push services are unavailable
  }

  return undefined;
}
