'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  ChevronRight,
  KeyRound,
  Loader2,
  LogOut,
  MapPin,
  Save,
  UserCircle,
  UserCog,
} from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { ImageSourcePicker } from '@/components/media/ImageSourcePicker';
import { useAuth } from '@/context/auth-context';
import { getCustomerNavItems, getMechanicNavItems } from '@/lib/nav-items';
import { store } from '@/lib/supabase/client';

export default function CustomerProfilePage() {
  const router = useRouter();
  const { user, role, refreshProfile, updatePassword, signOut } = useAuth();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (!user) return;
    setFullName(user.full_name || '');
    setPhone(user.phone || '');
    setAddress(user.address || '');
    setCity(user.city || '');
    setStateName(user.state || '');
    setPostalCode(user.postal_code || '');
    setAvatarUrl(user.avatar_url || '');
  }, [user]);

  const handleAvatarUpload = async (file: File) => {
    if (!file || !user) return;
    setUploadingAvatar(true);
    const url = await store.uploadFileToStorage('avatars', file);
    setUploadingAvatar(false);
    if (url) {
      setAvatarUrl(url);
      await store.updateProfileRecord(user.id, { avatar_url: url });
      await refreshProfile();
      setStatusMsg({ type: 'ok', text: 'Profile image saved to SQLite Storage.' });
    } else {
      setStatusMsg({ type: 'err', text: 'Could not upload profile image.' });
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    setStatusMsg(null);
    const res = await store.updateProfileRecord(user.id, {
      full_name: fullName.trim(),
      phone: phone.trim(),
      address: address.trim(),
      city: city.trim(),
      state: stateName.trim(),
      postal_code: postalCode.trim(),
      avatar_url: avatarUrl || undefined,
    });
    await refreshProfile();
    setSavingProfile(false);

    if (!res.success) {
      setStatusMsg({ type: 'err', text: res.error || 'Could not update profile.' });
    } else {
      setStatusMsg({ type: 'ok', text: 'Profile saved to SQLite database.' });
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    if (newPassword.length < 6) {
      setStatusMsg({ type: 'err', text: 'New password must be at least 6 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setStatusMsg({ type: 'err', text: 'Passwords do not match.' });
      return;
    }

    setSavingPassword(true);
    const res = await updatePassword(newPassword);
    setSavingPassword(false);

    if (res.error) {
      setStatusMsg({ type: 'err', text: res.error || 'Password update failed.' });
    } else {
      setNewPassword('');
      setConfirmPassword('');
      setStatusMsg({ type: 'ok', text: 'Account password updated successfully.' });
    }
  };

  const navItems = role === 'mechanic' ? getMechanicNavItems() : getCustomerNavItems();

  return (
    <DashboardShell
      title="My Profile"
      subtitle={user?.email || 'Authenticated profile'}
      navItems={navItems}
    >
      <div className="max-w-2xl mx-auto space-y-5">
        {/* Screen 21 Centered Avatar Profile Hero */}
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-6 flex flex-col items-center text-center space-y-3">
          <div className="relative">
            <div className="w-24 h-24 rounded-full bg-[#EFF6FF] border-2 border-[#DBEAFE] overflow-hidden flex items-center justify-center">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatarUrl} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <UserCircle className="w-14 h-14 text-[#2563EB]" />
              )}
            </div>
            <ImageSourcePicker
              label="Update Profile Photo"
              sublabel="Capture with Camera or select from Saved Files"
              loading={uploadingAvatar}
              onFileSelected={handleAvatarUpload}
              className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-[#2563EB] text-white flex items-center justify-center cursor-pointer shadow-sm hover:bg-[#1D4ED8]"
            >
              <Camera className="w-4 h-4" />
            </ImageSourcePicker>
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-[#1E293B]">
              {user?.full_name || 'ServiceSync User'}
            </h1>
            <p className="text-xs text-[#64748B]">{user?.email}</p>
          </div>

          {/* Screen 21 Quick Menu Links */}
          <div className="w-full rounded-xl border border-[#E2E8F0] divide-y divide-[#E2E8F0] text-left mt-2">
            <a
              href="#edit-profile"
              className="px-4 py-3 flex items-center justify-between text-xs font-semibold text-[#1E293B] hover:bg-[#F8FAFC]"
            >
              <span className="inline-flex items-center gap-2.5">
                <UserCog className="w-4 h-4 text-[#2563EB]" />
                <span>Edit Profile</span>
              </span>
              <ChevronRight className="w-4 h-4 text-[#94A3B8]" />
            </a>
            <a
              href="#change-password"
              className="px-4 py-3 flex items-center justify-between text-xs font-semibold text-[#1E293B] hover:bg-[#F8FAFC]"
            >
              <span className="inline-flex items-center gap-2.5">
                <KeyRound className="w-4 h-4 text-[#2563EB]" />
                <span>Change Password</span>
              </span>
              <ChevronRight className="w-4 h-4 text-[#94A3B8]" />
            </a>
            <a
              href="#addresses"
              className="px-4 py-3 flex items-center justify-between text-xs font-semibold text-[#1E293B] hover:bg-[#F8FAFC]"
            >
              <span className="inline-flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-[#2563EB]" />
                <span>Addresses</span>
              </span>
              <ChevronRight className="w-4 h-4 text-[#94A3B8]" />
            </a>
            <button
              type="button"
              onClick={async () => {
                await signOut();
                router.push('/');
              }}
              className="w-full px-4 py-3 flex items-center justify-between text-xs font-semibold text-[#DC2626] hover:bg-[#FEF2F2]"
            >
              <span className="inline-flex items-center gap-2.5">
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </span>
              <ChevronRight className="w-4 h-4 text-[#FCA5A5]" />
            </button>
          </div>
        </div>

        {statusMsg && (
          <div
            className={`p-4 rounded-xl border text-xs flex items-center gap-2.5 ${
              statusMsg.type === 'ok'
                ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#16A34A]'
                : 'bg-[#FEF2F2] border-[#FECACA] text-[#DC2626]'
            }`}
          >
            {statusMsg.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <AlertCircle className="w-4 h-4" />
            )}
            <span>{statusMsg.text}</span>
          </div>
        )}

        {/* Profile Form */}
        <form
          id="edit-profile"
          onSubmit={handleSaveProfile}
          className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 sm:p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-[#1E293B]">Edit Profile Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-sm text-[#1E293B]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">Email</label>
              <input
                type="email"
                disabled
                value={user?.email || ''}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-sm text-[#64748B]"
              />
            </div>
          </div>

          <div id="addresses" className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">Phone</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-sm text-[#1E293B]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-sm text-[#1E293B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-sm text-[#1E293B]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">State</label>
              <input
                type="text"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-sm text-[#1E293B]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">Postal Code</label>
              <input
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-sm text-[#1E293B]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-full text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
          >
            {savingProfile ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>Save Changes</span>
          </button>
        </form>

        {/* Change Password */}
        <form
          id="change-password"
          onSubmit={handlePasswordChange}
          className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 sm:p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-[#1E293B] flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#2563EB]" />
            <span>Change Password</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="password"
              minLength={6}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New Password"
              className="px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-sm text-[#1E293B]"
            />
            <input
              type="password"
              minLength={6}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm New Password"
              className="px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-sm text-[#1E293B]"
            />
          </div>
          <button
            type="submit"
            disabled={savingPassword}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-full text-xs font-semibold bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#2563EB]"
          >
            {savingPassword && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Update Password</span>
          </button>
        </form>
      </div>
    </DashboardShell>
  );
}
