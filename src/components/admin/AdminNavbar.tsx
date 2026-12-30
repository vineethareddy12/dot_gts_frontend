'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard,
  Briefcase,
  ClipboardList,
  Users,
  LogOut, 
  ChevronDown,
  UserCircle,
  KeyRound,
  ShieldCheck
} from 'lucide-react';
import Logo from '@/components/common/Logo';
import { useAdminAuth } from '@/features/admin-portal/auth/context/AdminAuthContext';
import { Modal, Button, Input, PasswordInput, useToast } from '@/components/ui';

export function AdminNavbar() {
  const pathname = usePathname();
  const { user, logout, updateProfile, changePassword } = useAdminAuth();
  const toast = useToast();

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'profile' | 'password'>('profile');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  
  // Profile state
  const [nameInput, setNameInput] = useState(user?.name || '');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) {
      toast.error('Validation Error', 'Name cannot be empty.');
      return;
    }
    setIsSavingProfile(true);
    try {
      await updateProfile({ name: nameInput.trim() });
      toast.success('Profile Updated', 'Administrator profile updated successfully.');
      setIsProfileOpen(false);
    } catch (err: any) {
      toast.error('Update Failed', err.message || 'Could not update profile.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      toast.error('Missing details', 'Please enter your current password and a new password.');
      return;
    }
    if (newPassword.length < 8) {
      toast.error('Password too short', 'Your new password must have at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match', 'The new password and confirmation password must match exactly.');
      return;
    }

    setIsChangingPassword(true);
    try {
      await changePassword(currentPassword, newPassword);
      toast.success('Password changed successfully', 'Your new password is now active.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setIsProfileOpen(false);
    } catch (err: any) {
      toast.error('Incorrect password', err.message || 'Current password was incorrect. Please try again.');
    } finally {
      setIsChangingPassword(false);
    }
  };

  return (
    <header className="sticky top-0 z-[60] bg-white border-b border-brandBorder shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-16 flex items-center justify-between gap-2 py-2">
        {/* Left: Brand Identity & Active Page */}
        <div className="flex min-w-0 flex-wrap items-center gap-2 md:gap-6">
          <Link href="/admin/dashboard" className="flex items-center gap-3 group">
            <Logo asLink={false} size="sm" />
            <div className="h-5 w-px bg-brandBorder hidden sm:block" />
            <span className="text-xs font-semibold uppercase tracking-wider text-brandText-secondary hidden sm:inline">
              Admin Portal
            </span>
          </Link>

          {/* Navigation Items (Only Implemented Active Modules) */}
          <nav aria-label="Admin navigation" className="flex flex-wrap items-center gap-1 sm:gap-2">
            <Link
              href="/admin/dashboard"
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
                pathname === '/admin/dashboard'
                  ? 'bg-softblue-100 text-primary'
                  : 'text-brandText-secondary hover:text-brandText-primary hover:bg-slate-100'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Dashboard</span>
            </Link>

            <Link
              href="/admin/employees"
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
                pathname.startsWith('/admin/employees')
                  ? 'bg-softblue-100 text-primary'
                  : 'text-brandText-secondary hover:text-brandText-primary hover:bg-slate-100'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Employees</span>
            </Link>
            <Link
              href="/admin/jobs"
              aria-current={pathname.startsWith('/admin/jobs') ? 'page' : undefined}
              className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${pathname.startsWith('/admin/jobs') ? 'bg-softblue-100 text-primary' : 'text-brandText-secondary hover:bg-slate-100'}`}
            >
              <Briefcase className="h-4 w-4" aria-hidden="true" />
              <span>Jobs</span>
            </Link>
            <Link href="/admin/applicants" aria-current={pathname.startsWith('/admin/applicants')?'page':undefined} className={"flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold "+(pathname.startsWith('/admin/applicants')?'bg-softblue-100 text-primary':'text-brandText-secondary hover:bg-slate-100')}><UserCircle className="h-4 w-4"/><span>Applicants</span></Link>
            <Link
              href="/admin/applications"
              aria-current={pathname.startsWith('/admin/applications') ? 'page' : undefined}
              className={"flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors " + (pathname.startsWith('/admin/applications') ? 'bg-softblue-100 text-primary' : 'text-brandText-secondary hover:bg-slate-100')}
            >
              <ClipboardList className="h-4 w-4" aria-hidden="true" />
              <span>Applications</span>
            </Link>

            {(user?.role==='SUPER_ADMIN'||user?.role==='HR_MANAGER')&&<Link href="/admin/enquiries" aria-current={pathname.startsWith('/admin/enquiries')?'page':undefined} className={"flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold "+(pathname.startsWith('/admin/enquiries')?'bg-softblue-100 text-primary':'text-brandText-secondary hover:bg-slate-100')}>Enquiries</Link>}
            {user?.role==='SUPER_ADMIN'&&<Link href="/admin/content" aria-current={pathname.startsWith('/admin/content')?'page':undefined} className={"flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold "+(pathname.startsWith('/admin/content')?'bg-softblue-100 text-primary':'text-brandText-secondary hover:bg-slate-100')}>Website Content</Link>}
          </nav>
        </div>

        {/* Right: Administrator Account Menu */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="flex items-center gap-2.5 p-1.5 pl-2 pr-3 rounded-xl border border-brandBorder hover:border-slate-300 hover:bg-slate-50 transition-colors select-none text-left"
            >
              <div className="w-8 h-8 rounded-lg bg-navy-900 text-white flex items-center justify-center font-bold text-xs shadow-sm">
                {user?.name ? user.name.charAt(0).toUpperCase() : 'A'}
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-bold text-brandText-primary leading-tight">
                  {user?.name || 'Administrator'}
                </span>
                <span className="text-[10px] text-brandText-secondary font-medium">
                  {user?.role || 'SUPER_ADMIN'}
                </span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {isMenuOpen && (
              <>
                <div 
                  className="fixed inset-0 z-20" 
                  onClick={() => setIsMenuOpen(false)} 
                  aria-hidden="true" 
                />
                <div className="absolute right-0 mt-2 w-60 bg-white rounded-xl shadow-xl border border-brandBorder py-2 z-30 animate-fade-in divide-y divide-brandBorder">
                  <div className="px-4 py-2.5">
                    <p className="text-xs font-bold text-brandText-primary">{user?.name}</p>
                    <p className="text-[11px] text-brandText-secondary truncate mt-0.5">{user?.email}</p>
                    <div className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-semibold border border-emerald-200">
                      <ShieldCheck className="w-3 h-3" />
                      <span>{user?.role}</span>
                    </div>
                  </div>

                  <div className="py-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsMenuOpen(false);
                        setActiveTab('profile');
                        setNameInput(user?.name || '');
                        setIsProfileOpen(true);
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-brandText-primary hover:bg-softblue-50 hover:text-primary transition-colors text-left"
                    >
                      <UserCircle className="w-4 h-4 text-slate-400" />
                      <span>Profile Settings</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMenuOpen(false);
                        setActiveTab('password');
                        setCurrentPassword('');
                        setNewPassword('');
                        setConfirmPassword('');
                        setIsProfileOpen(true);
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-brandText-primary hover:bg-softblue-50 hover:text-primary transition-colors text-left"
                    >
                      <KeyRound className="w-4 h-4 text-slate-400" />
                      <span>Change Password</span>
                    </button>
                  </div>

                  <div className="py-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsMenuOpen(false);
                        logout();
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors text-left"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Profile & Security Modal */}
      <Modal
        open={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        title="Admin Settings"
        description="Manage your administrator profile details and credentials"
        size="md"
      >
        <div className="space-y-4">
          {/* Tab Selector */}
          <div className="flex border-b border-brandBorder">
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className={`pb-2.5 px-4 text-xs font-bold border-b-2 transition-colors ${
                activeTab === 'profile'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-slate-400 hover:text-brandText-primary'
              }`}
            >
              Profile Details
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('password')}
              className={`pb-2.5 px-4 text-xs font-bold border-b-2 transition-colors ${
                activeTab === 'password'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-slate-400 hover:text-brandText-primary'
              }`}
            >
              Change Password
            </button>
          </div>

          {activeTab === 'profile' ? (
            <form onSubmit={handleSaveProfile} className="space-y-4 pt-1">
              <Input
                label="Full Name"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Administrator Name"
                required
              />

              <Input
                label="Email Address"
                value={user?.email || ''}
                disabled
                helperText="Email is managed in environment configurations."
              />

              <div className="pt-2 flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsProfileOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  loading={isSavingProfile}
                >
                  Save Changes
                </Button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleChangePassword} className="space-y-4 pt-1">
              <PasswordInput
                label="Current Password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                required
              />

              <PasswordInput
                label="New Password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                required
              />

              <PasswordInput
                label="Confirm New Password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                required
              />

              <div className="pt-2 flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsProfileOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  loading={isChangingPassword}
                >
                  Update Password
                </Button>
              </div>
            </form>
          )}
        </div>
      </Modal>
    </header>
  );
}
