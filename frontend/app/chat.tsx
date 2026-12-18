import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Alert,
  Linking,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Keyboard
} from "react-native";
import { apiCall } from "../services/api";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../theme";
import { router, useLocalSearchParams } from "expo-router";

export default function ChatScreen() {
  const params = useLocalSearchParams();
  const initialBookingId = params.bookingId ? String(params.bookingId) : "";
  const [bookingId, setBookingId] = useState(initialBookingId);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<any[]>([]);
  const [myUserId, setMyUserId] = useState<number | null>(null);
  const [contactPhone, setContactPhone] = useState<string | null>(null);
  const [contactName, setContactName] = useState<string | null>(null);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    const fetchUserId = async () => {
      const storedId = await AsyncStorage.getItem("user_id");
      if (storedId) {
        setMyUserId(parseInt(storedId, 10));
      }
    };
    fetchUserId();
  }, []);
  
  // Try to automatically get the user's latest booking if no param provided
  useEffect(() => {
    if (initialBookingId) return;
    const fetchLatestBooking = async () => {
      try {
        const bookings = await apiCall("/bookings/", "GET");
        if (bookings && bookings.length > 0) {
          setBookingId(bookings[0].id.toString());
        }
      } catch (err) {
        // silently ignore, they can manually enter it
      }
    };
    fetchLatestBooking();
  }, [initialBookingId]);

  const fetchMessages = async () => {
    if (!bookingId) return;
    try {
      const data = await apiCall(`/chat/${bookingId}`);
      if (Array.isArray(data)) {
        setMessages(data);
      }
    } catch (err) {
      console.warn("Error fetching messages:", err);
    }
  };

  useEffect(() => {
    let ws: WebSocket | null = null;
    
    if (bookingId) {
      fetchMessages(); // Initial fetch
      
      const fetchContact = async () => {
        try {
          const contact = await apiCall(`/chat/${bookingId}/contact`);
          if (contact) {
            setContactPhone(contact.phone);
            setContactName(contact.name);
          }
        } catch (err) {
          console.log("Could not fetch contact details:", err);
          setContactPhone(null);
          setContactName(null);
        }
      };
      fetchContact();
      
      const { API_BASE_URL } = require('../services/api');
      const wsUrl = API_BASE_URL.replace("http://", "ws://").replace("https://", "wss://") + '/chat/ws/' + bookingId;
      
      ws = new WebSocket(wsUrl);
      
      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.event === "chat_message") {
            setMessages((prev) => {
              // Ensure we don't add duplicates
              if (prev.find(m => m.id === data.payload.id)) return prev;
              return [...prev, data.payload];
            });
          }
        } catch (e) {
          console.error("WS parsing error", e);
        }
      };
      
      ws.onclose = () => {
        console.log("Chat WS closed");
      };
      
      return () => {
        if (ws) ws.close();
      };
    }
  }, [bookingId]);

  const sendMessage = async () => {
    if (message.trim() === "") return;
    if (!bookingId) {
      if (Platform.OS === 'web') {
        window.alert("Please enter a Booking ID at the top first to start chatting!");
      } else {
        Alert.alert("Notice", "Please enter a Booking ID at the top first to start chatting!");
      }
      return;
    }

    const tempMessage = message.trim();
    setMessage(""); // Clear immediately for better UX
    Keyboard.dismiss();

    try {
      await apiCall("/chat/", "POST", {
        message: tempMessage,
        booking_id: parseInt(bookingId),
        receiver_id: null // To admin/mechanic
      });
      fetchMessages();
    } catch (err: any) {
      if (Platform.OS === 'web') {
        window.alert(err.message || "Failed to send message");
      } else {
        Alert.alert("Error", err.message || "Failed to send message");
      }
    }
  };

  const handleCall = () => {
    if (!bookingId) {
      if (Platform.OS === 'web') {
        window.alert("Please enter a Booking ID to call.");
      } else {
        Alert.alert("Notice", "Please enter a Booking ID to call.");
      }
      return;
    }
    if (!contactPhone) {
      if (Platform.OS === 'web') {
        window.alert("No phone number available for this contact. They may not be assigned yet or haven't provided a number.");
      } else {
        Alert.alert("Unavailable", "No phone number available for this contact. They may not be assigned yet or haven't provided a number.");
      }
      return;
    }
    Linking.openURL(`tel:${contactPhone}`);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{contactName ? `Chat with ${contactName}` : "Chat"}</Text>
          <TouchableOpacity onPress={handleCall} style={styles.callButton}>
            <Ionicons name="call" size={18} color={theme.colors.background} />
          </TouchableOpacity>
        </View>
        <View style={styles.bookingInputContainer}>
          <Ionicons name="pricetag-outline" size={16} color={theme.colors.textMuted} style={{ marginRight: 8 }} />
          <TextInput
            style={styles.bookingInput}
            placeholder="Booking ID (e.g. 123)"
            placeholderTextColor={theme.colors.textMuted}
            value={bookingId}
            onChangeText={setBookingId}
            keyboardType="numeric"
          />
        </View>
      </View>

      <KeyboardAvoidingView 
        style={styles.container} 
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item, index) => item.id ? item.id.toString() : index.toString()}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          contentContainerStyle={styles.chatList}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="chatbubbles-outline" size={48} color={theme.colors.textMuted} />
              <Text style={styles.emptyText}>
                {bookingId ? "Send a message to start chatting!" : "Enter a Booking ID to connect with a mechanic."}
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const isUser = item.sender_id === myUserId;
            
            return (
              <View style={[styles.messageWrapper, isUser ? styles.messageWrapperUser : styles.messageWrapperMechanic]}>
                <View style={[styles.message, isUser ? styles.userMessage : styles.mechanicMessage]}>
                  <Text style={[styles.messageText, isUser ? styles.userMessageText : styles.mechanicMessageText]}>
                    {item.message}
                  </Text>
                </View>
                <Text style={styles.timestamp}>
                  {new Date(item.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                </Text>
              </View>
            );
          }}
        />

        <View style={styles.inputContainer}>
          <TextInput
            placeholder="Type your message..."
            placeholderTextColor={theme.colors.textMuted}
            style={styles.input}
            value={message}
            onChangeText={setMessage}
            onSubmitEditing={sendMessage}
          />
          <TouchableOpacity
            style={[styles.sendButton, !message.trim() && styles.sendButtonDisabled]}
            onPress={sendMessage}
            disabled={!message.trim()}
          >
            <Ionicons name="send" size={20} color={theme.colors.background} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 20 : 10,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  backButton: {
    padding: 5,
  },
  headerTitle: {
    color: theme.colors.text,
    fontSize: 20,
    fontWeight: "bold",
  },
  callButton: {
    backgroundColor: theme.colors.primary,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadows.primary,
  },
  bookingInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.sm,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  bookingInput: {
    flex: 1,
    color: theme.colors.text,
    paddingVertical: 10,
    fontSize: 14,
  },
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  chatList: {
    padding: 15,
    flexGrow: 1,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 100,
  },
  emptyText: {
    color: theme.colors.textMuted,
    marginTop: 15,
    textAlign: 'center',
    paddingHorizontal: 40,
    fontSize: 16,
  },
  messageWrapper: {
    marginBottom: 15,
    maxWidth: '80%',
  },
  messageWrapperUser: {
    alignSelf: "flex-end",
    alignItems: "flex-end",
  },
  messageWrapperMechanic: {
    alignSelf: "flex-start",
    alignItems: "flex-start",
  },
  message: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 20,
  },
  userMessage: {
    backgroundColor: theme.colors.primary,
    borderBottomRightRadius: 4,
  },
  mechanicMessage: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
  },
  userMessageText: {
    color: theme.colors.background,
  },
  mechanicMessageText: {
    color: theme.colors.text,
  },
  timestamp: {
    fontSize: 11,
    color: theme.colors.textMuted,
    marginTop: 4,
    marginHorizontal: 4,
  },
  inputContainer: {
    flexDirection: "row",
    padding: 15,
    paddingBottom: Platform.OS === 'ios' ? 25 : 15,
    backgroundColor: theme.colors.surface,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    alignItems: 'center',
  },
  input: {
    flex: 1,
    backgroundColor: theme.colors.background,
    borderRadius: 25,
    paddingHorizontal: 20,
    paddingVertical: 12,
    fontSize: 16,
    color: theme.colors.text,
    borderWidth: 1,
    borderColor: theme.colors.border,
    maxHeight: 100,
  },
  sendButton: {
    backgroundColor: theme.colors.primary,
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
    ...theme.shadows.primary,
  },
  sendButtonDisabled: {
    backgroundColor: theme.colors.border,
    shadowOpacity: 0,
  },
});