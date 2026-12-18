import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { launchFromCamera, launchFromLibrary } from '../../services/imagePicker';
import { LiveTrackingExplorer } from '../../components/LiveTrackingExplorer';
import {
  PortalSidebarShell,
  type CustomerPortalKey,
} from '../../components/PortalSidebarShell';
import {
  addVehicleMobile,
  bookServiceMobile,
  fetchSyncedWorkspace,
  getMobileSession,
  markAllNotificationsReadMobile,
  markNotificationReadMobile,
} from '../../services/supabase';

const STAGE_PROGRESS: Record<string, number> = {
  checked_in: 17,
  inspection: 33,
  awaiting_approval: 50,
  in_progress: 67,
  quality_check: 83,
  ready: 95,
  completed: 100,
};

const REPAIR_SERVICES_CATALOG: {
  name: string;
  desc: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { name: 'Engine Service', desc: 'Diagnostics & tune-up', icon: 'speedometer-outline' },
  { name: 'Tyre Service', desc: 'Alignment & replacement', icon: 'disc-outline' },
  { name: 'Brake Service', desc: 'Pads, rotors & fluid', icon: 'shield-checkmark-outline' },
  { name: 'Oil Change', desc: 'Filter & synthetic oil', icon: 'water-outline' },
  { name: 'AC Repair', desc: 'Cooling & gas refill', icon: 'snow-outline' },
  { name: 'Electrical Repair', desc: 'Battery, wiring & sensors', icon: 'flash-outline' },
  { name: 'General Service', desc: 'Multi-point inspection', icon: 'construct-outline' },
];

export default function CustomerMobileDashboard() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const [workspace, setWorkspace] = useState<any>(null);
  const [immediateSession, setImmediateSession] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Quick Add Vehicle Modal
  const [vehicleModal, setVehicleModal] = useState(false);
  const [plate, setPlate] = useState('');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [vehicleImage, setVehicleImage] = useState<string | null>(null);
  const [vehiclePhotoChoiceOpen, setVehiclePhotoChoiceOpen] = useState(false);
  const [vehicleWebcamOpen, setVehicleWebcamOpen] = useState(false);
  const [vehicleWebcamError, setVehicleWebcamError] = useState<string | null>(null);
  const vehicleVideoRef = useRef<any>(null);
  const vehicleStreamRef = useRef<any>(null);

  // Quick Book Service Modal
  const [bookModal, setBookModal] = useState(false);
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [selectedGarageId, setSelectedGarageId] = useState('');
  const [serviceType, setServiceType] = useState('General Service');
  const [concern, setConcern] = useState('');

  const loadData = useCallback(async () => {
    const sess = await getMobileSession();
    if (!sess) {
      router.replace('/login' as any);
      return;
    }
    setImmediateSession(sess);
    try {
      const data = await fetchSyncedWorkspace();
      setWorkspace(data);
      if (!selectedVehicleId && data.vehicles.length > 0) {
        setSelectedVehicleId(data.vehicles[0].id);
      }
      if (!selectedGarageId && data.garages.length > 0) {
        setSelectedGarageId(data.garages[0].id);
      }
    } finally {
      setRefreshing(false);
    }
  }, [selectedVehicleId, selectedGarageId]);

  useEffect(() => {
    let active = true;
    const syncOnce = async () => {
      const sess = await getMobileSession();
      if (!sess) {
        if (active) router.replace('/login' as any);
        return;
      }
      if (active) setImmediateSession(sess);
      try {
        const data = await fetchSyncedWorkspace();
        if (!active) return;
        setWorkspace(data);
        if (!selectedVehicleId && data.vehicles.length > 0) {
          setSelectedVehicleId(data.vehicles[0].id);
        }
        if (!selectedGarageId && data.garages.length > 0) {
          setSelectedGarageId(data.garages[0].id);
        }
      } catch {
        // Retain prior workspace on transient failure
      }
    };
    void syncOnce();
    const timer = setInterval(() => void syncOnce(), 4000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [selectedVehicleId, selectedGarageId]);

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData])
  );

  const stopVehicleWebcam = () => {
    if (vehicleStreamRef.current && typeof vehicleStreamRef.current.getTracks === 'function') {
      vehicleStreamRef.current.getTracks().forEach((track: any) => track.stop());
    }
    vehicleStreamRef.current = null;
  };

  useEffect(() => {
    if (!vehicleWebcamOpen || Platform.OS !== 'web') return;
    let cancelled = false;
    const startCam = async () => {
      setVehicleWebcamError(null);
      try {
        const mediaDevices = (globalThis as any)?.navigator?.mediaDevices;
        if (!mediaDevices?.getUserMedia) {
          setVehicleWebcamError('Camera is unavailable in this browser. Use Take Photo from Files.');
          return;
        }
        const stream = await mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t: any) => t.stop());
          return;
        }
        vehicleStreamRef.current = stream;
        if (vehicleVideoRef.current) {
          vehicleVideoRef.current.srcObject = stream;
          await vehicleVideoRef.current.play?.().catch(() => undefined);
        }
      } catch (err: any) {
        if (!cancelled) {
          setVehicleWebcamError(
            err?.message || 'Could not access camera. Please allow camera permission.'
          );
        }
      }
    };
    void startCam();
    return () => {
      cancelled = true;
      stopVehicleWebcam();
    };
  }, [vehicleWebcamOpen]);

  const handleVehicleCameraOption = async () => {
    setVehiclePhotoChoiceOpen(false);
    if (Platform.OS === 'web') {
      setVehicleWebcamOpen(true);
      return;
    }
    const asset = await launchFromCamera({ aspect: [4, 3], base64: true });
    if (asset) {
      setVehicleImage(asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri);
    }
  };

  const handleCaptureVehicleWebcam = () => {
    const video = vehicleVideoRef.current;
    if (!video || typeof document === 'undefined') return;
    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, width, height);
    setVehicleImage(canvas.toDataURL('image/jpeg', 0.85));
    stopVehicleWebcam();
    setVehicleWebcamOpen(false);
  };

  const handleVehicleFilesOption = async () => {
    setVehiclePhotoChoiceOpen(false);
    const asset = await launchFromLibrary({ aspect: [4, 3], base64: true });
    if (asset) {
      setVehicleImage(asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri);
    }
  };

  const handleAddVehicle = async () => {
    if (!plate.trim() || !make.trim() || !model.trim()) {
      Alert.alert('Missing fields', 'Enter plate, brand, and model.');
      return;
    }
    const res = await addVehicleMobile({
      license_plate: plate,
      make,
      model,
      year: Number(year) || new Date().getFullYear(),
      fuel_type: 'Petrol',
      vehicle_type: 'Sedan',
      image_url: vehicleImage,
    });
    if (res.error) {
      Alert.alert('Error', res.error);
      return;
    }
    setVehicleModal(false);
    setPlate('');
    setMake('');
    setModel('');
    setVehicleImage(null);
    void loadData();
  };

  const handleBookService = async () => {
    if (!selectedVehicleId || !selectedGarageId || !concern.trim()) {
      Alert.alert('Missing details', 'Select vehicle, service center, and describe the issue.');
      return;
    }
    const res = await bookServiceMobile({
      vehicle_id: selectedVehicleId,
      garage_id: selectedGarageId,
      service_type: serviceType,
      preferred_time: '10:00 AM',
      customer_concern: concern,
    });
    if (res.error) {
      Alert.alert('Booking Error', res.error);
      return;
    }
    setBookModal(false);
    setConcern('');
    Alert.alert('Booked', 'Your Digital Job Card is now live on both Mobile and Web.');
    void loadData();
  };

  const session = workspace?.session || immediateSession;
  const displayName =
    session?.profile?.full_name?.trim() ||
    session?.user?.email?.split('@')[0] ||
    'User';
  const displayEmail = session?.profile?.email || session?.user?.email || '';
  const avatarUrl = session?.profile?.avatar_url || null;
  const userId = session?.user?.id;
  const vehicles = (workspace?.vehicles || []).filter((v: any) => v.customer_id === userId);
  const garages = workspace?.garages || [];
  const jobs = (workspace?.jobs || []).filter((j: any) => j.customer_id === userId);
  const customerJobIds = new Set(jobs.map((j: any) => j.id));
  const estimateItems = (workspace?.estimate_items || []).filter((ei: any) =>
    customerJobIds.has(ei.job_id)
  );
  const activeJobs = jobs.filter((j: any) => j.status !== 'completed' && j.status !== 'cancelled');
  const completedJobs = jobs.filter((j: any) => j.status === 'completed' || j.status === 'ready');
  const pendingItems = estimateItems.filter(
    (ei: any) => ei.status === 'pending' && activeJobs.some((aj: any) => aj.id === ei.job_id)
  );
  const pendingCount = pendingItems.length;
  const notificationsList = workspace?.notifications || [];
  const unreadCount = notificationsList.filter((n: any) => !n.is_read).length;

  const dashboardTabs: CustomerPortalKey[] = [
    'dashboard',
    'vehicles',
    'book',
    'notifications',
  ];
  const activeTab: CustomerPortalKey = dashboardTabs.includes(params.tab as CustomerPortalKey)
    ? (params.tab as CustomerPortalKey)
    : 'dashboard';

  const handleSidebarSelect = (key: CustomerPortalKey) => {
    if (dashboardTabs.includes(key)) {
      router.setParams({ tab: key === 'dashboard' ? '' : key });
      return;
    }
    switch (key) {
      case 'tracking':
        router.push('/live-sync?tab=tracking' as any);
        break;
      case 'payments':
        router.push('/live-sync?tab=payments' as any);
        break;
      case 'messages':
        router.push('/live-sync?tab=messages' as any);
        break;
      case 'ratings':
        router.push('/live-sync?tab=ratings' as any);
        break;
      case 'history':
        router.push('/(tabs)/history' as any);
        break;
      case 'profile':
        router.push('/(tabs)/profile' as any);
        break;
      default:
        break;
    }
  };

  return (
    <PortalSidebarShell
      activeKey={activeTab}
      userName={displayName}
      userEmail={displayEmail}
      pendingEstimates={pendingCount}
      unreadNotifications={unreadCount}
      onSelectKey={handleSidebarSelect}
    >
      <ScrollView
        style={{ flex: 1, minHeight: 0 }}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadData();
            }}
          />
        }
      >
        {activeTab === 'dashboard' && (
          <View style={styles.topHeaderCard}>
            <View style={{ flex: 1 }}>
              <Text style={styles.topHeaderTitle}>Customer Dashboard</Text>
              <Text style={styles.topHeaderSub}>
                {displayName}
                {displayEmail ? ` • ${displayEmail}` : ''}
              </Text>
            </View>
            <View style={styles.rolePill}>
              <View style={styles.roleDot} />
              <Text style={styles.rolePillText}>Customer</Text>
            </View>
          </View>
        )}

        {activeTab === 'dashboard' && (
          <View style={styles.welcomeRow}>
            <View style={styles.welcomeGreetingRow}>
              {Boolean(avatarUrl) && (
                <Image source={{ uri: avatarUrl as string }} style={styles.welcomeAvatar} />
              )}
              <View>
                <Text style={styles.welcomeTitle}>Hello, {displayName}</Text>
                <Text style={styles.topHeaderSub}>
                  Real-time vehicle tracking, repair proof &amp; transparent billing
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.bookPillBtn}
              onPress={() => router.setParams({ tab: 'book' })}
            >
              <Ionicons name="calendar-outline" size={15} color="#FFFFFF" />
              <Text style={styles.bookPillBtnText}>Book Service</Text>
            </TouchableOpacity>
          </View>
        )}

        {activeTab === 'dashboard' && (
          <View style={styles.kpiRow}>
            <TouchableOpacity
              style={[styles.kpiCard, styles.kpiBlue]}
              onPress={() => router.setParams({ tab: 'vehicles' })}
            >
              <View style={[styles.kpiIconBox, { backgroundColor: '#DBEAFE' }]}>
                <Ionicons name="car-outline" size={16} color="#2563EB" />
              </View>
              <Text style={styles.kpiVal}>{vehicles.length}</Text>
              <Text style={[styles.kpiLabel, { color: '#2563EB' }]}>Vehicles</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.kpiCard, styles.kpiCyan]}
              onPress={() => router.push('/live-sync?tab=tracking' as any)}
            >
              <View style={[styles.kpiIconBox, { backgroundColor: '#BAE6FD' }]}>
                <Ionicons name="pulse-outline" size={16} color="#0284C7" />
              </View>
              <Text style={styles.kpiVal}>{activeJobs.length}</Text>
              <Text style={[styles.kpiLabel, { color: '#0284C7' }]}>Active</Text>
            </TouchableOpacity>

            <View style={[styles.kpiCard, styles.kpiAmber]}>
              <View style={[styles.kpiIconBox, { backgroundColor: '#FEF3C7' }]}>
                <Ionicons name="time-outline" size={16} color="#B45309" />
              </View>
              <Text style={styles.kpiVal}>{pendingCount}</Text>
              <Text style={[styles.kpiLabel, { color: '#B45309' }]}>Pending</Text>
            </View>

            <TouchableOpacity
              style={[styles.kpiCard, styles.kpiGreen]}
              onPress={() => router.push('/(tabs)/history' as any)}
            >
              <View style={[styles.kpiIconBox, { backgroundColor: '#DCFCE7' }]}>
                <Ionicons name="checkmark-circle-outline" size={16} color="#16A34A" />
              </View>
              <Text style={styles.kpiVal}>{completedJobs.length}</Text>
              <Text style={[styles.kpiLabel, { color: '#16A34A' }]}>Completed</Text>
            </TouchableOpacity>
          </View>
        )}

        {activeTab === 'dashboard' && (
          <View style={styles.welcomeCard}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Available Repair Services</Text>
              <TouchableOpacity onPress={() => router.setParams({ tab: 'book' })}>
                <Text style={styles.sectionLink}>Book Now →</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.repairGrid}>
              {REPAIR_SERVICES_CATALOG.map((srv) => (
                <TouchableOpacity
                  key={srv.name}
                  activeOpacity={0.85}
                  style={styles.repairCard}
                  onPress={() => router.setParams({ tab: 'book' })}
                >
                  <View style={styles.repairIconBox}>
                    <Ionicons name={srv.icon} size={18} color="#2563EB" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.repairTitle}>{srv.name}</Text>
                    <Text style={styles.repairDesc}>{srv.desc}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {activeTab === 'book' && (
          <LiveTrackingExplorer
            mode="book"
            vehicles={vehicles}
            onBookingCreated={() => void loadData()}
          />
        )}

        {activeTab === 'notifications' && (
          <View style={{ gap: 16 }}>
            {/* Top Banner matching Web /notifications */}
            <View style={styles.welcomeCard}>
              <View style={styles.jobTop}>
                <View>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: '#1E293B' }}>
                    Notifications
                  </Text>
                  <Text style={styles.jobMeta}>{unreadCount} unread alerts</Text>
                </View>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: 999,
                    backgroundColor: '#EFF6FF',
                  }}
                >
                  <View
                    style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#16A34A' }}
                  />
                  <Text style={{ fontSize: 11, fontWeight: '600', color: '#2563EB' }}>
                    Customer
                  </Text>
                </View>
              </View>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 22, fontWeight: '700', color: '#1E293B' }}>
                  Notifications
                </Text>
                <Text style={styles.jobMeta}>
                  Real-time updates for bookings, inspections, estimates, payments &amp; messages.
                </Text>
              </View>
              {unreadCount > 0 && (
                <TouchableOpacity
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 999,
                    backgroundColor: '#EFF6FF',
                    borderWidth: 1,
                    borderColor: '#BFDBFE',
                  }}
                  onPress={() =>
                    void markAllNotificationsReadMobile().then(() => loadData())
                  }
                >
                  <Ionicons name="checkmark-done-outline" size={15} color="#2563EB" />
                  <Text style={{ fontSize: 12, fontWeight: '600', color: '#2563EB' }}>
                    Mark All Read
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {notificationsList.length === 0 ? (
              <View
                style={[
                  styles.welcomeCard,
                  { alignItems: 'center', justifyContent: 'center', paddingVertical: 40, gap: 8 },
                ]}
              >
                <Ionicons name="notifications-outline" size={32} color="#94A3B8" />
                <Text style={{ fontSize: 15, fontWeight: '700', color: '#1E293B' }}>
                  You are all caught up
                </Text>
                <Text style={[styles.jobMeta, { textAlign: 'center' }]}>
                  New booking, inspection, approval, and message alerts will appear here.
                </Text>
              </View>
            ) : (
              <View style={[styles.welcomeCard, { padding: 0, overflow: 'hidden', gap: 0 }]}>
                {notificationsList.map((n: any, idx: number) => (
                  <View
                    key={n.id}
                    style={{
                      padding: 16,
                      backgroundColor: n.is_read ? '#FFFFFF' : '#EFF6FF',
                      borderBottomWidth: idx < notificationsList.length - 1 ? 1 : 0,
                      borderBottomColor: '#E2E8F0',
                      flexDirection: 'row',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: 12,
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, flex: 1 }}>
                      <View
                        style={{
                          width: 38,
                          height: 38,
                          borderRadius: 10,
                          backgroundColor: '#DBEAFE',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Ionicons name="notifications-outline" size={18} color="#2563EB" />
                      </View>
                      <View style={{ flex: 1, gap: 3 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Text style={styles.jobVehicle}>{n.title || 'Service Update'}</Text>
                          {!n.is_read && (
                            <View
                              style={{
                                width: 8,
                                height: 8,
                                borderRadius: 4,
                                backgroundColor: '#2563EB',
                              }}
                            />
                          )}
                        </View>
                        <Text style={styles.jobMeta}>{n.message || n.body || 'Tap to view job'}</Text>
                        {n.created_at && (
                          <Text style={{ fontSize: 11, color: '#94A3B8' }}>
                            {new Date(n.created_at).toLocaleString()}
                          </Text>
                        )}
                      </View>
                    </View>

                    <View style={{ alignItems: 'flex-end', gap: 6 }}>
                      {n.job_id && (
                        <TouchableOpacity
                          style={{
                            paddingHorizontal: 10,
                            paddingVertical: 5,
                            borderRadius: 999,
                            backgroundColor: '#EFF6FF',
                          }}
                          onPress={() =>
                            router.push({ pathname: '/live-sync', params: { jobId: n.job_id } } as any)
                          }
                        >
                          <Text style={{ fontSize: 11, fontWeight: '600', color: '#2563EB' }}>
                            Open
                          </Text>
                        </TouchableOpacity>
                      )}
                      {!n.is_read && (
                        <TouchableOpacity
                          style={{
                            paddingHorizontal: 10,
                            paddingVertical: 5,
                            borderRadius: 999,
                            backgroundColor: '#DCFCE7',
                          }}
                          onPress={() =>
                            void markNotificationReadMobile(n.id).then(() => loadData())
                          }
                        >
                          <Text style={{ fontSize: 11, fontWeight: '600', color: '#16A34A' }}>
                            Read
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {activeTab === 'dashboard' && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Active Service Progress</Text>
              <TouchableOpacity onPress={() => router.push('/live-sync' as any)}>
                <Text style={styles.sectionLink}>Open Live Workspace →</Text>
              </TouchableOpacity>
            </View>

            {jobs.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>No active job cards yet.</Text>
              </View>
            ) : (
              jobs.map((job: any) => {
                const v = vehicles.find((item: any) => item.id === job.vehicle_id);
                const g = garages.find((item: any) => item.id === job.garage_id);
                const pct = STAGE_PROGRESS[String(job.status)] ?? 17;
                const pendingOnJob = estimateItems.filter(
                  (ei: any) => ei.job_id === job.id && ei.status === 'pending'
                ).length;
                return (
                  <TouchableOpacity
                    key={job.id}
                    style={styles.jobCard}
                    onPress={() => router.push({ pathname: '/live-sync', params: { jobId: job.id } } as any)}
                  >
                    <View style={styles.jobTop}>
                      <Text style={styles.jobNum}>{job.job_number}</Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Text style={{ fontSize: 11, fontWeight: '700', color: '#2563EB' }}>{pct}%</Text>
                        <View style={styles.badge}>
                          <Text style={styles.badgeText}>{String(job.status).replace('_', ' ').toUpperCase()}</Text>
                        </View>
                      </View>
                    </View>
                    <Text style={styles.jobVehicle}>
                      {v ? `${v.year} ${v.make} ${v.model} (${v.license_plate})` : 'Vehicle Service'}
                    </Text>
                    <Text style={styles.jobMeta}>
                      {g?.name || 'Service Center'} • {job.bay_number}
                    </Text>
                    <View style={{ height: 6, backgroundColor: '#E2E8F0', borderRadius: 999, overflow: 'hidden', marginTop: 4 }}>
                      <View style={{ width: `${pct}%`, height: '100%', backgroundColor: '#2563EB' }} />
                    </View>
                    {pendingOnJob > 0 && (
                      <View style={styles.warnPill}>
                        <Text style={styles.warnText}>{pendingOnJob} repair item(s) awaiting approval</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })
            )}
          </>
        )}

        {activeTab === 'vehicles' && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>My Vehicles ({vehicles.length})</Text>
              <TouchableOpacity onPress={() => setVehicleModal(true)}>
                <Text style={styles.sectionLink}>+ Add Vehicle</Text>
              </TouchableOpacity>
            </View>
            {vehicles.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>No vehicles added yet.</Text>
              </View>
            ) : (
              vehicles.map((v: any) => (
                <View key={v.id} style={styles.vehicleCard}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                    {v.image_url ? (
                      <Image
                        source={{ uri: v.image_url }}
                        style={styles.vehicleThumb}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.vehicleThumbPlaceholder}>
                        <Ionicons name="car-sport-outline" size={20} color="#2563EB" />
                      </View>
                    )}
                    <View style={{ flex: 1 }}>
                      <Text style={styles.jobVehicle}>
                        {v.year} {v.make} {v.model}
                      </Text>
                      <Text style={styles.jobMeta}>Plate: {v.license_plate}</Text>
                    </View>
                  </View>
                  <View style={styles.plateTag}>
                    <Text style={styles.plateText}>{v.license_plate}</Text>
                  </View>
                </View>
              ))
            )}
          </>
        )}
      </ScrollView>

      {/* Add Vehicle Modal */}
      <Modal visible={vehicleModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Add New Vehicle</Text>
            <TextInput style={styles.input} placeholder="Registration Plate (e.g. 7XRT-992)" value={plate} onChangeText={setPlate} />
            <TextInput style={styles.input} placeholder="Brand (e.g. Porsche)" value={make} onChangeText={setMake} />
            <TextInput style={styles.input} placeholder="Model (e.g. Macan S)" value={model} onChangeText={setModel} />
            <TextInput style={styles.input} placeholder="Year" keyboardType="numeric" value={year} onChangeText={setYear} />

            <TouchableOpacity
              style={styles.cameraOptionBtn}
              onPress={() => setVehiclePhotoChoiceOpen(true)}
            >
              <Ionicons name="camera-outline" size={18} color="#2563EB" />
              <Text style={styles.cameraOptionBtnText}>
                {vehicleImage ? 'Change Vehicle Photo' : 'Add Camera Option'}
              </Text>
            </TouchableOpacity>

            {vehicleImage && (
              <View style={styles.vehiclePreviewWrap}>
                <Image
                  source={{ uri: vehicleImage }}
                  style={styles.vehiclePreviewImg}
                  resizeMode="cover"
                />
                <TouchableOpacity
                  style={styles.removePhotoBtn}
                  onPress={() => setVehicleImage(null)}
                >
                  <Ionicons name="trash-outline" size={14} color="#DC2626" />
                  <Text style={styles.removePhotoText}>Remove</Text>
                </TouchableOpacity>
              </View>
            )}

            <View style={styles.actionRow}>
              <TouchableOpacity
                style={styles.outlineBtn}
                onPress={() => {
                  setVehicleModal(false);
                  setVehicleImage(null);
                }}
              >
                <Text style={styles.outlineBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.primaryBtn} onPress={() => void handleAddVehicle()}>
                <Text style={styles.primaryBtnText}>Save Vehicle</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Add Camera Option 2-Choice Modal */}
      <Modal visible={vehiclePhotoChoiceOpen} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { maxWidth: 420, alignSelf: 'center', width: '100%' }]}>
            <Text style={styles.modalTitle}>Add Camera Option</Text>
            <TouchableOpacity
              style={styles.photoChoiceRow}
              onPress={() => void handleVehicleCameraOption()}
            >
              <Ionicons name="camera-outline" size={20} color="#2563EB" />
              <Text style={styles.photoChoiceText}>Take photo with camera</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.photoChoiceRow}
              onPress={() => void handleVehicleFilesOption()}
            >
              <Ionicons name="images-outline" size={20} color="#2563EB" />
              <Text style={styles.photoChoiceText}>Take photo from files</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.outlineBtn}
              onPress={() => setVehiclePhotoChoiceOpen(false)}
            >
              <Text style={styles.outlineBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* PC / Browser Webcam Capture Modal for Vehicle Photo */}
      <Modal visible={vehicleWebcamOpen} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { maxWidth: 460, alignSelf: 'center', width: '100%' }]}>
            <View style={styles.jobTop}>
              <Text style={styles.modalTitle}>Take Photo with Camera</Text>
              <TouchableOpacity
                onPress={() => {
                  stopVehicleWebcam();
                  setVehicleWebcamOpen(false);
                }}
              >
                <Ionicons name="close" size={22} color="#1E293B" />
              </TouchableOpacity>
            </View>
            {vehicleWebcamError ? (
              <Text style={{ fontSize: 13, color: '#DC2626', paddingVertical: 10 }}>
                {vehicleWebcamError}
              </Text>
            ) : Platform.OS === 'web' ? (
              <View style={styles.webcamPreviewWrap}>
                {React.createElement('video', {
                  ref: vehicleVideoRef,
                  autoPlay: true,
                  playsInline: true,
                  muted: true,
                  style: {
                    width: '100%',
                    height: 260,
                    borderRadius: 10,
                    objectFit: 'cover',
                    backgroundColor: '#0F172A',
                  },
                })}
              </View>
            ) : null}
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={styles.outlineBtn}
                onPress={() => {
                  stopVehicleWebcam();
                  setVehicleWebcamOpen(false);
                }}
              >
                <Text style={styles.outlineBtnText}>Cancel</Text>
              </TouchableOpacity>
              {!vehicleWebcamError && (
                <TouchableOpacity style={styles.primaryBtn} onPress={handleCaptureVehicleWebcam}>
                  <Text style={styles.primaryBtnText}>Capture Photo</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* Book Service Modal */}
      <Modal visible={bookModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Book Vehicle Service</Text>
            <Text style={styles.modalLabel}>Vehicle</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 40 }}>
              {vehicles.map((v: any) => (
                <TouchableOpacity
                  key={v.id}
                  onPress={() => setSelectedVehicleId(v.id)}
                  style={[styles.chip, selectedVehicleId === v.id && styles.chipActive]}
                >
                  <Text style={[styles.chipText, selectedVehicleId === v.id && { color: '#FFFFFF' }]}>
                    {v.make} {v.model} ({v.license_plate})
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.modalLabel}>Service Center</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 40 }}>
              {garages.map((g: any) => (
                <TouchableOpacity
                  key={g.id}
                  onPress={() => setSelectedGarageId(g.id)}
                  style={[styles.chip, selectedGarageId === g.id && styles.chipActive]}
                >
                  <Text style={[styles.chipText, selectedGarageId === g.id && { color: '#FFFFFF' }]}>
                    {g.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.modalLabel}>Service Type</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 40 }}>
              {['General Service', 'Brake Service', 'Oil Change', 'Engine Repair', 'AC Repair'].map((st) => (
                <TouchableOpacity
                  key={st}
                  onPress={() => setServiceType(st)}
                  style={[styles.chip, serviceType === st && styles.chipActive]}
                >
                  <Text style={[styles.chipText, serviceType === st && { color: '#FFFFFF' }]}>{st}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <TextInput
              style={[styles.input, { minHeight: 70, textAlignVertical: 'top' }]}
              multiline
              placeholder="Describe vehicle problem or request..."
              value={concern}
              onChangeText={setConcern}
            />

            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.outlineBtn} onPress={() => setBookModal(false)}>
                <Text style={styles.outlineBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.primaryBtn} onPress={() => void handleBookService()}>
                <Text style={styles.primaryBtnText}>Confirm Booking</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </PortalSidebarShell>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  topHeaderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  topHeaderTitle: { fontSize: 16, fontWeight: '700', color: '#1E293B' },
  topHeaderSub: { fontSize: 12, color: '#64748B', marginTop: 2 },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#EFF6FF',
  },
  roleDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#16A34A' },
  rolePillText: { fontSize: 11, fontWeight: '600', color: '#2563EB' },
  welcomeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 2,
  },
  bookPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#2563EB',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
  },
  bookPillBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  welcomeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    gap: 10,
  },
  welcomeLabel: { fontSize: 11, fontWeight: '600', color: '#2563EB' },
  welcomeGreetingRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  welcomeAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: '#DBEAFE',
    backgroundColor: '#EFF6FF',
  },
  welcomeTitle: { fontSize: 22, fontWeight: '800', color: '#1E293B', flexShrink: 1 },
  repairGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  repairCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 185,
    flexGrow: 1,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
  },
  repairIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  repairTitle: { fontSize: 13, fontWeight: '700', color: '#1E293B' },
  repairDesc: { fontSize: 11, color: '#64748B', marginTop: 1 },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    backgroundColor: '#2563EB',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  outlineBtn: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineBtnText: { color: '#2563EB', fontSize: 13, fontWeight: '600' },
  kpiRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  kpiCard: {
    flex: 1,
    minWidth: 140,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 6,
  },
  kpiBlue: { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' },
  kpiCyan: { backgroundColor: '#E0F2FE', borderColor: '#BAE6FD' },
  kpiAmber: { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' },
  kpiGreen: { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' },
  kpiIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiLabel: { fontSize: 12, fontWeight: '600' },
  kpiVal: { fontSize: 24, fontWeight: '800', color: '#1E293B', marginTop: 2 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#1E293B' },
  sectionLink: { fontSize: 12, fontWeight: '600', color: '#2563EB' },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 20,
    alignItems: 'center',
  },
  emptyText: { fontSize: 12, color: '#64748B' },
  jobCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    gap: 6,
  },
  jobTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  jobNum: { fontSize: 12, fontWeight: '700', color: '#2563EB' },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: '#DBEAFE' },
  badgeText: { fontSize: 10, fontWeight: '700', color: '#2563EB' },
  jobVehicle: { fontSize: 14, fontWeight: '700', color: '#1E293B' },
  jobMeta: { fontSize: 12, color: '#64748B' },
  warnPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#FEF3C7',
    marginTop: 4,
  },
  warnText: { fontSize: 11, fontWeight: '600', color: '#B45309' },
  vehicleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  plateTag: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, backgroundColor: '#DBEAFE' },
  plateText: { fontSize: 11, fontWeight: '700', color: '#2563EB' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 18,
    gap: 10,
  },
  modalTitle: { fontSize: 17, fontWeight: '700', color: '#1E293B' },
  modalLabel: { fontSize: 11, fontWeight: '600', color: '#64748B' },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: '#1E293B',
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginRight: 8,
  },
  chipActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  chipText: { fontSize: 11, fontWeight: '600', color: '#1E293B' },
  vehicleThumb: { width: 48, height: 48, borderRadius: 8, backgroundColor: '#EFF6FF' },
  vehicleThumbPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraOptionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: 8,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  cameraOptionBtnText: { color: '#2563EB', fontSize: 13, fontWeight: '600' },
  vehiclePreviewWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 8,
  },
  vehiclePreviewImg: { width: 84, height: 56, borderRadius: 6, backgroundColor: '#E2E8F0' },
  removePhotoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#FEF2F2',
  },
  removePhotoText: { color: '#DC2626', fontSize: 12, fontWeight: '600' },
  photoChoiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  photoChoiceText: { fontSize: 14, fontWeight: '600', color: '#1E293B' },
  webcamPreviewWrap: {
    width: '100%',
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#0F172A',
  },
});
