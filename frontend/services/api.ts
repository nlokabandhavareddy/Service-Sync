import axios from 'axios';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

const getApiBaseUrl = () => {
  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  if (envUrl) {
    return envUrl.replace(/\/$/, '');
  }

  const debuggerHost = (Constants.expoConfig as any)?.hostUri || (Constants as any)?.manifest?.debuggerHost;
  if (debuggerHost) {
    const host = debuggerHost.split(':')[0];
    return `http://${host}:8000`;
  }

  if (Platform.OS === 'web') {
    return 'http://localhost:8000';
  }

  return 'https://vast-camels-relax.loca.lt';
};

export const getSyncBaseUrl = () => {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.hostname) {
    return `http://${window.location.hostname}:3000`;
  }

  const debuggerHost =
    (Constants.expoConfig as any)?.hostUri ||
    (Constants as any)?.expoGoConfig?.debuggerHost ||
    (Constants as any)?.manifest2?.extra?.expoGo?.debuggerHost ||
    (Constants as any)?.manifest?.debuggerHost;
  if (debuggerHost) {
    const host = String(debuggerHost).split(':')[0];
    if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)) {
      return `http://${host}:3000`;
    }
  }

  const envUrl = process.env.EXPO_PUBLIC_SYNC_URL;
  if (envUrl) {
    return envUrl.replace(/\/$/, '');
  }

  if (debuggerHost) {
    const host = String(debuggerHost).split(':')[0];
    return `http://${host}:3000`;
  }

  const linkingUri = (Constants as any)?.linkingUri as string | undefined;
  if (linkingUri && linkingUri.includes('://')) {
    const hostPart = linkingUri.split('://')[1]?.split('/')[0]?.split(':')[0];
    if (hostPart && hostPart !== 'localhost' && hostPart !== '127.0.0.1') {
      return `http://${hostPart}:3000`;
    }
  }

  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:3000';
  }

  return 'http://localhost:3000';
};

export const SYNC_BASE_URL = getSyncBaseUrl();
export const API_BASE_URL = getApiBaseUrl();

export const fetchSyncSnapshot = async (version?: number) => {
  const qs = version !== undefined ? `?version=${version}` : '';
  const response = await axios.get(`${SYNC_BASE_URL}/api/sync${qs}`, { timeout: 8000 });
  return response.data;
};

export const postSyncAction = async (action: string, payload: Record<string, any>) => {
  const response = await axios.post(
    `${SYNC_BASE_URL}/api/sync`,
    { action, payload },
    { timeout: 10000 }
  );
  return response.data;
};

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use(async (config) => {
  // Bypass localtunnel warning page
  config.headers['Bypass-Tunnel-Reminder'] = 'true';
  try {
    const token = await AsyncStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch (error) {
    console.warn("Failed to get token", error);
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

export const apiCall = async (endpoint: string, method: string = 'GET', data: any = null, token: string | null = null) => {
  try {
    const headers: any = {
      'Bypass-Tunnel-Reminder': 'true' // Bypass localtunnel warning page
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    const response = await api.request({
      url: endpoint,
      method,
      data,
      headers
    });
    return response.data;
  } catch (error: any) {
    console.error(`API Error (${endpoint}):`, error.response?.data || error.message);
    const message = error.response?.data?.detail || error.message || 'API request failed';
    throw new Error(typeof message === 'string' ? message : JSON.stringify(message));
  }
};

export const apiUpload = async (endpoint: string, formData: FormData, token: string | null = null) => {
  try {
    const headers: any = {
      'Content-Type': 'multipart/form-data',
      'Bypass-Tunnel-Reminder': 'true' // Bypass localtunnel warning page
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    const response = await api.post(endpoint, formData, { headers });
    return response.data;
  } catch (error: any) {
    console.error(`API Upload Error (${endpoint}):`, error.response?.data || error.message);
    const message = error.response?.data?.detail || error.message || 'Upload failed';
    throw new Error(typeof message === 'string' ? message : JSON.stringify(message));
  }
};

export default api;
