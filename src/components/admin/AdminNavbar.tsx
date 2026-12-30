'use client';

import React, { useEffect, useState } from 'react';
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
  ShieldCheck, Menu, X, Mail, Globe2, CalendarClock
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
  const [mobileNavOpen,setMobileNavOpen] = useState(false);
  useEffect(()=>{setMobileNavOpen(false);setIsMenuOpen(false);},[pathname]);
  useEffect(()=>{
    const close=(e:KeyboardEvent)=>{if(e.key==='Escape'){setMobileNavOpen(false);setIsMenuOpen(false);}};
    window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close);
  },[]);
  const links=[
    {label:'Dashboard',href:'/admin/dashboard',icon:LayoutDashboard},
    {label:'Employees',href:'/admin/employees',icon:Users},
    {label:'Jobs',href:'/admin/jobs',icon:Briefcase},
    {label:'Applicants',href:'/admin/applicants',icon:UserCircle},
    {label:'Applications',href:'/admin/applications',icon:ClipboardList},
    ...((user?.role==='SUPER_ADMIN'||user?.role==='HR_MANAGER'||user?.role==='RECRUITER')?[{label:'Interviews',href:'/admin/interviews',icon:CalendarClock}]:[]),
    ...((user?.role==='SUPER_ADMIN'||user?.role==='HR_MANAGER')?[{label:'Enquiries',href:'/admin/enquiries',icon:Mail}]:[]),
    ...(user?.role==='SUPER_ADMIN'?[{label:'Website Content',href:'/admin/content',icon:Globe2}]:[])
  ];
  const activeLabel=links.find(item=>pathname===item.href||pathname.startsWith(item.href+'/'))?.label||'Admin portal';
  const navLinks=()=>links.map(({label,href,icon:Icon})=>{
    const active=pathname===href||pathname.startsWith(href+'/');
    return <Link key={href} href={href} onClick={()=>setMobileNavOpen(false)} aria-current={active?'page':undefined}
      className={'admin-nav-link '+(active?'admin-nav-link-active':'')}><Icon size={16} aria-hidden="true"/><span>{label}</span></Link>;
  });

  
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
    <header className="admin-topbar">
      <div className="admin-topbar-inner">
        <div className="flex min-w-0 shrink-0 items-center gap-2.5">
          <button type="button" className="admin-mobile-trigger 2xl:hidden" aria-label={mobileNavOpen?'Close admin navigation':'Open admin navigation'} aria-expanded={mobileNavOpen} aria-controls="admin-mobile-navigation" onClick={()=>{setMobileNavOpen(v=>!v);setIsMenuOpen(false);}}>{mobileNavOpen?<X size={20}/>:<Menu size={20}/>}</button>
          <Link href="/admin/dashboard" aria-label="GTSInfo Admin dashboard" className="flex shrink-0 items-center gap-2 focus-visible:ring-2 focus-visible:ring-blue-600 rounded-md">
            <Logo asLink={false} size="sm"/>
            <span className="hidden sm:block text-[10px] leading-tight font-bold tracking-[.09em] text-slate-500 uppercase">Admin<br/>portal</span>
          </Link>
        </div>
        <nav aria-label="Admin navigation" className="hidden 2xl:flex items-center justify-center gap-0.5 min-w-0 flex-1">{navLinks()}</nav>
        <span className="min-w-0 flex-1 truncate text-xs font-semibold text-slate-600 2xl:hidden sm:text-sm">{activeLabel}</span>

        {/* Right: Administrator Account Menu */}
        <div className="flex shrink-0 items-center gap-2">
          <div className="relative">
            <button
              type="button"
              onClick={() => {setIsMenuOpen(!isMenuOpen);setMobileNavOpen(false);}}
              aria-label="Administrator account" aria-expanded={isMenuOpen}
              className="flex items-center gap-2 p-1 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-colors select-none text-left"
            >
              <div className="w-8 h-8 rounded-lg bg-navy-900 text-white flex items-center justify-center font-bold text-xs shadow-sm">
                {user?.name ? user.name.charAt(0).toUpperCase() : 'A'}
              </div>
              <div className="hidden sm:flex min-w-0 max-w-[116px] flex-col">
                <span title={user?.name} className="truncate text-[11px] font-semibold text-brandText-primary leading-tight">
                  {user?.name || 'Administrator'}
                </span>
                <span className="text-[10px] text-brandText-secondary font-medium">
                  {user?.role?.replaceAll('_',' ') || 'Administrator'}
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

      {mobileNavOpen&&<nav id="admin-mobile-navigation" aria-label="Admin navigation" className="admin-mobile-nav 2xl:hidden">{navLinks()}</nav>}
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
