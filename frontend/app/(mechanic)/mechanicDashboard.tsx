import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  PortalSidebarShell,
  type PortalMenuItem,
} from '../../components/PortalSidebarShell';
import { MechanicProfileView } from '../../components/MechanicProfileView';
import {
  fetchSyncedWorkspace,
  getMobileSession,
  markAllNotificationsReadMobile,
  markNotificationReadMobile,
  updateJobStatusMobile,
} from '../../services/supabase';

type MechanicTabKey =
  | 'dashboard'
  | 'assigned'
  | 'inspection'
  | 'estimates'
  | 'approvals'
  | 'service_bay'
  | 'messages'
  | 'completed'
  | 'notifications'
  | 'profile';

const VALID_TABS: MechanicTabKey[] = [
  'dashboard',
  'assigned',
  'inspection',
  'estimates',
  'approvals',
  'service_bay',
  'messages',
  'completed',
  'notifications',
  'profile',
];

export default function MechanicDashboardScreen() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const [workspace, setWorkspace] = useState<any>(null);
  const [immediateSession, setImmediateSession] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);

  const activeTab: MechanicTabKey = VALID_TABS.includes(params.tab as MechanicTabKey)
    ? (params.tab as MechanicTabKey)
    : 'dashboard';

  const loadData = useCallback(async () => {
    const sess = await getMobileSession();
    if (!sess) {
      router.replace({ pathname: '/login', params: { role: 'mechanic' } } as any);
      return;
    }
    setImmediateSession(sess);
    try {
      const data = await fetchSyncedWorkspace();
      setWorkspace(data);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const syncOnce = async () => {
      const sess = await getMobileSession();
      if (!sess) {
        if (active) router.replace({ pathname: '/login', params: { role: 'mechanic' } } as any);
        return;
      }
      if (active) setImmediateSession(sess);
      try {
        const data = await fetchSyncedWorkspace();
        if (active) setWorkspace(data);
      } catch {
        // Keep prior workspace
      }
    };
    void syncOnce();
    const timer = setInterval(() => void syncOnce(), 4000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData])
  );

  const session = workspace?.session || immediateSession;
  const user = session?.profile;
  const technicians = workspace?.technicians || [];
  const myTech = technicians.find(
    (t: any) =>
      t.profile_id === user?.id ||
      String(t.name || '').toLowerCase() === String(user?.full_name || '').toLowerCase()
  );

  const jobs = workspace?.jobs || [];
  const assignedJobs = myTech
    ? jobs.filter((j: any) => j.technician_id === myTech.id)
    : [];
  const vehicles = workspace?.vehicles || [];
  const estimates = workspace?.estimate_items || [];
  const bays = workspace?.service_bays || [];
  const myBays = myTech
    ? bays.filter((b: any) => b.garage_id === myTech.garage_id)
    : bays;
  const displayBays = myBays.length > 0 ? myBays : bays;
  const notifications = workspace?.notifications || [];
  const unreadCount = notifications.filter((n: any) => !n.is_read).length;

  const activeJobs = assignedJobs.filter(
    (j: any) => j.status !== 'completed' && j.status !== 'cancelled'
  );
  const completedJobs = assignedJobs.filter(
    (j: any) => j.status === 'completed' || j.status === 'ready'
  );
  const pendingApprovalJobs = activeJobs.filter((j: any) =>
    estimates.some((ei: any) => ei.job_id === j.id && ei.status === 'pending')
  );
  const primaryJob = activeJobs[0] || assignedJobs[0];

  const menuItems: PortalMenuItem[] = [
    { key: 'dashboard', label: 'Dashboard', icon: 'grid-outline' },
    { key: 'assigned', label: 'Assigned Jobs', icon: 'construct-outline' },
    { key: 'inspection', label: 'Vehicle Inspection', icon: 'clipboard-outline' },
    { key: 'estimates', label: 'Repair Estimates', icon: 'checkbox-outline' },
    { key: 'approvals', label: 'Customer Approvals', icon: 'people-outline' },
    { key: 'service_bay', label: 'Service Bay', icon: 'business-outline' },
    { key: 'messages', label: 'Messages', icon: 'chatbubble-outline' },
    { key: 'completed', label: 'Completed Jobs', icon: 'time-outline' },
    {
      key: 'notifications',
      label: 'Notifications',
      icon: 'notifications-outline',
      badge: unreadCount,
    },
    { key: 'profile', label: 'Profile', icon: 'person-circle-outline' },
  ];

  const handleSelectTab = (key: MechanicTabKey) => {
    router.setParams({ tab: key === 'dashboard' ? '' : key });
  };

  const handleAdvanceStatus = async (jobId: string, nextStatus: string) => {
    const res = await updateJobStatusMobile(jobId, nextStatus);
    if (!res.ok) {
      Alert.alert('Approval Guard', res.error || 'Could not update job stage.');
    } else {
      void loadData();
    }
  };

  const renderJobCard = (job: any) => {
    const v = vehicles.find((item: any) => item.id === job.vehicle_id);
    const jobEst = estimates.filter((ei: any) => ei.job_id === job.id);
    const pendingItemsCount = jobEst.filter((ei: any) => ei.status === 'pending').length;

    return (
      <View key={job.id} style={styles.jobCard}>
        <View style={styles.rowBetween}>
          <View style={styles.rowWrap}>
            <Text style={styles.jobNum}>{job.job_number}</Text>
            <View style={styles.stageBadge}>
              <Text style={styles.stageBadgeText}>
                {String(job.status || 'checked_in').replace(/_/g, ' ')}
              </Text>
            </View>
            {pendingItemsCount > 0 && (
              <View style={styles.pendingBadge}>
                <Text style={styles.pendingBadgeText}>{pendingItemsCount} Pending</Text>
              </View>
            )}
          </View>
          <TouchableOpacity
            style={styles.updatePill}
            onPress={() =>
              router.push({ pathname: '/live-sync', params: { jobId: job.id } } as any)
            }
          >
            <Text style={styles.updatePillText}>Update Status</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.vehicleName}>
          {v ? `${v.year} ${v.make} ${v.model} (${v.license_plate})` : 'Assigned Vehicle'}
        </Text>
        <Text style={styles.metaText}>{job.bay_number || 'Bay Queue'}</Text>

        <View style={styles.concernBox}>
          <Text style={styles.concernText}>
            {job.customer_concern || 'Standard multi-point inspection requested.'}
          </Text>
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.actionBtnBlue]}
            onPress={() =>
              router.push({ pathname: '/live-sync', params: { jobId: job.id, tab: 'inspect' } } as any)
            }
          >
            <Ionicons name="camera-outline" size={13} color="#2563EB" />
            <Text style={styles.actionBtnBlueText}>Inspect</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, styles.actionBtnAmber]}
            onPress={() =>
              router.push({ pathname: '/live-sync', params: { jobId: job.id, tab: 'estimate' } } as any)
            }
          >
            <Ionicons name="cash-outline" size={13} color="#B45309" />
            <Text style={styles.actionBtnAmberText}>Estimate</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, styles.actionBtnBlue]}
            onPress={() =>
              router.push({ pathname: '/live-sync', params: { jobId: job.id, tab: 'messages' } } as any)
            }
          >
            <Ionicons name="chatbubble-outline" size={13} color="#2563EB" />
            <Text style={styles.actionBtnBlueText}>Chat</Text>
          </TouchableOpacity>
          {job.status === 'checked_in' && (
            <TouchableOpacity
              style={styles.stageActionBtn}
              onPress={() => void handleAdvanceStatus(job.id, 'inspection')}
            >
              <Text style={styles.stageActionText}>Start Inspection</Text>
            </TouchableOpacity>
          )}
          {job.status === 'awaiting_approval' && (
            <TouchableOpacity
              style={styles.stageActionBtn}
              onPress={() => void handleAdvanceStatus(job.id, 'in_progress')}
            >
              <Text style={styles.stageActionText}>Start Repair</Text>
            </TouchableOpacity>
          )}
          {job.status === 'in_progress' && (
            <TouchableOpacity
              style={styles.stageActionBtn}
              onPress={() => void handleAdvanceStatus(job.id, 'ready')}
            >
              <Text style={styles.stageActionText}>Mark Ready</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  const renderBayGrid = () => (
    <View style={styles.sectionCard}>
      <View style={styles.sectionTitleRow}>
        <Ionicons name="business-outline" size={17} color="#2563EB" />
        <Text style={styles.sectionTitle}>Service Bay Status</Text>
      </View>
      {displayBays.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>
            Bay assignments will appear when configured by your admin.
          </Text>
        </View>
      ) : (
        <View style={styles.bayGrid}>
          {displayBays.map((b: any) => {
            const st = String(b.status || 'available').toLowerCase();
            return (
              <View key={b.id} style={styles.bayCard}>
                <View style={styles.bayTopRow}>
                  <Text style={styles.bayName}>{b.bay_name}</Text>
                  <View
                    style={[
                      styles.bayBadge,
                      st === 'available'
                        ? styles.bayAvailBg
                        : st === 'occupied'
                        ? styles.bayOccBg
                        : styles.bayMaintBg,
                    ]}
                  >
                    <Text
                      style={[
                        styles.bayBadgeText,
                        st === 'available'
                          ? styles.bayAvailText
                          : st === 'occupied'
                          ? styles.bayOccText
                          : styles.bayMaintText,
                      ]}
                    >
                      {st.toUpperCase()}
                    </Text>
                  </View>
                </View>
                <Text style={styles.bayType}>{b.bay_type || 'General Service'}</Text>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );

  const specializationText =
    user?.specialization || myTech?.specialization || 'Certified Technician';
  const ratingText = Number(myTech?.rating_avg ?? 5).toFixed(1);
  const ratingCount = Number(myTech?.rating_count ?? 0);

  return (
    <PortalSidebarShell
      activeKey={activeTab}
      userName={user?.full_name || 'Technician'}
      userEmail={user?.email || ''}
      portalLabel="MECHANIC PORTAL"
      drawerTitle="Mechanic Navigation"
      menuItems={menuItems}
      unreadNotifications={unreadCount}
      onSelectKey={handleSelectTab}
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
        {/* Top White Portal Banner */}
        <View style={styles.topHeaderCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.topHeaderTitle}>Mechanic Dashboard</Text>
            <Text style={styles.topHeaderSub}>
              {user?.full_name || 'Technician'} • {specializationText}
            </Text>
          </View>
          <View style={styles.rolePill}>
            <View style={styles.roleDot} />
            <Text style={styles.rolePillText}>Mechanic</Text>
          </View>
        </View>

        {activeTab === 'dashboard' && (
          <>
            {/* Welcome Row + Open Job Workspace CTA */}
            <View style={styles.welcomeRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.welcomeHeading}>
                  Welcome, {user?.full_name || 'Technician'}
                </Text>
                <Text style={styles.welcomeSub}>
                  {specializationText} • Rating: {ratingText}/5 ({ratingCount} reviews)
                </Text>
              </View>
              <TouchableOpacity
                style={styles.workspaceBtn}
                onPress={() => {
                  if (primaryJob) {
                    router.push({ pathname: '/live-sync', params: { jobId: primaryJob.id } } as any);
                  } else {
                    handleSelectTab('assigned');
                  }
                }}
              >
                <Ionicons name="clipboard-outline" size={15} color="#FFFFFF" />
                <Text style={styles.workspaceBtnText}>Open Job Workspace</Text>
              </TouchableOpacity>
            </View>

            {/* 4 Pastel KPI Tiles */}
            <View style={styles.kpiGrid}>
              <View style={[styles.kpiTile, styles.kpiBlue]}>
                <View style={[styles.kpiIconBox, { backgroundColor: '#DBEAFE' }]}>
                  <Ionicons name="construct-outline" size={16} color="#2563EB" />
                </View>
                <Text style={styles.kpiCount}>{assignedJobs.length}</Text>
                <Text style={[styles.kpiLabel, { color: '#2563EB' }]}>Assigned</Text>
              </View>

              <View style={[styles.kpiTile, styles.kpiCyan]}>
                <View style={[styles.kpiIconBox, { backgroundColor: '#BAE6FD' }]}>
                  <Ionicons name="pulse-outline" size={16} color="#0284C7" />
                </View>
                <Text style={styles.kpiCount}>{activeJobs.length}</Text>
                <Text style={[styles.kpiLabel, { color: '#0284C7' }]}>Active</Text>
              </View>

              <View style={[styles.kpiTile, styles.kpiAmber]}>
                <View style={[styles.kpiIconBox, { backgroundColor: '#FEF3C7' }]}>
                  <Ionicons name="time-outline" size={16} color="#B45309" />
                </View>
                <Text style={styles.kpiCount}>{pendingApprovalJobs.length}</Text>
                <Text style={[styles.kpiLabel, { color: '#B45309' }]}>Pending</Text>
              </View>

              <View style={[styles.kpiTile, styles.kpiGreen]}>
                <View style={[styles.kpiIconBox, { backgroundColor: '#DCFCE7' }]}>
                  <Ionicons name="checkmark-circle-outline" size={16} color="#16A34A" />
                </View>
                <Text style={styles.kpiCount}>{completedJobs.length}</Text>
                <Text style={[styles.kpiLabel, { color: '#16A34A' }]}>Completed</Text>
              </View>
            </View>

            {/* Recent Jobs Card */}
            <View style={styles.sectionCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.sectionTitle}>Recent Jobs</Text>
                <TouchableOpacity onPress={() => handleSelectTab('assigned')}>
                  <Text style={styles.viewAllLink}>View All →</Text>
                </TouchableOpacity>
              </View>
              {assignedJobs.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyText}>
                    No vehicles are currently assigned to your technician account.
                  </Text>
                </View>
              ) : (
                <View style={{ gap: 12 }}>{assignedJobs.map(renderJobCard)}</View>
              )}
            </View>

            {renderBayGrid()}
          </>
        )}

        {(activeTab === 'assigned' ||
          activeTab === 'inspection' ||
          activeTab === 'estimates' ||
          activeTab === 'messages') && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>
              {menuItems.find((m) => m.key === activeTab)?.label || 'Assigned Jobs'}
            </Text>
            {assignedJobs.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>
                  No vehicles are currently assigned to your technician account.
                </Text>
              </View>
            ) : (
              <View style={{ gap: 12 }}>{assignedJobs.map(renderJobCard)}</View>
            )}
          </View>
        )}

        {activeTab === 'completed' && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Completed &amp; Ready Jobs</Text>
            {completedJobs.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No completed jobs yet.</Text>
              </View>
            ) : (
              <View style={{ gap: 12 }}>{completedJobs.map(renderJobCard)}</View>
            )}
          </View>
        )}

        {activeTab === 'approvals' && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Customer Estimate Approvals</Text>
            {estimates.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No estimate items submitted for assigned jobs.</Text>
              </View>
            ) : (
              <View style={{ gap: 10 }}>
                {estimates.map((ei: any) => (
                  <View key={ei.id} style={styles.jobCard}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.vehicleName}>{ei.name}</Text>
                      <Text style={styles.jobNum}>${Number(ei.total_cost || 0).toFixed(2)}</Text>
                    </View>
                    <Text style={styles.metaText}>
                      Status: {String(ei.status || 'pending').toUpperCase()}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {activeTab === 'service_bay' && renderBayGrid()}

        {activeTab === 'notifications' && (
          <View style={styles.sectionCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>Notifications</Text>
              {unreadCount > 0 && (
                <TouchableOpacity
                  onPress={() => void markAllNotificationsReadMobile().then(() => loadData())}
                >
                  <Text style={styles.viewAllLink}>Mark All Read</Text>
                </TouchableOpacity>
              )}
            </View>
            {notifications.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>You are all caught up.</Text>
              </View>
            ) : (
              <View style={{ gap: 10 }}>
                {notifications.map((n: any) => (
                  <TouchableOpacity
                    key={n.id}
                    style={[styles.jobCard, !n.is_read && { borderColor: '#93C5FD', backgroundColor: '#EFF6FF' }]}
                    onPress={() => void markNotificationReadMobile(n.id).then(() => loadData())}
                  >
                    <Text style={styles.vehicleName}>{n.title}</Text>
                    <Text style={styles.metaText}>{n.message}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        )}

        {activeTab === 'profile' && (
          <MechanicProfileView
            name={user?.full_name || 'Technician'}
            email={user?.email || ''}
            phone={user?.phone}
            address={user?.address}
            city={user?.city}
            state={user?.state}
            postalCode={user?.postal_code}
            specialization={specializationText}
            experience={user?.experience}
            serviceCenter={
              (workspace?.garages || []).find(
                (g: any) => g.id === (user?.garage_id || myTech?.garage_id)
              )?.name || user?.service_center_details
            }
            assignedCount={assignedJobs.length}
            avatarUrl={user?.avatar_url}
          />
        )}
      </ScrollView>
    </PortalSidebarShell>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 40, gap: 16 },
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
  welcomeHeading: { fontSize: 22, fontWeight: '800', color: '#1E293B' },
  welcomeSub: { fontSize: 12, color: '#64748B', marginTop: 3 },
  workspaceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#2563EB',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
  },
  workspaceBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  kpiTile: {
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
  kpiCount: { fontSize: 24, fontWeight: '800', color: '#1E293B', marginTop: 2 },
  kpiLabel: { fontSize: 12, fontWeight: '600' },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 18,
    gap: 14,
  },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#1E293B' },
  viewAllLink: { fontSize: 12, fontWeight: '600', color: '#2563EB' },
  emptyBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#E2E8F0',
    paddingVertical: 28,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  emptyText: { fontSize: 12, color: '#64748B', textAlign: 'center' },
  jobCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    gap: 8,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  jobNum: { fontSize: 12, fontWeight: '700', color: '#2563EB' },
  stageBadge: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  stageBadgeText: { fontSize: 10, fontWeight: '600', color: '#1E293B', textTransform: 'capitalize' },
  pendingBadge: {
    backgroundColor: '#FEF3C7',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  pendingBadgeText: { fontSize: 10, fontWeight: '600', color: '#B45309' },
  updatePill: {
    backgroundColor: '#EFF6FF',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  updatePillText: { fontSize: 11, fontWeight: '600', color: '#2563EB' },
  vehicleName: { fontSize: 14, fontWeight: '700', color: '#1E293B' },
  metaText: { fontSize: 12, color: '#64748B' },
  concernBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 10,
  },
  concernText: { fontSize: 12, color: '#1E293B' },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  actionBtnText: { fontSize: 11, fontWeight: '600', color: '#1E293B' },
  actionBtnBlue: { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' },
  actionBtnBlueText: { fontSize: 11, fontWeight: '600', color: '#2563EB' },
  actionBtnAmber: { backgroundColor: '#FEF3C7', borderColor: '#FDE68A' },
  actionBtnAmberText: { fontSize: 11, fontWeight: '600', color: '#B45309' },
  stageActionBtn: {
    backgroundColor: '#2563EB',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  stageActionText: { fontSize: 11, fontWeight: '600', color: '#FFFFFF' },
  bayGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  bayCard: {
    flex: 1,
    minWidth: 200,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    gap: 6,
  },
  bayTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  bayName: { flex: 1, fontSize: 13, fontWeight: '700', color: '#1E293B' },
  bayBadge: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  bayBadgeText: { fontSize: 10, fontWeight: '700' },
  bayAvailBg: { backgroundColor: '#DCFCE7' },
  bayAvailText: { color: '#16A34A' },
  bayOccBg: { backgroundColor: '#FEF3C7' },
  bayOccText: { color: '#B45309' },
  bayMaintBg: { backgroundColor: '#FEE2E2' },
  bayMaintText: { color: '#DC2626' },
  bayType: { fontSize: 12, color: '#64748B' },
});
