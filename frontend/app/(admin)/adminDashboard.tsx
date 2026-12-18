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
import {
  assignJobMechanicBayMobile,
  fetchSyncedWorkspace,
  getMobileSession,
  markAllNotificationsReadMobile,
  toggleGarageActiveMobile,
  updateServiceBayStatusMobile,
} from '../../services/supabase';

type AdminTabKey =
  | 'dashboard'
  | 'customers'
  | 'mechanics'
  | 'service_centers'
  | 'job_cards'
  | 'bookings'
  | 'service_bays'
  | 'reports'
  | 'ratings'
  | 'notifications'
  | 'settings';

const VALID_TABS: AdminTabKey[] = [
  'dashboard',
  'customers',
  'mechanics',
  'service_centers',
  'job_cards',
  'bookings',
  'service_bays',
  'reports',
  'ratings',
  'notifications',
  'settings',
];

export default function AdminDashboardScreen() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const [workspace, setWorkspace] = useState<any>(null);
  const [immediateSession, setImmediateSession] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);

  const activeTab: AdminTabKey = VALID_TABS.includes(params.tab as AdminTabKey)
    ? (params.tab as AdminTabKey)
    : 'dashboard';

  const loadData = useCallback(async () => {
    const sess = await getMobileSession();
    if (!sess) {
      router.replace({ pathname: '/login', params: { role: 'admin' } } as any);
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
        if (active) router.replace({ pathname: '/login', params: { role: 'admin' } } as any);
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

  const handleAssignTech = async (job: any, tech: any) => {
    const res = await assignJobMechanicBayMobile(
      job.id,
      tech.id,
      job.bay_number && job.bay_number !== 'Intake Queue'
        ? job.bay_number
        : 'Bay 1 (Quick Lube & Tire)'
    );
    if (!res.ok) {
      Alert.alert('Error', res.error || 'Could not assign mechanic.');
    } else {
      Alert.alert('Assigned', `${job.job_number} assigned to ${tech.name}.`);
      void loadData();
    }
  };

  const session = workspace?.session || immediateSession;
  const user = session?.profile;
  const profiles = workspace?.profiles || [];
  const customers = [...profiles]
    .filter((p: any) => p.role === 'customer')
    .sort((a: any, b: any) =>
      String(b.created_at || '').localeCompare(String(a.created_at || ''))
    );
  const mechanics = [...profiles]
    .filter((p: any) => p.role === 'mechanic')
    .sort((a: any, b: any) =>
      String(b.created_at || '').localeCompare(String(a.created_at || ''))
    );
  const garages = workspace?.garages || [];
  const technicians = workspace?.technicians || [];
  const vehicles = workspace?.vehicles || [];
  const jobs = [...(workspace?.jobs || [])].sort((a: any, b: any) =>
    String(b.created_at || '').localeCompare(String(a.created_at || ''))
  );
  const bays = workspace?.service_bays || [];
  const ratings = workspace?.ratings || [];
  const notifications = workspace?.notifications || [];
  const unreadCount = notifications.filter((n: any) => !n.is_read).length;

  const completedJobs = jobs.filter(
    (j: any) => j.status === 'completed' || j.status === 'ready'
  );

  const menuItems: PortalMenuItem[] = [
    { key: 'dashboard', label: 'Dashboard', icon: 'grid-outline' },
    { key: 'customers', label: 'Customers', icon: 'people-outline' },
    { key: 'mechanics', label: 'Mechanics', icon: 'construct-outline' },
    { key: 'service_centers', label: 'Service Centers', icon: 'business-outline' },
    { key: 'job_cards', label: 'Job Cards', icon: 'document-text-outline' },
    { key: 'bookings', label: 'Bookings', icon: 'calendar-outline' },
    { key: 'service_bays', label: 'Service Bays', icon: 'pulse-outline' },
    { key: 'reports', label: 'Reports', icon: 'bar-chart-outline' },
    { key: 'ratings', label: 'Technician Ratings', icon: 'star-outline' },
    {
      key: 'notifications',
      label: 'Notifications',
      icon: 'notifications-outline',
      badge: unreadCount,
    },
    { key: 'settings', label: 'Settings', icon: 'settings-outline' },
  ];

  const handleSelectTab = (key: AdminTabKey) => {
    router.setParams({ tab: key === 'dashboard' ? '' : key });
  };

  return (
    <PortalSidebarShell
      activeKey={activeTab}
      userName={user?.full_name || 'Administrator'}
      userEmail={user?.email || ''}
      portalLabel="ADMIN PORTAL"
      drawerTitle="Admin Navigation"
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
            <Text style={styles.topHeaderTitle}>Admin Dashboard</Text>
            <Text style={styles.topHeaderSub}>
              {user?.full_name || 'Service Center Manager'} • Service Center Operations
            </Text>
          </View>
          <View style={styles.rolePill}>
            <View style={styles.roleDot} />
            <Text style={styles.rolePillText}>Admin</Text>
          </View>
        </View>

        {activeTab === 'dashboard' && (
          <>
            <View style={styles.welcomeRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.welcomeHeading}>
                  Welcome, {user?.full_name || 'Administrator'}
                </Text>
                <Text style={styles.welcomeSub}>
                  Service center overview, bookings &amp; bay utilization.
                </Text>
              </View>
              <View style={styles.ctaGroup}>
                <TouchableOpacity
                  style={styles.primaryPill}
                  onPress={() => handleSelectTab('bookings')}
                >
                  <Text style={styles.primaryPillText}>
                    View Bookings ({jobs.length})
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.softPill}
                  onPress={() => handleSelectTab('service_bays')}
                >
                  <Text style={styles.softPillText}>Service Bays</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* 4 Pastel KPI Tiles */}
            <View style={styles.kpiGrid}>
              <TouchableOpacity
                style={[styles.kpiTile, styles.kpiBlue]}
                onPress={() => handleSelectTab('customers')}
              >
                <View style={[styles.kpiIconBox, { backgroundColor: '#DBEAFE' }]}>
                  <Ionicons name="people-outline" size={16} color="#2563EB" />
                </View>
                <Text style={styles.kpiCount}>{customers.length}</Text>
                <Text style={[styles.kpiLabel, { color: '#2563EB' }]}>Customers</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.kpiTile, styles.kpiGreen]}
                onPress={() => handleSelectTab('mechanics')}
              >
                <View style={[styles.kpiIconBox, { backgroundColor: '#DCFCE7' }]}>
                  <Ionicons name="construct-outline" size={16} color="#16A34A" />
                </View>
                <Text style={styles.kpiCount}>{mechanics.length}</Text>
                <Text style={[styles.kpiLabel, { color: '#16A34A' }]}>Mechanics</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.kpiTile, styles.kpiCyan]}
                onPress={() => handleSelectTab('bookings')}
              >
                <View style={[styles.kpiIconBox, { backgroundColor: '#BAE6FD' }]}>
                  <Ionicons name="calendar-outline" size={16} color="#0284C7" />
                </View>
                <Text style={styles.kpiCount}>{jobs.length}</Text>
                <Text style={[styles.kpiLabel, { color: '#0284C7' }]}>Bookings</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.kpiTile, styles.kpiAmber]}
                onPress={() => handleSelectTab('reports')}
              >
                <View style={[styles.kpiIconBox, { backgroundColor: '#FEF3C7' }]}>
                  <Ionicons name="checkmark-circle-outline" size={16} color="#B45309" />
                </View>
                <Text style={styles.kpiCount}>{completedJobs.length}</Text>
                <Text style={[styles.kpiLabel, { color: '#B45309' }]}>Completed</Text>
              </TouchableOpacity>
            </View>

            {/* Recent Job Cards & Quick Mechanic Assignment */}
            <View style={styles.sectionCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.sectionTitle}>Recent Job Cards</Text>
                <TouchableOpacity onPress={() => handleSelectTab('job_cards')}>
                  <Text style={styles.viewAllLink}>Inspect All →</Text>
                </TouchableOpacity>
              </View>
              {jobs.slice(0, 6).map((j: any) => (
                <View key={j.id} style={styles.itemCard}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.jobNum}>{j.job_number}</Text>
                    <Text style={styles.statusText}>
                      {String(j.status || '').replace(/_/g, ' ').toUpperCase()}
                    </Text>
                  </View>
                  <Text style={styles.itemSub}>
                    {j.bay_number || 'Intake Queue'} • {j.service_type || 'General Service'}
                  </Text>
                  <View style={styles.actionRow}>
                    <TouchableOpacity
                      style={styles.softPill}
                      onPress={() =>
                        router.push({ pathname: '/live-sync', params: { jobId: j.id } } as any)
                      }
                    >
                      <Text style={styles.softPillText}>Open Job Card</Text>
                    </TouchableOpacity>
                    {!j.technician_id && technicians.length > 0 && (
                      <TouchableOpacity
                        style={styles.primaryPill}
                        onPress={() => void handleAssignTech(j, technicians[0])}
                      >
                        <Text style={styles.primaryPillText}>
                          Assign {technicians[0].name}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ))}
            </View>
          </>
        )}

        {activeTab === 'customers' && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Registered Customers ({customers.length})</Text>
            {customers.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No registered customers yet.</Text>
              </View>
            ) : (
              customers.map((c: any) => {
                const custVehicles = vehicles.filter((v: any) => v.customer_id === c.id);
                const custBookings = jobs.filter((j: any) => j.customer_id === c.id);
                const addr = [c.address, c.city, c.state, c.postal_code]
                  .filter(Boolean)
                  .join(', ');
                return (
                  <View key={c.id} style={styles.itemCard}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.itemTitle}>{c.full_name || 'Customer'}</Text>
                      <View style={styles.rolePill}>
                        <Text style={styles.rolePillText}>
                          {custVehicles.length} Vehicle{custVehicles.length === 1 ? '' : 's'} •{' '}
                          {custBookings.length} Booking{custBookings.length === 1 ? '' : 's'}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.itemSub}>
                      {c.email}
                      {c.phone ? ` • ${c.phone}` : ''}
                    </Text>
                    {addr ? <Text style={styles.itemSub}>{addr}</Text> : null}
                  </View>
                );
              })
            )}
          </View>
        )}

        {activeTab === 'mechanics' && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Mechanics &amp; Technicians ({mechanics.length})</Text>
            {mechanics.map((m: any) => (
              <View key={m.id} style={styles.itemCard}>
                <View style={styles.rowBetween}>
                  <Text style={styles.itemTitle}>{m.full_name}</Text>
                  <Text style={styles.jobNum}>
                    {String(m.approval_status || 'approved').toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.itemSub}>
                  {m.email} • {m.specialization || 'Technician'}
                </Text>
              </View>
            ))}
          </View>
        )}

        {activeTab === 'service_centers' && (
          <View style={styles.sectionCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>Service Centers ({garages.length})</Text>
              <TouchableOpacity
                style={styles.primaryPill}
                onPress={() => router.push('/registerCenter' as any)}
              >
                <Text style={styles.primaryPillText}>+ Register Center</Text>
              </TouchableOpacity>
            </View>
            {garages.map((g: any) => (
              <View key={g.id} style={styles.itemCard}>
                <View style={styles.rowBetween}>
                  <Text style={styles.itemTitle}>{g.name}</Text>
                  <TouchableOpacity
                    style={styles.softPill}
                    onPress={() =>
                      void toggleGarageActiveMobile(g.id, g.is_active === false).then(() => loadData())
                    }
                  >
                    <Text style={styles.softPillText}>
                      {g.is_active === false ? 'Activate' : 'Active'}
                    </Text>
                  </TouchableOpacity>
                </View>
                <Text style={styles.itemSub}>{g.address}</Text>
              </View>
            ))}
          </View>
        )}

        {activeTab === 'job_cards' && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Job Cards &amp; Technician Dispatch ({jobs.length})</Text>
            {jobs.map((j: any) => (
              <View key={j.id} style={styles.itemCard}>
                <View style={styles.rowBetween}>
                  <Text style={styles.jobNum}>{j.job_number}</Text>
                  <Text style={styles.statusText}>
                    {String(j.status || '').replace(/_/g, ' ').toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.itemSub}>
                  {j.bay_number || 'Intake Queue'} • {j.service_type || 'General Service'}
                </Text>
                <View style={styles.actionRow}>
                  <TouchableOpacity
                    style={styles.softPill}
                    onPress={() =>
                      router.push({ pathname: '/live-sync', params: { jobId: j.id } } as any)
                    }
                  >
                    <Text style={styles.softPillText}>Inspect Job</Text>
                  </TouchableOpacity>
                  {technicians.map((tech: any) => (
                    <TouchableOpacity
                      key={tech.id}
                      style={[
                        styles.softPill,
                        j.technician_id === tech.id && { backgroundColor: '#2563EB' },
                      ]}
                      onPress={() => void handleAssignTech(j, tech)}
                    >
                      <Text
                        style={[
                          styles.softPillText,
                          j.technician_id === tech.id && { color: '#FFFFFF' },
                        ]}
                      >
                        {tech.name.split(' ')[0]}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ))}
          </View>
        )}

        {activeTab === 'bookings' && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Customer Service Bookings ({jobs.length})</Text>
            {jobs.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No service bookings recorded yet.</Text>
              </View>
            ) : (
              jobs.map((j: any) => {
                const customer = profiles.find((p: any) => p.id === j.customer_id);
                const vehicle = vehicles.find((v: any) => v.id === j.vehicle_id);
                const garage = garages.find((g: any) => g.id === j.garage_id);
                const tech = technicians.find((t: any) => t.id === j.technician_id);
                const bookDate = j.booking_date
                  ? new Date(j.booking_date).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })
                  : 'Scheduled';
                return (
                  <View key={j.id} style={styles.itemCard}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.jobNum}>
                        Booking Ref: {j.booking_reference || j.job_number}
                      </Text>
                      <View style={styles.rolePill}>
                        <Text style={styles.rolePillText}>
                          {String(j.status || 'checked_in').replace(/_/g, ' ').toUpperCase()}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.itemTitle}>
                      {j.service_type || 'General Service'} •{' '}
                      {vehicle
                        ? `${vehicle.year} ${vehicle.make} ${vehicle.model} (${vehicle.license_plate})`
                        : 'Registered Vehicle'}
                    </Text>
                    <Text style={styles.itemSub}>
                      Customer: {customer?.full_name || 'Customer'}
                      {customer?.phone ? ` • ${customer.phone}` : ''}
                    </Text>
                    <Text style={styles.itemSub}>
                      Service Center: {garage?.name || 'ServiceSync Workshop'}
                    </Text>
                    <Text style={styles.itemSub}>
                      Schedule: {bookDate}
                      {j.preferred_time ? ` • ${j.preferred_time}` : ''}
                      {j.intake_mileage ? ` • Odometer: ${j.intake_mileage} km` : ''}
                    </Text>
                    {j.customer_concern ? (
                      <Text style={styles.itemSub}>Issue Reported: {j.customer_concern}</Text>
                    ) : null}
                    <Text style={styles.itemSub}>
                      Technician: {tech?.name || 'Pending Assignment'} •{' '}
                      {j.bay_number || 'Intake Queue'}
                    </Text>
                  </View>
                );
              })
            )}
          </View>
        )}

        {activeTab === 'service_bays' && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Service Bays ({bays.length})</Text>
            <View style={styles.bayGrid}>
              {bays.map((b: any) => {
                const nextStatus =
                  b.status === 'available'
                    ? 'occupied'
                    : b.status === 'occupied'
                    ? 'maintenance'
                    : 'available';
                return (
                  <View key={b.id} style={styles.bayCard}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.bayName}>{b.bay_name}</Text>
                      <TouchableOpacity
                        style={styles.softPill}
                        onPress={() =>
                          void updateServiceBayStatusMobile(b.id, nextStatus).then(() => loadData())
                        }
                      >
                        <Text style={styles.softPillText}>
                          {String(b.status || 'available').toUpperCase()}
                        </Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={styles.itemSub}>{b.bay_type}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {activeTab === 'reports' && (() => {
          const stageDefs = [
            { key: 'checked_in', label: 'Checked In', color: '#3B82F6' },
            { key: 'inspection', label: 'Inspection', color: '#6366F1' },
            { key: 'awaiting_approval', label: 'Approval', color: '#F59E0B' },
            { key: 'in_progress', label: 'In Progress', color: '#0284C7' },
            { key: 'completed', label: 'Completed', color: '#16A34A' },
          ];
          const stageCounts = stageDefs.map((s) => ({
            ...s,
            count:
              s.key === 'completed'
                ? jobs.filter((j: any) => j.status === 'completed' || j.status === 'ready').length
                : jobs.filter((j: any) => j.status === s.key).length,
          }));
          const maxStageCount = Math.max(1, ...stageCounts.map((s) => s.count));

          const typeMap: Record<string, number> = {};
          jobs.forEach((j: any) => {
            const t = j.service_type || 'General Service';
            typeMap[t] = (typeMap[t] || 0) + 1;
          });
          const typeEntries = Object.entries(typeMap).sort((a, b) => b[1] - a[1]);
          const maxTypeCount = Math.max(1, ...typeEntries.map(([, c]) => c));

          const completionPct =
            jobs.length > 0 ? Math.round((completedJobs.length / jobs.length) * 100) : 0;

          const availBays = bays.filter((b: any) => b.status === 'available').length;
          const occBays = bays.filter((b: any) => b.status === 'occupied').length;
          const maintBays = bays.filter((b: any) => b.status === 'maintenance').length;
          const totalBays = Math.max(1, bays.length);

          return (
            <View style={{ gap: 16 }}>
              {/* Live Summary KPI Row */}
              <View style={styles.kpiGrid}>
                <View style={[styles.kpiTile, styles.kpiBlue]}>
                  <Text style={styles.kpiCount}>{customers.length}</Text>
                  <Text style={[styles.kpiLabel, { color: '#2563EB' }]}>Customers</Text>
                </View>
                <View style={[styles.kpiTile, styles.kpiGreen]}>
                  <Text style={styles.kpiCount}>{mechanics.length}</Text>
                  <Text style={[styles.kpiLabel, { color: '#16A34A' }]}>Mechanics</Text>
                </View>
                <View style={[styles.kpiTile, styles.kpiCyan]}>
                  <Text style={styles.kpiCount}>{jobs.length}</Text>
                  <Text style={[styles.kpiLabel, { color: '#0284C7' }]}>Total Bookings</Text>
                </View>
                <View style={[styles.kpiTile, styles.kpiAmber]}>
                  <Text style={styles.kpiCount}>{completionPct}%</Text>
                  <Text style={[styles.kpiLabel, { color: '#B45309' }]}>Completion Rate</Text>
                </View>
              </View>

              {/* Vertical Bar Graph: Bookings by Service Stage */}
              <View style={styles.sectionCard}>
                <View style={styles.rowBetween}>
                  <Text style={styles.sectionTitle}>Bookings by Service Stage</Text>
                  <Text style={styles.viewAllLink}>{jobs.length} Total Jobs</Text>
                </View>
                <View style={styles.barChartBox}>
                  {stageCounts.map((s) => {
                    const barHeight = Math.max(8, Math.round((s.count / maxStageCount) * 110));
                    return (
                      <View key={s.key} style={styles.barColumn}>
                        <Text style={styles.barValue}>{s.count}</Text>
                        <View style={styles.barTrack}>
                          <View
                            style={[
                              styles.barFill,
                              { height: barHeight, backgroundColor: s.color },
                            ]}
                          />
                        </View>
                        <Text style={styles.barLabel} numberOfLines={1}>
                          {s.label}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>

              {/* Horizontal Bar Graph: Service Types */}
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>Bookings by Service Type</Text>
                {typeEntries.length === 0 ? (
                  <View style={styles.emptyBox}>
                    <Text style={styles.emptyText}>No bookings recorded yet.</Text>
                  </View>
                ) : (
                  <View style={{ gap: 12 }}>
                    {typeEntries.map(([label, count]) => {
                      const pct = Math.round((count / maxTypeCount) * 100);
                      return (
                        <View key={label} style={{ gap: 5 }}>
                          <View style={styles.rowBetween}>
                            <Text style={styles.itemTitle}>{label}</Text>
                            <Text style={styles.jobNum}>{count}</Text>
                          </View>
                          <View style={styles.horizTrack}>
                            <View style={[styles.horizFill, { width: `${pct}%` }]} />
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}
              </View>

              {/* Horizontal Graph: Technician Workload & Ratings */}
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>Technician Workload &amp; Ratings</Text>
                {technicians.length === 0 ? (
                  <View style={styles.emptyBox}>
                    <Text style={styles.emptyText}>No active technicians registered.</Text>
                  </View>
                ) : (
                  <View style={{ gap: 12 }}>
                    {technicians.map((t: any) => {
                      const techJobs = jobs.filter((j: any) => j.technician_id === t.id).length;
                      const ratingVal = Number(t.rating_avg ?? 5);
                      const ratingPct = Math.min(100, Math.round((ratingVal / 5) * 100));
                      return (
                        <View key={t.id} style={styles.itemCard}>
                          <View style={styles.rowBetween}>
                            <Text style={styles.itemTitle}>{t.name}</Text>
                            <Text style={styles.jobNum}>
                              {techJobs} Job{techJobs === 1 ? '' : 's'} • ★ {ratingVal.toFixed(1)}
                            </Text>
                          </View>
                          <View style={styles.horizTrack}>
                            <View
                              style={[
                                styles.horizFill,
                                { width: `${ratingPct}%`, backgroundColor: '#16A34A' },
                              ]}
                            />
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}
              </View>

              {/* Stacked Utilization Bar: Service Bays */}
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>Service Bay Utilization ({bays.length})</Text>
                <View style={styles.stackedBar}>
                  {availBays > 0 && (
                    <View
                      style={{
                        width: `${Math.round((availBays / totalBays) * 100)}%`,
                        height: '100%',
                        backgroundColor: '#16A34A',
                      }}
                    />
                  )}
                  {occBays > 0 && (
                    <View
                      style={{
                        width: `${Math.round((occBays / totalBays) * 100)}%`,
                        height: '100%',
                        backgroundColor: '#2563EB',
                      }}
                    />
                  )}
                  {maintBays > 0 && (
                    <View
                      style={{
                        width: `${Math.round((maintBays / totalBays) * 100)}%`,
                        height: '100%',
                        backgroundColor: '#F59E0B',
                      }}
                    />
                  )}
                </View>
                <View style={styles.legendRow}>
                  <Text style={[styles.itemSub, { color: '#16A34A', fontWeight: '700' }]}>
                    Available: {availBays}
                  </Text>
                  <Text style={[styles.itemSub, { color: '#2563EB', fontWeight: '700' }]}>
                    Occupied: {occBays}
                  </Text>
                  <Text style={[styles.itemSub, { color: '#B45309', fontWeight: '700' }]}>
                    Maintenance: {maintBays}
                  </Text>
                </View>
              </View>
            </View>
          );
        })()}

        {activeTab === 'ratings' && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Technician Ratings ({ratings.length})</Text>
            {technicians.map((t: any) => (
              <View key={t.id} style={styles.itemCard}>
                <View style={styles.rowBetween}>
                  <Text style={styles.itemTitle}>{t.name}</Text>
                  <Text style={styles.jobNum}>
                    ★ {Number(t.rating_avg || 5).toFixed(1)} ({t.rating_count || 0})
                  </Text>
                </View>
                <Text style={styles.itemSub}>{t.specialization}</Text>
              </View>
            ))}
          </View>
        )}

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
                <Text style={styles.emptyText}>No system notifications yet.</Text>
              </View>
            ) : (
              notifications.map((n: any) => (
                <View key={n.id} style={styles.itemCard}>
                  <Text style={styles.itemTitle}>{n.title}</Text>
                  <Text style={styles.itemSub}>{n.message}</Text>
                </View>
              ))
            )}
          </View>
        )}

        {activeTab === 'settings' && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Admin Account &amp; SQLite Status</Text>
            <View style={styles.itemCard}>
              <Text style={styles.itemTitle}>{user?.full_name || 'Administrator'}</Text>
              <Text style={styles.itemSub}>{user?.email}</Text>
              <Text style={styles.itemSub}>Database: Shared Local SQLite (web/data/servicesync.db)</Text>
              <View style={[styles.actionRow, { marginTop: 8 }]}>
                <TouchableOpacity
                  style={styles.primaryPill}
                  onPress={() => router.push('/change-password' as any)}
                >
                  <Text style={styles.primaryPillText}>Change Password</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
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
  },
  welcomeHeading: { fontSize: 22, fontWeight: '800', color: '#1E293B' },
  welcomeSub: { fontSize: 12, color: '#64748B', marginTop: 3 },
  ctaGroup: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  primaryPill: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  primaryPillText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  softPill: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  softPillText: { color: '#2563EB', fontSize: 11, fontWeight: '600' },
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
  kpiGreen: { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' },
  kpiCyan: { backgroundColor: '#E0F2FE', borderColor: '#BAE6FD' },
  kpiAmber: { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' },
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
    gap: 12,
  },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#1E293B' },
  viewAllLink: { fontSize: 12, fontWeight: '600', color: '#2563EB' },
  emptyBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#E2E8F0',
    paddingVertical: 24,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  emptyText: { fontSize: 12, color: '#64748B', textAlign: 'center' },
  itemCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    gap: 6,
  },
  itemTitle: { fontSize: 14, fontWeight: '700', color: '#1E293B' },
  itemSub: { fontSize: 12, color: '#64748B' },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 6 },
  approveBtn: {
    flex: 1,
    backgroundColor: '#16A34A',
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
  },
  rejectBtn: {
    flex: 1,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
  },
  btnWhite: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  rejectText: { color: '#DC2626', fontSize: 12, fontWeight: '600' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  jobNum: { fontSize: 12, fontWeight: '700', color: '#2563EB' },
  statusText: { fontSize: 11, fontWeight: '600', color: '#64748B' },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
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
  bayName: { flex: 1, fontSize: 13, fontWeight: '700', color: '#1E293B' },
  barChartBox: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 12,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  barColumn: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  barTrack: {
    height: 118,
    justifyContent: 'flex-end',
    alignItems: 'center',
    width: '100%',
  },
  barFill: {
    width: 28,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  barValue: { fontSize: 12, fontWeight: '700', color: '#1E293B' },
  barLabel: { fontSize: 11, fontWeight: '600', color: '#64748B', textAlign: 'center' },
  horizTrack: {
    height: 10,
    borderRadius: 999,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
    width: '100%',
  },
  horizFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#2563EB',
  },
  stackedBar: {
    height: 14,
    borderRadius: 999,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
    flexDirection: 'row',
    width: '100%',
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
});
