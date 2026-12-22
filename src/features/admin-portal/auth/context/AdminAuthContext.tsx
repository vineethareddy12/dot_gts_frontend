// ============================================================
// Admin Auth – Context (Phase 02)
// File: src/features/admin-portal/auth/context/AdminAuthContext.tsx
// ============================================================
'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { AdminUser } from '@/types/admin';
import { adminAuthService, LoginCredentials } from '../services/adminAuth.service';

interface AdminAuthContextValue {
  user: AdminUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<AdminUser>) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | undefined>(undefined);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const token = adminAuthService.getToken();
    const currentUser = adminAuthService.getCurrentUser();
    if (token && currentUser) {
      setUser(currentUser);
    } else {
      // Clean up orphaned session data
      setUser(null);
      if (typeof window !== 'undefined') {
        localStorage.removeItem('gts_admin_token');
        localStorage.removeItem('gts_admin_user');
        document.cookie = 'gts_admin_session=; path=/; max-age=0; SameSite=Lax';
      }
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (isLoading) return;
    const isAdminRoute = pathname.startsWith('/admin');
    const isLoginPage = pathname === '/admin/login';
    const hasValidSession = !!user && !!adminAuthService.getToken();

    if (isAdminRoute && !isLoginPage && !hasValidSession) {
      router.replace('/admin/login');
    } else if (isLoginPage && hasValidSession) {
      router.replace('/admin/dashboard');
    }
  }, [user, isLoading, pathname, router]);

  const login = async (credentials: LoginCredentials) => {
    setIsLoading(true);
    try {
      const { user: authedUser } = await adminAuthService.login(credentials);
      setUser(authedUser);
      router.push('/admin/dashboard');
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    await adminAuthService.logout();
    setUser(null);
    router.push('/admin/login');
  };

  const updateProfile = async (updates: Partial<AdminUser>) => {
    const updated = await adminAuthService.updateProfile(updates);
    setUser(updated);
  };

  const changePassword = async (currentPassword: string, newPassword: string) => {
    await adminAuthService.changePassword(currentPassword, newPassword);
  };

  const refreshUser = async () => {
    try {
      const fresh = await adminAuthService.getMe();
      setUser(fresh);
    } catch {
      // Keep existing
    }
  };

  return (
    <AdminAuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, login, logout, updateProfile, changePassword, refreshUser }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used within AdminAuthProvider');
  return ctx;
}
