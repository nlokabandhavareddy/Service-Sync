import React, { useState, useEffect } from "react";
import { 
  View, 
  Text, 
  StyleSheet, 
  TextInput, 
  TouchableOpacity, 
  ActivityIndicator, 
  ScrollView,
  SafeAreaView,
  StatusBar,
  Platform,
  Alert,
  Linking
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Map from "../components/Map";
import { theme } from "../theme";
import { apiCall, API_BASE_URL } from "../services/api";
import SkeletonLoader from "../components/SkeletonLoader";
import Animated, { useSharedValue, useAnimatedStyle, withTiming, Easing } from "react-native-reanimated";

export default function TrackingScreen() {
  const { booking_id: routeBookingId } = useLocalSearchParams<{ booking_id: string }>();
  const [bookingId, setBookingId] = useState(routeBookingId || "");
  const [trackingData, setTrackingData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [ws, setWs] = useState<WebSocket | null>(null);
  const [pendingApprovals, setPendingApprovals] = useState<any[]>([]);
  const [invoiceReady, setInvoiceReady] = useState(false);
  const [invoiceData, setInvoiceData] = useState<any>(null);
  const [bookingData, setBookingData] = useState<any>(null);
  
  // Real-time microcopy state
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [timeAgo, setTimeAgo] = useState(0);

  // Connection status
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    return () => {
      if (ws) ws.close();
    };
  }, [ws]);

  // Initial fetch if we navigated here with a booking_id
  useEffect(() => {
    if (routeBookingId) {
      setBookingId(routeBookingId);
      fetchTracking(routeBookingId);
    }
  }, [routeBookingId]);

  useEffect(() => {
    if (lastUpdated) {
      const interval = setInterval(() => {
        setTimeAgo(Math.floor((new Date().getTime() - lastUpdated.getTime()) / 1000));
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [lastUpdated]);

  const fetchTracking = async (idToFetch: string = bookingId) => {
    if (!idToFetch) return;
    try {
      setLoading(true);
      setError("");
      
      // Fetch tracking data
      const data = await apiCall(`/tracking/${idToFetch}`, "GET");
      setTrackingData(data);
      
      // Fetch booking data
      try {
        const booking = await apiCall(`/bookings/${idToFetch}`, "GET");
        setBookingData(booking);
      } catch (e) { console.log(e); }
      
      // Fetch pending approvals
      try {
        const approvals = await apiCall(`/approvals/booking/${idToFetch}`, "GET");
        setPendingApprovals(approvals.filter((a: any) => a.status === 'Pending'));
      } catch (e) { console.log(e); }
      
      // Fetch invoice
      try {
        const invoice = await apiCall(`/invoices/booking/${idToFetch}`, "GET");
        if (invoice) {
           setInvoiceReady(true);
           setInvoiceData(invoice);
        }
      } catch (e) { console.log(e); }
      
      setLastUpdated(new Date());
      
      // Connect WebSocket for live updates if not already connected for this booking
      if (!ws || ws.url !== API_BASE_URL.replace("http", "ws") + `/tracking/ws/${idToFetch}`) {
        if (ws) ws.close();
        
        setIsConnected(false);
        const wsUrl = API_BASE_URL.replace("http", "ws") + `/tracking/ws/${idToFetch}`;
        const newWs = new WebSocket(wsUrl);
        
        newWs.onopen = () => setIsConnected(true);
        newWs.onclose = () => setIsConnected(false);
        newWs.onerror = () => setIsConnected(false);
        
        newWs.onmessage = (event) => {
          try {
            const parsed = JSON.parse(event.data);
            if (parsed.event === "status_updated") {
              fetchTracking(idToFetch);
            } else if (parsed.event === "location_ping") {
              console.log("Location ping received:", parsed.payload);
            } else if (parsed.event === "approval_requested") {
              if (Platform.OS !== 'web') {
                 Alert.alert("Approval Requested", `The mechanic needs your approval for: ${parsed.payload.title}`);
              } else {
                 window.alert(`Approval Requested: ${parsed.payload.title}`);
              }
              fetchTracking(idToFetch); // Refresh to get the approval
            } else if (parsed.event === "invoice_ready") {
              setInvoiceReady(true);
              setInvoiceData(parsed.payload);
              if (Platform.OS !== 'web') {
                 Alert.alert("Invoice Ready", `Your invoice for $${parsed.payload.grand_total} is ready.`);
              }
            }
          } catch (e) {
            // Fallback for non-JSON payloads
            fetchTracking(idToFetch);
          }
        };
        setWs(newWs);
      }
    } catch (err: any) {
      setError(err.message || "Failed to fetch tracking data.");
      setTrackingData([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelBooking = () => {
    Alert.alert("Cancel Booking", "Are you sure you want to cancel this booking?", [
      { text: "No", style: "cancel" },
      { text: "Yes, Cancel", style: "destructive", onPress: async () => {
        try {
          await apiCall(`/bookings/${bookingId}`, "DELETE");
          if (Platform.OS === 'web') window.alert("Booking cancelled");
          router.replace("/(tabs)/dashboard");
        } catch (e: any) {
          Alert.alert("Error", e.message || "Failed to cancel booking");
        }
      }}
    ]);
  };

  const STAGES = ["Received", "Inspection", "In Repair", "Quality Check", "Ready"];

  const AnimatedLine = ({ isCompleted }: { isCompleted: boolean }) => {
    const height = useSharedValue(0);
    
    useEffect(() => {
      height.value = withTiming(isCompleted ? 100 : 0, {
        duration: 800,
        easing: Easing.inOut(Easing.ease),
      });
    }, [isCompleted]);
    
    const animatedStyle = useAnimatedStyle(() => {
      return {
        height: `${height.value}%`,
      };
    });

    return (
      <View style={styles.lineTrack}>
        <Animated.View style={[styles.lineFill, animatedStyle]} />
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Service Tracking</Text>
        </View>
        
        {trackingData.length > 0 && (
          <View style={styles.connectionBadge}>
            <Ionicons name={isConnected ? "wifi" : "wifi-outline"} size={14} color={isConnected ? theme.colors.success : theme.colors.textMuted} />
            <Text style={[styles.connectionText, { color: isConnected ? theme.colors.success : theme.colors.textMuted }]}>
              {isConnected ? "Live" : "Reconnecting..."}
            </Text>
          </View>
        )}
      </View>

      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        
        <View style={styles.searchContainer}>
          <View style={styles.inputWrapper}>
            <Ionicons name="search-outline" size={20} color={theme.colors.textMuted} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Enter Booking ID (e.g. 1)"
              placeholderTextColor={theme.colors.textMuted}
              value={bookingId}
              onChangeText={setBookingId}
              keyboardType="numeric"
            />
          </View>
          <TouchableOpacity style={styles.searchButton} onPress={() => fetchTracking(bookingId)}>
            <Text style={styles.searchButtonText}>Track</Text>
          </TouchableOpacity>
        </View>

        {error ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle-outline" size={20} color={theme.colors.error} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {loading ? (
          <View style={{ marginTop: 20 }}>
            <SkeletonLoader height={250} borderRadius={theme.borderRadius.md} style={{ marginBottom: 20 }} />
            <SkeletonLoader height={80} borderRadius={theme.borderRadius.md} style={{ marginBottom: 10 }} />
            <SkeletonLoader height={80} borderRadius={theme.borderRadius.md} style={{ marginBottom: 10 }} />
          </View>
        ) : trackingData.length === 0 && !error && bookingId ? (
          <View style={styles.emptyCard}>
            <Ionicons name="map-outline" size={48} color={theme.colors.textMuted} />
            <Text style={styles.emptyText}>No tracking data found for this booking. The mechanic has not started working on it yet.</Text>
            <TouchableOpacity style={[styles.approvalButton, { backgroundColor: theme.colors.error, marginTop: 10 }]} onPress={handleCancelBooking}>
              <Ionicons name="close-circle" size={20} color="#fff" />
              <Text style={styles.approvalButtonText}>Cancel Booking</Text>
            </TouchableOpacity>
          </View>
        ) : trackingData.length === 0 && !error && !bookingId ? (
          <View style={styles.emptyCard}>
            <Ionicons name="location-outline" size={60} color={theme.colors.primary} />
            <Text style={styles.emptyText}>Enter your Booking ID above to track your service in real-time.</Text>
          </View>
        ) : (
          <View style={styles.contentContainer}>
            {/* Map View representing mechanic location */}
            <View style={styles.mapContainer}>
              <Map liveTracking={isConnected} />
            </View>
            
            {bookingData?.mechanic && (
              <View style={styles.infoCard}>
                <Ionicons name="person-circle-outline" size={24} color={theme.colors.primary} />
                <Text style={styles.infoText}>Assigned Mechanic: {bookingData.mechanic.name}</Text>
              </View>
            )}
            
            {bookingData?.estimated_completion && (
              <View style={styles.infoCard}>
                <Ionicons name="calendar-outline" size={24} color={theme.colors.primary} />
                <Text style={styles.infoText}>
                  Estimated Completion: {new Date(bookingData.estimated_completion).toLocaleDateString()} ({Math.max(0, Math.ceil((new Date(bookingData.estimated_completion).getTime() - new Date().getTime()) / (1000 * 3600 * 24)))} days remaining)
                </Text>
              </View>
            )}
            
            <View style={styles.actionRow}>
              <View style={styles.updateRow}>
                <Text style={styles.updateText}>
                  <Ionicons name="time-outline" size={14} /> Updated {timeAgo}s ago
                </Text>
              </View>
              <View style={{flexDirection: 'row'}}>
                <TouchableOpacity 
                  style={[styles.contactButton, { marginRight: 10 }]} 
                  onPress={() => Linking.openURL('tel:+1234567890').catch(err => Alert.alert("Error", "Calling is not supported on your device/simulator."))}
                >
                  <Ionicons name="call-outline" size={16} color={theme.colors.primary} />
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.contactButton} 
                  onPress={() => router.push({ pathname: '/chat', params: { bookingId } } as any)}
                >
                  <Ionicons name="chatbubble-ellipses-outline" size={16} color={theme.colors.primary} />
                  <Text style={styles.contactButtonText}>Contact Mechanic</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.timelineContainer}>
              {STAGES.map((stageName, index) => {
              const matchingEntry = trackingData.find((t: any) => t.status === stageName);
              const isCompleted = !!matchingEntry;
              const isCurrent = trackingData.length > 0 && trackingData[0].status === stageName;
              // Line should be filled if this stage is completed AND it's not the last stage
              // Wait, line connects TO the next stage. So line is filled if the NEXT stage is completed, or if THIS stage is completed and we're just animating it?
              // Actually, simpler: line is filled if the CURRENT stage is completed.
              const isNextCompleted = STAGES[index + 1] ? !!trackingData.find((t: any) => t.status === STAGES[index + 1]) : false;

              return (
                <View key={stageName} style={styles.timelineItem}>
                  <View style={styles.timelineIndicator}>
                    <View style={[styles.dot, isCompleted && styles.dotCompleted]}>
                      {isCurrent && (
                        <Ionicons name="car-sport" size={14} color="#fff" style={{position: 'absolute', top: -2, left: -2}} />
                      )}
                    </View>
                    {index !== STAGES.length - 1 && <AnimatedLine isCompleted={isNextCompleted} />}
                  </View>
                  <View style={[styles.card, !isCompleted && { opacity: 0.6, borderColor: 'transparent' }]}>
                    <View style={styles.cardHeader}>
                      <Text style={[styles.step, isCurrent && { color: theme.colors.primary }]}>{stageName}</Text>
                      {isCompleted ? (
                        <Ionicons name="checkmark-circle" size={20} color={theme.colors.success} />
                      ) : (
                        <Ionicons name="ellipse-outline" size={20} color={theme.colors.textMuted} />
                      )}
                    </View>
                    
                    {matchingEntry?.description ? (
                      <Text style={styles.description}>
                        {matchingEntry.description}
                      </Text>
                    ) : null}

                    {isCompleted && matchingEntry ? (
                      <Text style={styles.status}>
                        {new Date(matchingEntry.timestamp).toLocaleString()}
                      </Text>
                    ) : null}
                  </View>
                </View>
              );
            })}
            </View>
            
            {pendingApprovals.length > 0 && (
              <View>
                {pendingApprovals.map((approval) => (
                  <TouchableOpacity key={approval.id} style={styles.approvalButton} onPress={() => {
                    Alert.alert(
                      "Approval Request",
                      `The mechanic has requested approval for: ${approval.title} ($${approval.cost})\n\n${approval.description}`,
                      [
                        { text: "Decline", style: "cancel", onPress: async () => {
                          await apiCall(`/approvals/${approval.id}`, "PUT", { status: "Declined" });
                          fetchTracking(bookingId);
                        } },
                        { text: "Approve", onPress: async () => {
                          await apiCall(`/approvals/${approval.id}`, "PUT", { status: "Approved" });
                          fetchTracking(bookingId);
                        } }
                      ]
                    );
                  }}>
                    <Ionicons name="alert-circle" size={20} color="#fff" />
                    <Text style={styles.approvalButtonText}>Review Pending Approval: {approval.title}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
            
            {invoiceReady && invoiceData && invoiceData.status !== "Paid" && (
              <TouchableOpacity style={[styles.approvalButton, { backgroundColor: theme.colors.success }]} onPress={() => {
                Alert.alert("Invoice Ready", `Your invoice total is $${invoiceData.grand_total}. Proceed to payment?`, [
                  { text: "Cancel", style: "cancel" },
                  { text: "Pay Now", onPress: () => router.push({ pathname: "/payment", params: { booking_id: bookingId } }) }
                ]);
              }}>
                <Ionicons name="receipt" size={20} color="#fff" />
                <Text style={styles.approvalButtonText}>View & Pay Invoice</Text>
              </TouchableOpacity>
            )}
            
            {invoiceReady && invoiceData && invoiceData.status === "Paid" && (
              <View style={[styles.infoCard, { borderColor: theme.colors.success, backgroundColor: `${theme.colors.success}10` }]}>
                <Ionicons name="checkmark-done-circle" size={24} color={theme.colors.success} />
                <Text style={[styles.infoText, { color: theme.colors.success }]}>
                  Invoice Paid ($${invoiceData.grand_total})
                </Text>
              </View>
            )}
          </View>
        )}
        <View style={{ height: 40 }} />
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
  },
  backButton: {
    padding: 5,
    marginRight: 10,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  connectionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  connectionText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 6,
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
  },
  searchContainer: {
    flexDirection: "row",
    marginBottom: 20,
    marginTop: 10,
  },
  inputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: 15,
    marginRight: 10,
    height: 55,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    color: theme.colors.text,
    fontSize: 16,
  },
  searchButton: {
    backgroundColor: theme.colors.primary,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
    borderRadius: theme.borderRadius.md,
    height: 55,
    ...theme.shadows.primary,
  },
  searchButtonText: {
    color: theme.colors.background,
    fontWeight: "bold",
    fontSize: 16,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${theme.colors.error}20`,
    padding: 15,
    borderRadius: theme.borderRadius.md,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: theme.colors.error,
  },
  errorText: {
    color: theme.colors.error,
    marginLeft: 10,
    fontSize: 15,
  },
  emptyCard: {
    backgroundColor: theme.colors.surface,
    padding: 40,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginTop: 20,
  },
  emptyText: {
    color: theme.colors.textMuted,
    fontSize: 16,
    marginTop: 15,
    textAlign: 'center',
    lineHeight: 24,
  },
  contentContainer: {
    flex: 1,
  },
  mapContainer: {
    height: 250,
    borderRadius: theme.borderRadius.md,
    overflow: 'hidden',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  updateRow: {
    flexDirection: 'row',
  },
  updateText: {
    fontSize: 12,
    color: theme.colors.textMuted,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${theme.colors.primary}15`,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: `${theme.colors.primary}30`,
  },
  contactButtonText: {
    color: theme.colors.primary,
    fontWeight: '600',
    fontSize: 13,
    marginLeft: 6,
  },
  timelineContainer: {
    marginTop: 5,
  },
  timelineItem: {
    flexDirection: 'row',
    marginBottom: 15,
  },
  timelineIndicator: {
    alignItems: 'center',
    marginRight: 15,
    width: 20,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: theme.colors.border,
    marginTop: 5,
    zIndex: 2,
  },
  dotCompleted: {
    backgroundColor: theme.colors.primary,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 5,
    elevation: 5,
  },
  lineTrack: {
    width: 2,
    flex: 1,
    backgroundColor: theme.colors.border,
    marginTop: -5,
    marginBottom: -20,
    zIndex: 1,
  },
  lineFill: {
    width: '100%',
    backgroundColor: theme.colors.primary,
  },
  card: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    padding: 18,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  step: {
    fontSize: 18,
    fontWeight: "bold",
    color: theme.colors.text,
  },
  description: {
    marginTop: 8,
    fontSize: 15,
    color: theme.colors.textMuted,
    lineHeight: 22,
  },
  status: {
    marginTop: 12,
    color: theme.colors.primary,
    fontSize: 13,
    fontWeight: '500',
  },
  approvalButton: {
    backgroundColor: '#E76F51',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderRadius: theme.borderRadius.md,
    marginTop: 20,
    ...theme.shadows.card
  },
  approvalButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
    marginLeft: 10,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    padding: 15,
    borderRadius: theme.borderRadius.md,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card
  },
  infoText: {
    marginLeft: 10,
    fontSize: 15,
    fontWeight: '600',
    color: theme.colors.text
  }
});