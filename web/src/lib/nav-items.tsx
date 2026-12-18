'use client';

import React from 'react';
import {
  Activity,
  Award,
  BarChart3,
  Bell,
  Building2,
  CalendarPlus,
  Car,
  CheckSquare,
  ClipboardCheck,
  CreditCard,
  FileText,
  History,
  LayoutDashboard,
  MapPin,
  MessageSquare,
  Settings,
  Star,
  UserCheck,
  UserCircle,
  Users,
  Wrench,
} from 'lucide-react';
import { SidebarNavItem } from '@/components/layout/DashboardShell';

export function getCustomerNavItems(opts?: {
  primaryJobId?: string;
  unreadNotifications?: number;
  pendingEstimates?: number;
}): SidebarNavItem[] {
  const jobId = opts?.primaryJobId;
  return [
    {
      label: 'Dashboard',
      href: '/customer/dashboard',
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      label: 'My Vehicles',
      href: '/customer/vehicles',
      icon: <Car className="w-4 h-4" />,
    },
    {
      label: 'Find Service Centers',
      href: '/customer/service-centers',
      icon: <MapPin className="w-4 h-4" />,
    },
    {
      label: 'Book Service',
      href: '/customer/book-service',
      icon: <CalendarPlus className="w-4 h-4" />,
    },
    {
      label: 'My Job Cards',
      href: jobId ? `/job-cards/${jobId}` : '/customer/service-history',
      icon: <FileText className="w-4 h-4" />,
    },
    {
      label: 'Live Tracking',
      href: jobId ? `/customer/tracking/${jobId}` : '/customer/service-centers',
      icon: <Activity className="w-4 h-4" />,
    },
    {
      label: 'Estimate Approvals',
      href: jobId ? `/job-cards/${jobId}/estimate` : '/customer/book-service',
      icon: <CheckSquare className="w-4 h-4" />,
      badge: opts?.pendingEstimates,
    },
    {
      label: 'Service History',
      href: '/customer/service-history',
      icon: <History className="w-4 h-4" />,
    },
    {
      label: 'Payments',
      href: '/customer/payments',
      icon: <CreditCard className="w-4 h-4" />,
    },
    {
      label: 'Messages',
      href: jobId ? `/messages/${jobId}` : '/notifications',
      icon: <MessageSquare className="w-4 h-4" />,
    },
    {
      label: 'Technician Ratings',
      href: '/customer/ratings',
      icon: <Star className="w-4 h-4" />,
    },
    {
      label: 'Notifications',
      href: '/notifications',
      icon: <Bell className="w-4 h-4" />,
      badge: opts?.unreadNotifications,
    },
    {
      label: 'Profile',
      href: '/customer/profile',
      icon: <UserCircle className="w-4 h-4" />,
    },
  ];
}

export function getMechanicNavItems(opts?: {
  primaryJobId?: string;
  unreadNotifications?: number;
}): SidebarNavItem[] {
  const jobId = opts?.primaryJobId;
  return [
    {
      label: 'Dashboard',
      href: '/mechanic/dashboard',
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      label: 'Assigned Jobs',
      href: '/mechanic/jobs',
      icon: <Wrench className="w-4 h-4" />,
    },
    {
      label: 'Vehicle Inspection',
      href: jobId ? `/job-cards/${jobId}/inspection` : '/mechanic/jobs',
      icon: <ClipboardCheck className="w-4 h-4" />,
    },
    {
      label: 'Repair Estimates',
      href: jobId ? `/job-cards/${jobId}/estimate` : '/mechanic/jobs',
      icon: <CheckSquare className="w-4 h-4" />,
    },
    {
      label: 'Customer Approvals',
      href: jobId ? `/job-cards/${jobId}/estimate` : '/mechanic/dashboard#approvals',
      icon: <UserCheck className="w-4 h-4" />,
    },
    {
      label: 'Service Bay',
      href: '/mechanic/dashboard#bays',
      icon: <Building2 className="w-4 h-4" />,
    },
    {
      label: 'Messages',
      href: jobId ? `/messages/${jobId}` : '/mechanic/jobs',
      icon: <MessageSquare className="w-4 h-4" />,
    },
    {
      label: 'Completed Jobs',
      href: '/mechanic/jobs?filter=completed',
      icon: <History className="w-4 h-4" />,
    },
    {
      label: 'Notifications',
      href: '/notifications',
      icon: <Bell className="w-4 h-4" />,
      badge: opts?.unreadNotifications,
    },
    {
      label: 'Profile',
      href: '/mechanic/profile',
      icon: <UserCircle className="w-4 h-4" />,
    },
  ];
}

export function getAdminNavItems(opts?: {
  pendingMechanics?: number;
  unreadNotifications?: number;
}): SidebarNavItem[] {
  return [
    {
      label: 'Dashboard',
      href: '/admin/dashboard',
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      label: 'Customers',
      href: '/admin/customers',
      icon: <Users className="w-4 h-4" />,
    },
    {
      label: 'Mechanics',
      href: '/admin/mechanics',
      icon: <Wrench className="w-4 h-4" />,
    },
    {
      label: 'Service Centers',
      href: '/admin/service-centers',
      icon: <Building2 className="w-4 h-4" />,
    },
    {
      label: 'Job Cards',
      href: '/admin/job-cards',
      icon: <FileText className="w-4 h-4" />,
    },
    {
      label: 'Bookings',
      href: '/admin/bookings',
      icon: <CalendarPlus className="w-4 h-4" />,
    },
    {
      label: 'Service Bays',
      href: '/admin/service-bays',
      icon: <Activity className="w-4 h-4" />,
    },
    {
      label: 'Reports',
      href: '/admin/reports',
      icon: <BarChart3 className="w-4 h-4" />,
    },
    {
      label: 'Technician Ratings',
      href: '/admin/ratings',
      icon: <Award className="w-4 h-4" />,
    },
    {
      label: 'Notifications',
      href: '/notifications',
      icon: <Bell className="w-4 h-4" />,
      badge: opts?.unreadNotifications,
    },
    {
      label: 'Settings',
      href: '/admin/settings',
      icon: <Settings className="w-4 h-4" />,
    },
  ];
}
