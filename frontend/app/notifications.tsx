import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Platform,
  RefreshControl
} from "react-native";
import { apiCall } from "../services/api";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../theme";
import { router } from "expo-router";

export default function NotificationsScreen() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      const data = await apiCall("/notifications/");
      setNotifications(data);
    } catch (err) {
      console.warn("Failed to fetch notifications:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchNotifications();
  };

  const markAsRead = async (id: number) => {
    try {
      // Optimistically update UI
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
      await apiCall(`/notifications/${id}/read`, "PUT");
    } catch (err) {
      console.error(err);
      // Revert if failed
      fetchNotifications();
    }
  };

  const markAllAsRead = async () => {
    try {
      const unread = notifications.filter(n => !n.is_read);
      if (unread.length === 0) return;
      
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      // Call api for each (or a batch api if it existed)
      await Promise.all(unread.map(n => apiCall(`/notifications/${n.id}/read`, "PUT")));
    } catch (err) {
      console.error(err);
      fetchNotifications();
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notifications</Text>
        <TouchableOpacity onPress={markAllAsRead} style={styles.headerRight}>
          <Ionicons name="checkmark-done" size={24} color={theme.colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView 
        style={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        }
      >
        {loading && !refreshing ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
          </View>
        ) : notifications.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="notifications-off-outline" size={60} color={theme.colors.textMuted} />
            <Text style={styles.emptyText}>You have no notifications</Text>
          </View>
        ) : (
          <View style={styles.listContainer}>
            {notifications.map((item) => (
              <TouchableOpacity 
                key={item.id} 
                onPress={() => !item.is_read && markAsRead(item.id)}
                activeOpacity={item.is_read ? 1 : 0.7}
              >
                <View style={[styles.card, !item.is_read && styles.unreadCard]}>
                  <View style={[styles.iconContainer, !item.is_read && styles.unreadIconContainer]}>
                    <Ionicons 
                      name={!item.is_read ? "notifications" : "notifications-outline"} 
                      size={24} 
                      color={!item.is_read ? theme.colors.background : theme.colors.primary} 
                    />
                  </View>
        
                  <View style={styles.cardContent}>
                    <View style={styles.cardHeader}>
                      <Text style={[styles.heading, !item.is_read && styles.unreadHeading]}>
                        {!item.is_read ? 'New Notification' : 'Notification'}
                      </Text>
                      {!item.is_read && <View style={styles.unreadDot} />}
                    </View>
                    <Text style={[styles.message, !item.is_read && styles.unreadMessage]}>{item.message}</Text>
                    <Text style={styles.time}>
                      {new Date(item.created_at).toLocaleString([], {
                        month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                      })}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
            <View style={{ height: 40 }} />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 20 : 10,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  backButton: {
    padding: 5,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  headerRight: {
    padding: 5,
  },
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 120,
  },
  emptyText: {
    color: theme.colors.textMuted,
    fontSize: 16,
    marginTop: 20,
  },
  listContainer: {
    padding: 20,
  },
  card: {
    flexDirection: "row",
    backgroundColor: theme.colors.surface,
    padding: 18,
    borderRadius: theme.borderRadius.md,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: theme.colors.border,
    opacity: 0.8,
  },
  unreadCard: {
    borderColor: theme.colors.primary,
    opacity: 1,
    ...theme.shadows.card,
  },
  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: theme.colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  unreadIconContainer: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  cardContent: {
    flex: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  heading: {
    fontSize: 16,
    fontWeight: "bold",
    color: theme.colors.text,
  },
  unreadHeading: {
    color: theme.colors.primary,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.accent,
  },
  message: {
    fontSize: 15,
    color: theme.colors.textMuted,
    lineHeight: 22,
    marginBottom: 10,
  },
  unreadMessage: {
    color: theme.colors.text,
  },
  time: {
    color: theme.colors.textMuted,
    fontSize: 12,
  },
});