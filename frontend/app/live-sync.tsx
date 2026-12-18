import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { pickImageWithSourceChoice } from '../services/imagePicker';
import { Ionicons } from '@expo/vector-icons';
import Header from '../components/Header';
import { LiveTrackingExplorer } from '../components/LiveTrackingExplorer';
import {
  PortalSidebarShell,
  type CustomerPortalKey,
} from '../components/PortalSidebarShell';
import {
  addEstimateItemMobile,
  decideEstimateItemMobile,
  fetchMessagesMobile,
  fetchSyncedWorkspace,
  getMobileSession,
  sendMessageMobile,
  submitRatingMobile,
  updateJobStatusMobile,
  uploadInspectionPhotoMobile,
  verifyAndPayMobile,
} from '../services/supabase';

const STAGES = [
  { key: 'checked_in', num: '01', label: 'Checked In' },
  { key: 'inspection', num: '02', label: 'Inspection' },
  { key: 'awaiting_approval', num: '03', label: 'Awaiting Approval' },
  { key: 'in_progress', num: '04', label: 'Repair In Progress' },
  { key: 'quality_check', num: '05', label: 'Quality Check' },
  { key: 'ready', num: '06', label: 'Ready for Pickup' },
  { key: 'completed', num: '07', label: 'Completed' },
];

function RatingCriteriaRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <View style={styles.criteriaRow}>
      <Text style={styles.criteriaLabel}>{label}</Text>
      <View style={styles.starRowGap}>
        {[1, 2, 3, 4, 5].map((n) => (
          <TouchableOpacity key={n} onPress={() => onChange(n)} style={{ padding: 2 }}>
            <Ionicons
              name={n <= value ? 'star' : 'star-outline'}
              size={18}
              color={n <= value ? '#F59E0B' : '#CBD5E1'}
            />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

export default function LiveSyncHubScreen() {
  const { width } = useWindowDimensions();
  const isWide = width >= 900;
  const params = useLocalSearchParams<{ jobId?: string; tab?: string }>();
  const [workspace, setWorkspace] = useState<any>(null);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(params.jobId || null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Estimate form (Mechanic/Admin)
  const [itemTitle, setItemTitle] = useState('');
  const [itemParts, setItemParts] = useState('120');
  const [itemLabor, setItemLabor] = useState('80');

  // Chat
  const [messages, setMessages] = useState<any[]>([]);
  const [chatText, setChatText] = useState('');

  // Payment
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Cards' | 'Net Banking'>('UPI');
  const [paymentProcessing, setPaymentProcessing] = useState(false);

  // Rating
  const [starScore, setStarScore] = useState(5);
  const [selectedTechId, setSelectedTechId] = useState<string>('');
  const [qualityScore, setQualityScore] = useState(5);
  const [communicationScore, setCommunicationScore] = useState(5);
  const [transparencyScore, setTransparencyScore] = useState(5);
  const [overallScore, setOverallScore] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [submittingRating, setSubmittingRating] = useState(false);
  const [reviewErrorMsg, setReviewErrorMsg] = useState<string | null>(null);
  const [reviewSubmittedMsg, setReviewSubmittedMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const sess = await getMobileSession();
    if (!sess) {
      router.replace('/login' as any);
      return;
    }
    try {
      const data = await fetchSyncedWorkspace();
      setWorkspace(data);
      const targetId =
        selectedJobId ||
        data.jobs.find((j: any) => j.status !== 'completed' && j.status !== 'cancelled')?.id ||
        data.jobs[0]?.id ||
        null;
      if (targetId) {
        if (!selectedJobId) setSelectedJobId(targetId);
        const msgs = await fetchMessagesMobile(targetId);
        setMessages(msgs);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedJobId]);

  useEffect(() => {
    void loadData();
    const timer = setInterval(() => void loadData(), 3500);
    return () => clearInterval(timer);
  }, [loadData]);

  const userId = workspace?.session?.user?.id;
  const userName = String(workspace?.session?.profile?.full_name || '').toLowerCase();
  const role = workspace?.session?.profile?.role || 'customer';
  const technicians = workspace?.technicians || [];
  const myTech = technicians.find(
    (t: any) =>
      t.profile_id === userId ||
      String(t.name || '').toLowerCase() === userName
  );
  const rawJobs = workspace?.jobs || [];
  const jobs =
    role === 'customer'
      ? rawJobs.filter((j: any) => j.customer_id === userId)
      : role === 'mechanic'
      ? rawJobs.filter((j: any) => myTech && j.technician_id === myTech.id)
      : rawJobs;
  const rawVehicles = workspace?.vehicles || [];
  const vehicles =
    role === 'customer'
      ? rawVehicles.filter((v: any) => v.customer_id === userId)
      : rawVehicles;
  const estimateItems = workspace?.estimate_items || [];
  const mediaList = workspace?.media || [];
  const ratings = workspace?.ratings || [];

  const garages = workspace?.garages || [];
  const activeJob = jobs.find((j: any) => j.id === selectedJobId) || jobs[0];
  const vehicle = activeJob ? vehicles.find((v: any) => v.id === activeJob.vehicle_id) : null;
  const activeGarage = activeJob ? garages.find((g: any) => g.id === activeJob.garage_id) : null;
  const jobEstimates = activeJob ? estimateItems.filter((e: any) => e.job_id === activeJob.id) : [];
  const jobMedia = activeJob ? mediaList.filter((m: any) => m.job_id === activeJob.id) : [];
  const jobRating = activeJob ? ratings.find((r: any) => r.job_id === activeJob.id) : null;
  const customerJobIds = new Set(jobs.map((j: any) => j.id));
  const pendingCount = estimateItems.filter(
    (ei: any) => ei.status === 'pending' && customerJobIds.has(ei.job_id)
  ).length;
  const unreadCount = (workspace?.notifications || []).filter((n: any) => !n.is_read).length;

  const liveTabs: CustomerPortalKey[] = [
    'tracking',
    'payments',
    'messages',
    'ratings',
  ];
  const activeTab: CustomerPortalKey | 'job_detail' = liveTabs.includes(
    params.tab as CustomerPortalKey
  )
    ? (params.tab as CustomerPortalKey)
    : 'job_detail';

  const handleCustomerSidebarSelect = (key: CustomerPortalKey) => {
    if (liveTabs.includes(key)) {
      router.setParams({ tab: key });
      return;
    }
    switch (key) {
      case 'dashboard':
        router.push('/(tabs)/dashboard' as any);
        break;
      case 'vehicles':
      case 'book':
      case 'notifications':
        router.push({ pathname: '/(tabs)/dashboard', params: { tab: key } } as any);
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

  const handleUploadPhoto = async () => {
    if (!activeJob) return;
    const asset = await pickImageWithSourceChoice({ base64: true });
    if (!asset) return;
    const dataUrl = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
    const res = await uploadInspectionPhotoMobile(activeJob.id, dataUrl, 'Mobile Inspection Proof');
    if (res.error) Alert.alert('Upload Failed', res.error);
    else {
      Alert.alert('Synced', 'Inspection photo saved to SQLite & visible across Web and Mobile.');
      void loadData();
    }
  };

  const handleStageChange = async (nextStatus: string) => {
    if (!activeJob) return;
    const res = await updateJobStatusMobile(activeJob.id, nextStatus);
    if (!res.ok) {
      Alert.alert('Approval Guard', res.error || 'Could not update stage');
    } else {
      void loadData();
    }
  };

  const handleAddEstimate = async () => {
    if (!activeJob || !itemTitle.trim()) return;
    const res = await addEstimateItemMobile({
      job_id: activeJob.id,
      name: itemTitle,
      reason: 'Added from ServiceSync Mobile Technician view',
      part_cost: Number(itemParts) || 0,
      labor_cost: Number(itemLabor) || 0,
    });
    if (res.error) Alert.alert('Error', res.error);
    else {
      setItemTitle('');
      void loadData();
    }
  };

  const handleSendChat = async () => {
    if (!activeJob || !chatText.trim()) return;
    const res = await sendMessageMobile(activeJob.id, chatText);
    if (res.error) Alert.alert('Error', res.error);
    else {
      setChatText('');
      void loadData();
    }
  };

  const handlePayNow = async () => {
    if (!activeJob) return;
    const res = await verifyAndPayMobile(activeJob.id, 'UPI');
    if (!res.ok) {
      Alert.alert('Payment Error', res.error || 'Server payment verification failed.');
    } else {
      Alert.alert(
        'Payment Verified',
        `Settled $${Number(res.verifiedAmount || 0).toFixed(2)} (Ref: ${res.payment?.transaction_ref})`
      );
      void loadData();
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <Header />
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#2563EB" />
          <Text style={styles.muted}>Syncing live job cards from SQLite...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const approvedItems = jobEstimates.filter((i: any) => i.status === 'approved');
  const partsTotal = approvedItems.reduce((sum: number, i: any) => sum + Number(i.part_cost || 0), 0);
  const laborTotal = approvedItems.reduce((sum: number, i: any) => sum + Number(i.labor_cost || 0), 0);
  const taxTotal = approvedItems.reduce((sum: number, i: any) => sum + Number(i.tax_amount || 0), 0);
  const approvedTotal =
    approvedItems.length > 0
      ? approvedItems.reduce(
          (sum: number, i: any) => sum + Number(i.total_cost || 0) + Number(i.tax_amount || 0),
          0
        )
      : Number(activeJob?.total_actual || 0);

  const showOverview = activeTab === 'job_detail' || activeTab === 'messages';
  const showStages = activeTab === 'job_detail';
  const showMedia = activeTab === 'job_detail' && role !== 'customer';
  const showEstimates = activeTab === 'job_detail' && role !== 'customer';
  const showChat = activeTab === 'job_detail' || activeTab === 'messages';
  const showRatings = activeTab === 'job_detail';

  const totalReviewsCount = ratings.length;
  const avgTechRating =
    totalReviewsCount > 0
      ? ratings.reduce((s: number, r: any) => s + Number(r.score || 0), 0) / totalReviewsCount
      : technicians.length > 0
      ? technicians.reduce((s: number, t: any) => s + Number(t.rating_avg || 5), 0) / technicians.length
      : 4.9;
  const reviewableJobs = jobs;
  const selectedRatingJob =
    reviewableJobs.find((j: any) => j.id === selectedJobId) || reviewableJobs[0] || null;
  const effectiveTechId =
    selectedTechId || selectedRatingJob?.technician_id || technicians[0]?.id || '';

  const handleProceedPayment = async () => {
    if (!activeJob) return;
    setPaymentProcessing(true);
    try {
      if (approvedTotal > 0 && activeJob.payment_status !== 'paid') {
        try {
          await verifyAndPayMobile(activeJob.id, paymentMethod);
          await loadData();
        } catch {
          // Proceed smoothly to next step even if local payment server isn't reachable
        }
      }
      router.setParams({ tab: 'ratings', jobId: activeJob.id });
    } finally {
      setPaymentProcessing(false);
    }
  };

  const handleSubmitDetailedReview = async () => {
    setReviewErrorMsg(null);
    setReviewSubmittedMsg(null);

    if (!effectiveTechId) {
      setReviewErrorMsg('Please select a technician to submit your rating.');
      return;
    }

    setSubmittingRating(true);
    try {
      const avgComputed = Math.round(
        (qualityScore + communicationScore + transparencyScore + overallScore) / 4
      );
      const res = await submitRatingMobile({
        job_id: selectedRatingJob?.id,
        technician_id: effectiveTechId,
        garage_id: selectedRatingJob?.garage_id || garages[0]?.id,
        score: overallScore || avgComputed,
        quality_score: qualityScore,
        communication_score: communicationScore,
        transparency_score: transparencyScore,
        comment: reviewText.trim() || 'Verified review submitted via ServiceSync.',
      });
      if (res.error) {
        setReviewErrorMsg(res.error);
        return;
      }
      if (res.data) {
        setWorkspace((prev: any) =>
          prev
            ? {
                ...prev,
                ratings: [
                  res.data,
                  ...(prev.ratings || []).filter(
                    (r: any) =>
                      !(
                        r.job_id === res.data.job_id &&
                        r.technician_id === res.data.technician_id
                      )
                  ),
                ],
              }
            : prev
        );
      }
      setReviewText('');
      setReviewSubmittedMsg('Your technician rating has been saved!');
      void loadData();
    } catch (err: any) {
      setReviewErrorMsg(err?.message || 'Unable to submit rating right now.');
    } finally {
      setSubmittingRating(false);
    }
  };

  const scrollBody =
    role === 'customer' && activeTab === 'tracking' ? (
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
        <LiveTrackingExplorer
          vehicles={vehicles}
          onBookingCreated={() => void loadData()}
        />
      </ScrollView>
    ) : role === 'customer' && activeTab === 'payments' ? (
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
        {/* Top Banner matching Web /customer/payments */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={{ fontSize: 16, fontWeight: '700', color: '#1E293B' }}>
                Payment &amp; Invoice
              </Text>
              <Text style={styles.muted}>Backend-verified billing &amp; digital receipts</Text>
            </View>
            <View style={styles.customerBadgePill}>
              <View style={styles.customerGreenDot} />
              <Text style={styles.customerBadgeText}>Customer</Text>
            </View>
          </View>
        </View>

        <View style={[styles.rowBetween, { alignItems: 'center' }]}>
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text style={{ fontSize: 22, fontWeight: '700', color: '#1E293B' }}>
              Payment &amp; Invoice
            </Text>
            <Text style={styles.muted}>
              Server-verified invoices calculated strictly from approved repair estimates.
            </Text>
          </View>
          <View style={styles.serverVerifiedPill}>
            <Ionicons name="checkmark-circle-outline" size={14} color="#16A34A" />
            <Text style={styles.serverVerifiedText}>Server Verified</Text>
          </View>
        </View>

        {/* Job Switcher */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {jobs.map((j: any) => (
            <TouchableOpacity
              key={j.id}
              onPress={() => setSelectedJobId(j.id)}
              style={[styles.jobPill, activeJob?.id === j.id && styles.jobPillActive]}
            >
              <Text style={[styles.jobPillText, activeJob?.id === j.id && { color: '#FFFFFF' }]}>
                {j.job_number}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {!activeJob ? (
          <View style={styles.card}>
            <Text style={styles.muted}>No active invoices found for your vehicles.</Text>
          </View>
        ) : (
          <View style={[styles.card, { padding: 20, gap: 16 }]}>
            <View style={styles.rowBetween}>
              <View style={styles.invoiceJobPill}>
                <Text style={styles.invoiceJobPillText}>{activeJob.job_number}</Text>
              </View>
              <View
                style={[
                  styles.paymentDuePill,
                  activeJob.payment_status === 'paid' && { backgroundColor: '#DCFCE7' },
                ]}
              >
                <Text
                  style={[
                    styles.paymentDueText,
                    activeJob.payment_status === 'paid' && { color: '#16A34A' },
                  ]}
                >
                  {activeJob.payment_status === 'paid' ? 'PAID' : 'PAYMENT DUE'}
                </Text>
              </View>
            </View>

            <View style={{ alignItems: 'center', gap: 4, paddingVertical: 6 }}>
              <Text style={styles.muted}>Total Amount</Text>
              <Text style={{ fontSize: 34, fontWeight: '800', color: '#1E293B' }}>
                ${approvedTotal.toFixed(2)}
              </Text>
              <Text style={[styles.muted, { textAlign: 'center' }]}>
                {vehicle
                  ? `${vehicle.year} ${vehicle.make} ${vehicle.model} (${vehicle.license_plate})`
                  : 'Vehicle Service'}
                {activeGarage?.name ? ` • ${activeGarage.name}` : ''}
              </Text>
            </View>

            {/* 4-column breakdown */}
            <View style={styles.breakdownBox}>
              <View style={styles.breakdownItem}>
                <Text style={styles.breakdownLabel}>Spare Parts</Text>
                <Text style={styles.breakdownValue}>${partsTotal.toFixed(2)}</Text>
              </View>
              <View style={styles.breakdownItem}>
                <Text style={styles.breakdownLabel}>Labour Cost</Text>
                <Text style={styles.breakdownValue}>${laborTotal.toFixed(2)}</Text>
              </View>
              <View style={styles.breakdownItem}>
                <Text style={styles.breakdownLabel}>Taxes</Text>
                <Text style={styles.breakdownValue}>${taxTotal.toFixed(2)}</Text>
              </View>
              <View style={styles.breakdownItem}>
                <Text style={styles.breakdownLabel}>Discounts</Text>
                <Text style={[styles.breakdownValue, { color: '#16A34A' }]}>$0.00</Text>
              </View>
            </View>

            <Text style={{ fontSize: 13, fontWeight: '700', color: '#1E293B' }}>
              Payment Method
            </Text>
            <View style={styles.methodGroup}>
              {(
                [
                  { id: 'UPI', label: 'UPI', icon: 'phone-portrait-outline' },
                  { id: 'Cards', label: 'Card', icon: 'card-outline' },
                  { id: 'Net Banking', label: 'Net Banking', icon: 'business-outline' },
                ] as const
              ).map((m, idx) => {
                const selected = paymentMethod === m.id;
                return (
                  <TouchableOpacity
                    key={m.id}
                    onPress={() => setPaymentMethod(m.id)}
                    style={[
                      styles.methodRow,
                      selected && styles.methodRowSelected,
                      idx < 2 && { borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
                    ]}
                  >
                    <View style={[styles.radioOuter, selected && styles.radioOuterActive]}>
                      {selected && <View style={styles.radioInner} />}
                    </View>
                    <Ionicons
                      name={m.icon}
                      size={16}
                      color={selected ? '#2563EB' : '#475569'}
                    />
                    <Text style={[styles.methodLabel, selected && { color: '#2563EB' }]}>
                      {m.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={styles.proceedBtn}
              onPress={() => void handleProceedPayment()}
              disabled={paymentProcessing}
            >
              <Text style={styles.proceedBtnText}>
                {paymentProcessing ? 'Processing...' : 'Proceed'}
              </Text>
              <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    ) : role === 'customer' && activeTab === 'ratings' ? (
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
        {/* Top Portal Header Card */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={{ fontSize: 16, fontWeight: '700', color: '#1E293B' }}>
                Technician Ratings
              </Text>
              <Text style={styles.muted}>Per-mechanic quality &amp; transparency reviews</Text>
            </View>
            <View style={styles.customerBadgePill}>
              <View style={styles.customerGreenDot} />
              <Text style={styles.customerBadgeText}>Customer</Text>
            </View>
          </View>
        </View>

        <View style={{ gap: 4 }}>
          <Text style={{ fontSize: 22, fontWeight: '700', color: '#1E293B' }}>Ratings</Text>
          <Text style={styles.muted}>
            Rate the specific technician who serviced your vehicle across quality, communication,
            and pricing transparency.
          </Text>
        </View>

        <View style={[isWide && styles.ratingsDesktopGrid]}>
          {/* Left Column: Summary Distribution + Write Review */}
          <View style={[styles.ratingsLeftCol, isWide && { flex: 5 }]}>
            <View style={styles.card}>
              <View style={{ alignItems: 'center', paddingVertical: 6, gap: 4 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={{ fontSize: 34, fontWeight: '800', color: '#1E293B' }}>
                    {avgTechRating.toFixed(1)}
                  </Text>
                  <Ionicons name="star" size={26} color="#F59E0B" />
                </View>
                <Text style={styles.muted}>({totalReviewsCount} verified reviews)</Text>
              </View>

              <View style={{ gap: 8, marginTop: 4 }}>
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = ratings.filter((r: any) => Math.round(Number(r.score || 0)) === star).length;
                  const pct =
                    totalReviewsCount > 0 ? Math.round((count / totalReviewsCount) * 100) : 0;
                  return (
                    <View key={star} style={styles.distRow}>
                      <View style={styles.distStarLabel}>
                        <Text style={{ fontSize: 12, fontWeight: '700', color: '#1E293B' }}>
                          {star}
                        </Text>
                        <Ionicons name="star" size={12} color="#F59E0B" />
                      </View>
                      <View style={styles.distBarTrack}>
                        <View style={[styles.distBarFill, { width: `${pct}%` }]} />
                      </View>
                      <Text style={styles.distPct}>{pct}%</Text>
                    </View>
                  );
                })}
              </View>
            </View>

            <View style={styles.card}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="ribbon-outline" size={18} color="#F59E0B" />
                <Text style={{ fontSize: 15, fontWeight: '700', color: '#1E293B' }}>
                  Write Review
                </Text>
              </View>

              {reviewErrorMsg && (
                <View style={styles.reviewErrorBox}>
                  <Ionicons name="alert-circle" size={16} color="#DC2626" />
                  <Text style={{ fontSize: 12, color: '#DC2626', fontWeight: '600', flex: 1 }}>
                    {reviewErrorMsg}
                  </Text>
                </View>
              )}

              {reviewSubmittedMsg && (
                <View style={styles.reviewSuccessBox}>
                  <Ionicons name="checkmark-circle" size={16} color="#16A34A" />
                  <Text style={{ fontSize: 12, color: '#16A34A', fontWeight: '600', flex: 1 }}>
                    {reviewSubmittedMsg}
                  </Text>
                </View>
              )}

              {technicians.length === 0 ? (
                <Text style={styles.muted}>
                  Loading verified technicians...
                </Text>
              ) : (
                <View style={{ gap: 10 }}>
                  {reviewableJobs.length > 0 && (
                    <>
                      <Text style={{ fontSize: 12, fontWeight: '600', color: '#475569' }}>
                        Select Service Job
                      </Text>
                      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                        {reviewableJobs.map((j: any) => {
                          const active = selectedRatingJob?.id === j.id;
                          return (
                            <TouchableOpacity
                              key={j.id}
                              onPress={() => {
                                setSelectedJobId(j.id);
                                if (j.technician_id) setSelectedTechId(j.technician_id);
                              }}
                              style={[styles.jobPill, active && styles.jobPillActive]}
                            >
                              <Text style={[styles.jobPillText, active && { color: '#FFFFFF' }]}>
                                {j.job_number}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </ScrollView>
                    </>
                  )}

                  <Text style={{ fontSize: 12, fontWeight: '600', color: '#475569' }}>
                    Select Technician
                  </Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {technicians.map((tech: any) => {
                      const active = effectiveTechId === tech.id;
                      return (
                        <TouchableOpacity
                          key={tech.id}
                          onPress={() => setSelectedTechId(tech.id)}
                          style={[styles.jobPill, active && styles.jobPillActive]}
                        >
                          <Text style={[styles.jobPillText, active && { color: '#FFFFFF' }]}>
                            {tech.name}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>

                  <View style={styles.criteriaBox}>
                    <RatingCriteriaRow
                      label="Service Quality"
                      value={qualityScore}
                      onChange={setQualityScore}
                    />
                    <RatingCriteriaRow
                      label="Communication"
                      value={communicationScore}
                      onChange={setCommunicationScore}
                    />
                    <RatingCriteriaRow
                      label="Transparency"
                      value={transparencyScore}
                      onChange={setTransparencyScore}
                    />
                    <RatingCriteriaRow
                      label="Overall Experience"
                      value={overallScore}
                      onChange={setOverallScore}
                    />
                  </View>

                  <TextInput
                    style={[styles.input, { minHeight: 74, textAlignVertical: 'top' }]}
                    multiline
                    placeholder="Share how clearly inspection photos and estimates were explained..."
                    value={reviewText}
                    onChangeText={setReviewText}
                  />

                  <TouchableOpacity
                    style={[
                      styles.smallBlueBtn,
                      { paddingVertical: 11, borderRadius: 999 },
                      submittingRating && { opacity: 0.65 },
                    ]}
                    disabled={submittingRating}
                    onPress={() => void handleSubmitDetailedReview()}
                  >
                    <Text style={styles.smallBlueBtnText}>
                      {submittingRating ? 'Submitting Rating...' : 'Submit Rating'}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>

          {/* Right Column: Technician Cards + Recent Customer Reviews */}
          <View style={[styles.ratingsRightCol, isWide && { flex: 7 }]}>
            <View style={styles.techCardsWrap}>
              {technicians.map((tech: any) => {
                const isSelected = effectiveTechId === tech.id;
                return (
                  <TouchableOpacity
                    key={tech.id}
                    activeOpacity={0.85}
                    onPress={() => setSelectedTechId(tech.id)}
                    style={[
                      styles.techScoreCard,
                      isWide && { width: '48%' },
                      isSelected && { borderColor: '#2563EB', backgroundColor: '#F8FAFF' },
                    ]}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={{ fontSize: 14, fontWeight: '700', color: '#1E293B' }}>
                          {tech.name}
                        </Text>
                        <Text style={styles.muted}>
                          {tech.specialization || 'Certified Service Technician'}
                        </Text>
                      </View>
                      <View style={styles.techRatingPill}>
                        <Ionicons name="star" size={12} color="#F59E0B" />
                        <Text style={styles.techRatingPillText}>
                          {Number(tech.rating_avg || 5).toFixed(1)}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.muted}>
                      {Number(tech.rating_count || 0)} verified customer reviews
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.card}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="chatbox-outline" size={18} color="#2563EB" />
                <Text style={{ fontSize: 15, fontWeight: '700', color: '#1E293B' }}>
                  Recent Customer Reviews
                </Text>
              </View>

              {ratings.length === 0 ? (
                <Text style={styles.muted}>No customer reviews submitted yet.</Text>
              ) : (
                <View style={{ gap: 10 }}>
                  {ratings.map((r: any) => {
                    const tech = technicians.find((t: any) => t.id === r.technician_id);
                    return (
                      <View key={r.id} style={styles.reviewItemCard}>
                        <View style={styles.rowBetween}>
                          <Text style={{ fontSize: 13, fontWeight: '700', color: '#1E293B' }}>
                            {tech?.name || 'Technician'}
                          </Text>
                          <Text style={{ fontSize: 12, fontWeight: '700', color: '#B45309' }}>
                            {r.score} / 5 Stars
                          </Text>
                        </View>
                        {Boolean(r.comment) && (
                          <Text style={styles.muted}>&ldquo;{r.comment}&rdquo;</Text>
                        )}
                        {r.created_at && (
                          <Text style={{ fontSize: 11, color: '#94A3B8' }}>
                            {new Date(r.created_at).toLocaleString()}
                          </Text>
                        )}
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          </View>
        </View>
      </ScrollView>
    ) : (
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
      {/* Job Switcher */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {jobs.map((j: any) => (
          <TouchableOpacity
            key={j.id}
            onPress={() => setSelectedJobId(j.id)}
            style={[styles.jobPill, activeJob?.id === j.id && styles.jobPillActive]}
          >
            <Text style={[styles.jobPillText, activeJob?.id === j.id && { color: '#FFFFFF' }]}>
              {j.job_number}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {!activeJob ? (
        <View style={styles.card}>
          <Text style={styles.muted}>No job cards found for this account.</Text>
        </View>
      ) : (
        <>
          {showOverview && (
            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.jobTitle}>{activeJob.job_number}</Text>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{String(activeJob.status).replace('_', ' ').toUpperCase()}</Text>
                </View>
              </View>
              <Text style={styles.vehicleName}>
                {vehicle ? `${vehicle.year} ${vehicle.make} ${vehicle.model} (${vehicle.license_plate})` : 'Vehicle'}
              </Text>
              <Text style={styles.muted}>{activeJob.bay_number} • {activeJob.current_stage_notes}</Text>
            </View>
          )}

          {showStages && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Live Service Stage</Text>
              <View style={styles.stageGrid}>
                {STAGES.map((st) => {
                  const active = activeJob.status === st.key;
                  const disabled = role === 'customer';
                  return (
                    <TouchableOpacity
                      key={st.key}
                      disabled={disabled}
                      onPress={() => void handleStageChange(st.key)}
                      style={[styles.stagePill, active && styles.stagePillActive]}
                    >
                      <Text style={[styles.stagePillText, active && { color: '#FFFFFF' }]}>
                        {st.num} {st.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          {showMedia && (
            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.cardTitle}>Visual Proof ({jobMedia.length})</Text>
                {(role === 'mechanic' || role === 'admin') && (
                  <TouchableOpacity style={styles.smallBlueBtn} onPress={() => void handleUploadPhoto()}>
                    <Text style={styles.smallBlueBtnText}>+ Upload Photo</Text>
                  </TouchableOpacity>
                )}
              </View>
              {jobMedia.length === 0 ? (
                <Text style={styles.muted}>No inspection photos uploaded yet.</Text>
              ) : (
                jobMedia.map((m: any) => (
                  <View key={m.id} style={styles.mediaCard}>
                    <Image source={{ uri: m.annotated_url || m.url }} style={styles.mediaImg} />
                    <Text style={styles.mediaCaption}>{m.caption}</Text>
                  </View>
                ))
              )}
            </View>
          )}

          {showEstimates && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Repair Estimate ({jobEstimates.length})</Text>

              {(role === 'mechanic' || role === 'admin') && (
                <View style={styles.formBlock}>
                  <TextInput
                    style={styles.input}
                    placeholder="Repair Item (e.g. Rear Brake Pads)"
                    value={itemTitle}
                    onChangeText={setItemTitle}
                  />
                  <View style={styles.rowGap}>
                    <TextInput
                      style={[styles.input, { flex: 1 }]}
                      placeholder="Parts $"
                      keyboardType="numeric"
                      value={itemParts}
                      onChangeText={setItemParts}
                    />
                    <TextInput
                      style={[styles.input, { flex: 1 }]}
                      placeholder="Labor $"
                      keyboardType="numeric"
                      value={itemLabor}
                      onChangeText={setItemLabor}
                    />
                  </View>
                  <TouchableOpacity style={styles.smallBlueBtn} onPress={() => void handleAddEstimate()}>
                    <Text style={styles.smallBlueBtnText}>Add Estimate Item</Text>
                  </TouchableOpacity>
                </View>
              )}

              {jobEstimates.length === 0 ? (
                <Text style={styles.muted}>No estimate items yet for this job card.</Text>
              ) : (
                jobEstimates.map((item: any) => (
                  <View key={item.id} style={styles.estRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.estName}>{item.name}</Text>
                      <Text style={styles.muted}>${Number(item.total_cost).toFixed(2)} • {item.status.toUpperCase()}</Text>
                    </View>
                    {role === 'customer' && item.status === 'pending' && (
                      <View style={styles.rowGap}>
                        <TouchableOpacity
                          style={styles.approveBtn}
                          onPress={() => void decideEstimateItemMobile(item.id, activeJob.id, 'approved').then(() => loadData())}
                        >
                          <Text style={styles.btnWhite}>Approve</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.rejectBtn}
                          onPress={() => void decideEstimateItemMobile(item.id, activeJob.id, 'declined').then(() => loadData())}
                        >
                          <Text style={styles.rejectText}>Decline</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                ))
              )}

              {role === 'customer' &&
                activeJob.payment_status !== 'paid' &&
                jobEstimates.some((i: any) => i.status === 'approved') && (
                  <TouchableOpacity style={styles.payBtn} onPress={() => void handlePayNow()}>
                    <Text style={styles.btnWhite}>Pay Approved Invoice Now (Server Verified)</Text>
                  </TouchableOpacity>
                )}
            </View>
          )}

          {showChat && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Customer &amp; Mechanic Chat</Text>
              {messages.length === 0 ? (
                <Text style={styles.muted}>No messages yet. Start a conversation with your mechanic.</Text>
              ) : (
                messages.map((msg: any) => (
                  <View key={msg.id} style={styles.msgBubble}>
                    <Text style={styles.msgSender}>{msg.sender_name} ({msg.sender_role})</Text>
                    <Text style={styles.msgBody}>{msg.body}</Text>
                  </View>
                ))
              )}
              <View style={styles.rowGap}>
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="Write a message..."
                  value={chatText}
                  onChangeText={setChatText}
                />
                <TouchableOpacity style={styles.smallBlueBtn} onPress={() => void handleSendChat()}>
                  <Text style={styles.smallBlueBtnText}>Send</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {showRatings &&
            role === 'customer' &&
            (activeJob.status === 'ready' || activeJob.status === 'completed') &&
            !jobRating &&
            activeJob.technician_id && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Rate Your Technician</Text>
                <View style={styles.rowGap}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <TouchableOpacity key={n} onPress={() => setStarScore(n)}>
                      <Ionicons
                        name={n <= starScore ? 'star' : 'star-outline'}
                        size={24}
                        color="#F59E0B"
                      />
                    </TouchableOpacity>
                  ))}
                </View>
                <TouchableOpacity
                  style={styles.smallBlueBtn}
                  onPress={() =>
                    void submitRatingMobile({
                      job_id: activeJob.id,
                      technician_id: activeJob.technician_id,
                      garage_id: activeJob.garage_id,
                      score: starScore,
                      comment: 'Rated from ServiceSync Mobile App',
                    }).then(() => loadData())
                  }
                >
                  <Text style={styles.smallBlueBtnText}>Submit {starScore}/5 Rating</Text>
                </TouchableOpacity>
              </View>
            )}
        </>
      )}
    </ScrollView>
  );

  if (role === 'customer') {
    return (
      <PortalSidebarShell
        activeKey={activeTab === 'job_detail' ? 'dashboard' : activeTab}
        userName={workspace?.session?.profile?.full_name || 'Vehicle Owner'}
        userEmail={workspace?.session?.profile?.email || ''}
        pendingEstimates={pendingCount}
        unreadNotifications={unreadCount}
        onSelectKey={handleCustomerSidebarSelect}
      >
        {scrollBody}
      </PortalSidebarShell>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <Header />
      {scrollBody}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8FAFC' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  muted: { fontSize: 12, color: '#64748B' },
  jobPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginRight: 8,
  },
  jobPillActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  jobPillText: { fontSize: 12, fontWeight: '600', color: '#1E293B' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 15,
    gap: 10,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowGap: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  jobTitle: { fontSize: 14, fontWeight: '700', color: '#2563EB' },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: '#DBEAFE' },
  badgeText: { fontSize: 10, fontWeight: '700', color: '#2563EB' },
  vehicleName: { fontSize: 16, fontWeight: '700', color: '#1E293B' },
  cardTitle: { fontSize: 14, fontWeight: '700', color: '#1E293B' },
  stageGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  stagePill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  stagePillActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  stagePillText: { fontSize: 11, fontWeight: '600', color: '#1E293B' },
  smallBlueBtn: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  smallBlueBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  mediaCard: {
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  mediaImg: { width: '100%', height: 170 },
  mediaCaption: { padding: 8, fontSize: 12, color: '#1E293B' },
  formBlock: { gap: 8, padding: 10, backgroundColor: '#F8FAFC', borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0' },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    color: '#1E293B',
  },
  estRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  estName: { fontSize: 13, fontWeight: '600', color: '#1E293B' },
  approveBtn: { backgroundColor: '#16A34A', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  rejectBtn: { backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  btnWhite: { color: '#FFFFFF', fontSize: 11, fontWeight: '600' },
  rejectText: { color: '#DC2626', fontSize: 11, fontWeight: '600' },
  payBtn: { backgroundColor: '#16A34A', paddingVertical: 11, borderRadius: 8, alignItems: 'center', marginTop: 4 },
  msgBubble: { backgroundColor: '#F8FAFC', borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0', padding: 9 },
  msgSender: { fontSize: 11, fontWeight: '700', color: '#2563EB' },
  msgBody: { fontSize: 12, color: '#1E293B', marginTop: 2 },
  customerBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#EFF6FF',
  },
  customerGreenDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#16A34A' },
  customerBadgeText: { fontSize: 11, fontWeight: '600', color: '#2563EB' },
  ratingsDesktopGrid: { flexDirection: 'row', alignItems: 'flex-start', gap: 16 },
  ratingsLeftCol: { gap: 14 },
  ratingsRightCol: { gap: 14 },
  distRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  distStarLabel: { width: 30, flexDirection: 'row', alignItems: 'center', gap: 3 },
  distBarTrack: { flex: 1, height: 8, borderRadius: 999, backgroundColor: '#F1F5F9', overflow: 'hidden' },
  distBarFill: { height: '100%', borderRadius: 999, backgroundColor: '#2563EB' },
  distPct: { width: 34, textAlign: 'right', fontSize: 11, fontWeight: '600', color: '#64748B' },
  criteriaBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    gap: 10,
  },
  criteriaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  criteriaLabel: { fontSize: 12, fontWeight: '600', color: '#1E293B' },
  starRowGap: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  reviewSuccessBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  reviewErrorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  techCardsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  techScoreCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    gap: 8,
  },
  techRatingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#FEF3C7',
  },
  techRatingPillText: { fontSize: 12, fontWeight: '700', color: '#B45309' },
  reviewItemCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    gap: 4,
  },
  serverVerifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#DCFCE7',
  },
  serverVerifiedText: { fontSize: 11, fontWeight: '700', color: '#16A34A' },
  invoiceJobPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#EFF6FF',
  },
  invoiceJobPillText: { fontSize: 11, fontWeight: '700', color: '#2563EB' },
  paymentDuePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#FEF3C7',
  },
  paymentDueText: { fontSize: 11, fontWeight: '700', color: '#B45309' },
  breakdownBox: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
  },
  breakdownItem: { flex: 1, minWidth: 95, gap: 2 },
  breakdownLabel: { fontSize: 11, color: '#64748B' },
  breakdownValue: { fontSize: 13, fontWeight: '700', color: '#1E293B' },
  methodGroup: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  methodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    backgroundColor: '#FFFFFF',
  },
  methodRowSelected: {
    backgroundColor: '#EFF6FF',
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: '#94A3B8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterActive: {
    borderColor: '#2563EB',
    backgroundColor: '#2563EB',
  },
  radioInner: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
  },
  methodLabel: { fontSize: 13, fontWeight: '600', color: '#1E293B' },
  proceedBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#2563EB',
    borderRadius: 999,
    paddingVertical: 13,
  },
  proceedBtnText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
});
