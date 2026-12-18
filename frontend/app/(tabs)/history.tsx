import React, { useState, useEffect, useCallback } from 'react';
import {
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { PortalSidebarShell } from '../../components/PortalSidebarShell';
import { fetchSyncedWorkspace, getMobileSession } from '../../services/supabase';

export default function HistoryScreen() {
  const { width } = useWindowDimensions();
  const isWide = width >= 860;
  const [workspace, setWorkspace] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState('');
  const [vehiclePickerOpen, setVehiclePickerOpen] = useState(false);

  const loadVault = useCallback(async () => {
    const sess = await getMobileSession();
    if (!sess) {
      router.replace('/login' as any);
      return;
    }
    try {
      const data = await fetchSyncedWorkspace();
      setWorkspace(data);
    } catch {
      // Keep cached state on transient error
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const syncOnce = async () => {
      const sess = await getMobileSession();
      if (!sess) {
        if (active) router.replace('/login' as any);
        return;
      }
      try {
        const data = await fetchSyncedWorkspace();
        if (active) setWorkspace(data);
      } catch {
        // Keep cached state on transient error
      }
    };
    void syncOnce();
    const timer = setInterval(() => {
      void syncOnce();
    }, 5000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const userId = workspace?.session?.user?.id;
  const jobs = (workspace?.jobs || []).filter((j: any) => j.customer_id === userId);
  const vehicles = (workspace?.vehicles || []).filter((v: any) => v.customer_id === userId);
  const garages = workspace?.garages || [];
  const estimateItems = workspace?.estimate_items || [];
  const ratings = workspace?.ratings || [];

  const vaultJobs = jobs.filter(
    (j: any) => j.status === 'completed' || j.status === 'ready'
  );

  const filteredVaultJobs = vaultJobs.filter((job: any) => {
    if (selectedVehicleId !== 'all' && job.vehicle_id !== selectedVehicleId) {
      return false;
    }
    const v = vehicles.find((item: any) => item.id === job.vehicle_id);
    const g = garages.find((item: any) => item.id === job.garage_id);
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      const haystack = [
        job.job_number,
        job.service_type,
        job.customer_concern,
        v?.make,
        v?.model,
        v?.license_plate,
        g?.name,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    if (dateFilter.trim()) {
      const d = String(job.updated_at || job.created_at || '');
      if (!d.startsWith(dateFilter.trim())) return false;
    }
    return true;
  });

  const selectedVehicleObj = vehicles.find((v: any) => v.id === selectedVehicleId);
  const unreadCount = (workspace?.notifications || []).filter((n: any) => !n.is_read).length;

  return (
    <PortalSidebarShell
      activeKey="history"
      userName={workspace?.session?.profile?.full_name || 'Vehicle Owner'}
      userEmail={workspace?.session?.profile?.email || ''}
      unreadNotifications={unreadCount}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadVault();
            }}
          />
        }
      >
        {/* Top Banner matching Web /customer/service-history */}
        <View style={styles.topBanner}>
          <View>
            <Text style={styles.bannerTitle}>Service History</Text>
            <Text style={styles.bannerSub}>Permanent garage-agnostic vehicle records</Text>
          </View>
          <View style={styles.customerBadgePill}>
            <View style={styles.customerGreenDot} />
            <Text style={styles.customerBadgeText}>Customer</Text>
          </View>
        </View>

        {/* Immutable Vault Summary Header Card */}
        <View style={styles.vaultCard}>
          <View style={{ flex: 1, gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="shield-checkmark-outline" size={14} color="#16A34A" />
              <Text style={styles.vaultGreenTag}>Customer-Owned Immutable Vault</Text>
            </View>
            <Text style={styles.vaultTitle}>Service History</Text>
            <Text style={styles.vaultSub}>
              Finalized repair records, inspection media, and digital invoices belong permanently to
              your account across every garage.
            </Text>
          </View>
          <View style={styles.verifiedCountBox}>
            <Text style={styles.verifiedCountNum}>{filteredVaultJobs.length}</Text>
            <Text style={styles.verifiedCountLabel}>Verified Records</Text>
          </View>
        </View>

        {/* Search + Vehicle Selector + Date Filter Bar */}
        <View style={[styles.filterBar, isWide && styles.filterBarRow]}>
          <View style={[styles.filterInputBox, isWide && { flex: 1.4 }]}>
            <Ionicons name="search-outline" size={16} color="#94A3B8" />
            <TextInput
              style={styles.filterInput}
              placeholder="Search repairs, garages, plates..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>

          <TouchableOpacity
            style={[styles.filterInputBox, isWide && { flex: 1 }]}
            onPress={() => setVehiclePickerOpen(true)}
          >
            <Text style={[styles.filterInput, { paddingVertical: 2 }]} numberOfLines={1}>
              {selectedVehicleObj
                ? `${selectedVehicleObj.year} ${selectedVehicleObj.make} (${selectedVehicleObj.license_plate})`
                : 'All Registered Vehicles'}
            </Text>
            <Ionicons name="chevron-down" size={16} color="#64748B" />
          </TouchableOpacity>

          <View style={[styles.filterInputBox, isWide && { flex: 0.9 }]}>
            <TextInput
              style={styles.filterInput}
              placeholder="YYYY-MM"
              placeholderTextColor="#94A3B8"
              value={dateFilter}
              onChangeText={setDateFilter}
            />
            <Ionicons name="calendar-outline" size={16} color="#64748B" />
          </View>
        </View>

        {/* Empty State or Records */}
        {filteredVaultJobs.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="refresh-circle-outline" size={34} color="#94A3B8" />
            <Text style={styles.emptyTitle}>No finalized history records found</Text>
            <Text style={styles.emptyText}>
              Completed or ready-for-pickup jobs will be archived here.
            </Text>
          </View>
        ) : (
          filteredVaultJobs.map((job: any) => {
            const v = vehicles.find((item: any) => item.id === job.vehicle_id);
            const g = garages.find((item: any) => item.id === job.garage_id);
            const approved = estimateItems.filter(
              (e: any) => e.job_id === job.id && e.status === 'approved'
            );
            const rating = ratings.find((r: any) => r.job_id === job.id);
            const total =
              Number(job.total_actual) > 0
                ? Number(job.total_actual)
                : approved.reduce((s: number, i: any) => s + Number(i.total_cost || 0), 0);

            return (
              <TouchableOpacity
                key={job.id}
                style={styles.card}
                onPress={() => router.push({ pathname: '/live-sync', params: { jobId: job.id } } as any)}
                activeOpacity={0.85}
              >
                <View style={styles.cardTop}>
                  <View style={styles.platePill}>
                    <Text style={styles.plateText}>{v?.license_plate || job.job_number}</Text>
                  </View>
                  <View style={styles.archivedPill}>
                    <Ionicons name="checkmark-circle" size={12} color="#16A34A" />
                    <Text style={styles.archivedText}>
                      {job.status === 'completed' ? 'Completed' : 'Ready'}
                    </Text>
                  </View>
                </View>

                <Text style={styles.vehicleTitle}>
                  {v ? `${v.year} ${v.make} ${v.model}` : 'Your Vehicle'}
                </Text>
                <Text style={styles.metaText}>
                  #{job.job_number} • {g?.name || 'Service Center'} •{' '}
                  {new Date(job.updated_at || job.created_at).toLocaleDateString()} •{' '}
                  {approved.length} approved item(s)
                </Text>

                <View style={styles.footerRow}>
                  <Text style={styles.totalText}>${total.toFixed(2)}</Text>
                  {rating ? (
                    <View style={styles.ratingRow}>
                      <Ionicons name="star" size={14} color="#F59E0B" />
                      <Text style={styles.ratingText}>{rating.score}.0 / 5.0</Text>
                    </View>
                  ) : (
                    <Text style={styles.rateLink}>Tap to view &amp; rate →</Text>
                  )}
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      {/* Registered Vehicle Filter Modal */}
      <Modal visible={vehiclePickerOpen} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Filter by Vehicle</Text>
            <TouchableOpacity
              style={[
                styles.modalOption,
                selectedVehicleId === 'all' && styles.modalOptionActive,
              ]}
              onPress={() => {
                setSelectedVehicleId('all');
                setVehiclePickerOpen(false);
              }}
            >
              <Text
                style={[
                  styles.modalOptionText,
                  selectedVehicleId === 'all' && { color: '#2563EB' },
                ]}
              >
                All Registered Vehicles
              </Text>
            </TouchableOpacity>
            {vehicles.map((v: any) => (
              <TouchableOpacity
                key={v.id}
                style={[
                  styles.modalOption,
                  selectedVehicleId === v.id && styles.modalOptionActive,
                ]}
                onPress={() => {
                  setSelectedVehicleId(v.id);
                  setVehiclePickerOpen(false);
                }}
              >
                <Text
                  style={[
                    styles.modalOptionText,
                    selectedVehicleId === v.id && { color: '#2563EB' },
                  ]}
                >
                  {v.year} {v.make} {v.model} ({v.license_plate})
                </Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={styles.modalCloseBtn}
              onPress={() => setVehiclePickerOpen(false)}
            >
              <Text style={styles.modalCloseText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </PortalSidebarShell>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 40, gap: 14 },
  topBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  bannerTitle: { color: '#1E293B', fontSize: 16, fontWeight: '700' },
  bannerSub: { color: '#64748B', fontSize: 12, marginTop: 2 },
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
  vaultCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 18,
  },
  vaultGreenTag: { fontSize: 11, fontWeight: '700', color: '#16A34A' },
  vaultTitle: { color: '#1E293B', fontSize: 22, fontWeight: '800' },
  vaultSub: { color: '#64748B', fontSize: 12, lineHeight: 18 },
  verifiedCountBox: {
    backgroundColor: '#EFF6FF',
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifiedCountNum: { fontSize: 22, fontWeight: '800', color: '#2563EB' },
  verifiedCountLabel: { fontSize: 11, fontWeight: '600', color: '#64748B' },
  filterBar: { gap: 10 },
  filterBarRow: { flexDirection: 'row', alignItems: 'center' },
  filterInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 999,
    paddingHorizontal: 14,
    height: 44,
  },
  filterInput: { flex: 1, fontSize: 13, color: '#1E293B' },
  emptyCard: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  emptyTitle: { color: '#1E293B', fontSize: 14, fontWeight: '700', marginTop: 6 },
  emptyText: { color: '#64748B', fontSize: 12, textAlign: 'center' },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 16,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  platePill: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  plateText: { color: '#2563EB', fontSize: 11, fontWeight: '700' },
  archivedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  archivedText: { color: '#16A34A', fontSize: 10, fontWeight: '700' },
  vehicleTitle: { color: '#1E293B', fontSize: 16, fontWeight: '700' },
  metaText: { color: '#64748B', fontSize: 12, marginTop: 4 },
  footerRow: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalText: { color: '#16A34A', fontSize: 16, fontWeight: '700' },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ratingText: { color: '#B45309', fontSize: 12, fontWeight: '700' },
  rateLink: { color: '#2563EB', fontSize: 12, fontWeight: '600' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 18,
    gap: 8,
  },
  modalTitle: { fontSize: 16, fontWeight: '700', color: '#1E293B', marginBottom: 4 },
  modalOption: {
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  modalOptionActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
  modalOptionText: { fontSize: 13, fontWeight: '600', color: '#1E293B' },
  modalCloseBtn: { alignItems: 'center', paddingVertical: 10 },
  modalCloseText: { fontSize: 13, fontWeight: '600', color: '#64748B' },
});
