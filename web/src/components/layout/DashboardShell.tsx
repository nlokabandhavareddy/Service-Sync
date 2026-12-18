'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  BarChart3,
  Bell,
  ChevronLeft,
  History,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  UserCircle,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { Navbar } from '@/components/navigation/Navbar';
import { useAuth } from '@/context/auth-context';

export interface SidebarNavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  badge?: string | number;
}

interface DashboardShellProps {
  title: string;
  subtitle?: string;
  navItems: SidebarNavItem[];
  onOpenCreateJob?: () => void;
  children: React.ReactNode;
}

export function DashboardShell({
  title,
  subtitle,
  navItems,
  onOpenCreateJob,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, role, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await signOut();
    router.push('/');
  };

  const isRootDashboard =
    pathname === '/customer/dashboard' ||
    pathname === '/mechanic/dashboard' ||
    pathname === '/admin/dashboard';

  const trackingHref =
    navItems.find((i) => i.label === 'Live Tracking')?.href || '/customer/dashboard';

  const mobileTabs =
    role === 'admin'
      ? [
          { label: 'Dashboard', href: '/admin/dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
          { label: 'Mechanics', href: '/admin/mechanics', icon: <Users className="w-4 h-4" /> },
          { label: 'Bays', href: '/admin/service-bays', icon: <Activity className="w-4 h-4" /> },
          { label: 'Reports', href: '/admin/reports', icon: <BarChart3 className="w-4 h-4" /> },
        ]
      : role === 'mechanic'
      ? [
          { label: 'Dashboard', href: '/mechanic/dashboard', icon: <Home className="w-4 h-4" /> },
          { label: 'Jobs', href: '/mechanic/jobs', icon: <Wrench className="w-4 h-4" /> },
          { label: 'Alerts', href: '/notifications', icon: <Bell className="w-4 h-4" /> },
          { label: 'Profile', href: '/mechanic/profile', icon: <UserCircle className="w-4 h-4" /> },
        ]
      : [
          { label: 'Home', href: '/customer/dashboard', icon: <Home className="w-4 h-4" /> },
          { label: 'Tracking', href: trackingHref, icon: <Activity className="w-4 h-4" /> },
          { label: 'History', href: '/customer/service-history', icon: <History className="w-4 h-4" /> },
          { label: 'Profile', href: '/customer/profile', icon: <UserCircle className="w-4 h-4" /> },
        ];

  const renderLinks = (onPick?: () => void) => (
    <nav className="space-y-1">
      {navItems.map((item) => {
        const isActive =
          pathname === item.href ||
          (item.href !== '/' &&
            !item.href.includes('#') &&
            pathname.startsWith(item.href) &&
            item.href.split('/').length > 2);
        return (
          <Link
            key={item.label}
            href={item.href}
            onClick={onPick}
            className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors ${
              isActive
                ? 'bg-[#EFF6FF] text-[#2563EB] font-semibold border border-[#BFDBFE]'
                : 'text-[#64748B] hover:text-[#1E293B] hover:bg-[#F8FAFC]'
            }`}
          >
            <span className="flex items-center gap-2.5 truncate">
              {item.icon}
              <span className="truncate">{item.label}</span>
            </span>
            {item.badge !== undefined && Number(item.badge) > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#DBEAFE] text-[#2563EB]">
                {item.badge}
              </span>
            )}
          </Link>
        );
      })}
      <button
        type="button"
        onClick={() => void handleLogout()}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-[#DC2626] hover:bg-[#FEF2F2] mt-3 transition-colors"
      >
        <LogOut className="w-4 h-4" />
        <span>Logout</span>
      </button>
    </nav>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#1E293B]">
      <div className="hidden lg:block">
        <Navbar onOpenCreateJob={onOpenCreateJob} />
      </div>

      {/* Mobile-First Native App Header */}
      <div className="lg:hidden sticky top-0 z-40 px-4 py-3 bg-[#FFFFFF] border-b border-[#E2E8F0] flex items-center justify-between gap-2">
        <div className="w-10 flex items-center">
          {!isRootDashboard ? (
            <button
              type="button"
              onClick={() => router.back()}
              aria-label="Go Back"
              className="w-9 h-9 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center text-[#1E293B]"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle Menu"
              className="w-9 h-9 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center text-[#1E293B]"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          )}
        </div>

        <div className="text-center flex-1 min-w-0">
          <div className="text-sm font-bold text-[#1E293B] truncate">{title}</div>
          {subtitle && <div className="text-[11px] text-[#64748B] truncate">{subtitle}</div>}
        </div>

        <div className="w-10 flex items-center justify-end">
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Open Navigation"
            className="w-9 h-9 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-center text-[#2563EB]"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden bg-[#FFFFFF] border-b border-[#E2E8F0] px-4 py-4 z-30">
          {renderLinks(() => setMobileOpen(false))}
        </div>
      )}

      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-4 sm:py-6 pb-24 lg:pb-8 flex gap-6">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex flex-col w-64 shrink-0 rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-4 h-fit sticky top-20 space-y-4">
          <div className="px-2 pb-3 border-b border-[#E2E8F0]">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#2563EB]">
              {role ? `${role} portal` : 'ServiceSync'}
            </div>
            <div className="text-sm font-bold text-[#1E293B] truncate mt-0.5">
              {user?.full_name || title}
            </div>
            {user?.email && (
              <div className="text-xs text-[#64748B] truncate">{user.email}</div>
            )}
          </div>
          {renderLinks()}
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 min-w-0 space-y-5">
          <div className="hidden lg:flex items-center justify-between bg-[#FFFFFF] border border-[#E2E8F0] rounded-2xl px-5 py-4 shadow-sm">
            <div>
              <h1 className="text-lg font-bold text-[#1E293B]">{title}</h1>
              {subtitle && <p className="text-xs text-[#64748B] mt-0.5">{subtitle}</p>}
            </div>
            <div className="text-right text-xs">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#2563EB] font-semibold capitalize">
                <span className="w-2 h-2 rounded-full bg-[#16A34A]" />
                {role || 'Authenticated'}
              </span>
            </div>
          </div>

          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FFFFFF] border-t border-[#E2E8F0] px-2 py-1.5 flex items-center justify-around">
        {mobileTabs.map((tab) => {
          const active =
            pathname === tab.href ||
            (tab.href !== '/' && !tab.href.includes('#') && pathname.startsWith(tab.href));
          return (
            <Link
              key={tab.label}
              href={tab.href}
              className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl text-[11px] font-medium ${
                active ? 'text-[#2563EB] font-semibold' : 'text-[#64748B]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
