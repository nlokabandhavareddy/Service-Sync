import React, { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { MechanicProfileView } from '../../components/MechanicProfileView';
import {
  PortalSidebarShell,
  type PortalMenuItem,
} from '../../components/PortalSidebarShell';
import {
  fetchMyProfileMobile,
  fetchSyncedWorkspace,
  getMobileSession,
} from '../../services/supabase';

export default function MechanicProfileScreen() {
  const [profile, setProfile] = useState<any>(null);
  const [assignedCount, setAssignedCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [serviceCenterName, setServiceCenterName] = useState<string | undefined>(undefined);

  const loadData = useCallback(async () => {
    const sess = await getMobileSession();
    if (!sess) {
      router.replace({ pathname: '/login', params: { role: 'mechanic' } } as any);
      return;
    }
    const { profile: fresh } = await fetchMyProfileMobile();
    const active = fresh || sess.profile;
    setProfile(active);

    const ws = await fetchSyncedWorkspace();
    const myTech = (ws.technicians || []).find(
      (t: any) =>
        t.profile_id === active.id ||
        String(t.name || '').toLowerCase() === String(active.full_name || '').toLowerCase()
    );
    const myJobs = myTech
      ? (ws.jobs || []).filter((j: any) => j.technician_id === myTech.id)
      : [];
    const myGarage = (ws.garages || []).find(
      (g: any) => g.id === (active.garage_id || myTech?.garage_id)
    );
    setAssignedCount(myJobs.length);
    setServiceCenterName(myGarage?.name || active.service_center_details);
    setUnreadCount((ws.notifications || []).filter((n: any) => !n.is_read).length);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData])
  );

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

  const handleSelect = (key: string) => {
    if (key === 'profile') return;
    router.replace({
      pathname: '/(mechanic)/mechanicDashboard',
      params: key === 'dashboard' ? {} : { tab: key },
    } as any);
  };

  return (
    <PortalSidebarShell
      activeKey="profile"
      userName={profile?.full_name || 'Technician'}
      userEmail={profile?.email || ''}
      portalLabel="MECHANIC PORTAL"
      drawerTitle="Mechanic Navigation"
      menuItems={menuItems}
      unreadNotifications={unreadCount}
      onSelectKey={handleSelect}
    >
      <MechanicProfileView
        name={profile?.full_name || 'Technician'}
        email={profile?.email || ''}
        phone={profile?.phone}
        address={profile?.address}
        city={profile?.city}
        state={profile?.state}
        postalCode={profile?.postal_code}
        specialization={profile?.specialization}
        experience={profile?.experience}
        serviceCenter={serviceCenterName}
        assignedCount={assignedCount}
        avatarUrl={profile?.avatar_url}
      />
    </PortalSidebarShell>
  );
}
