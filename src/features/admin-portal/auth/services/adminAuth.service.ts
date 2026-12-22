// ============================================================
// Admin Auth – Frontend Service (Phase 02)
// File: src/features/admin-portal/auth/services/adminAuth.service.ts
// ============================================================

import { AdminUser } from '@/types/admin';
import { apiClient } from '@/services/api/apiClient';

const STORAGE_TOKEN_KEY = 'gts_admin_token';
const STORAGE_USER_KEY = 'gts_admin_user';

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface AuthResponse {
  user: AdminUser;
  token: string;
}

interface BackendLoginResponse {
  success: boolean;
  message?: string;
  data: {
    token: string;
    user: AdminUser;
  };
}

class AdminAuthService {
  /**
   * Authenticates administrator through backend API
   */
  async login({ email, password }: LoginCredentials): Promise<AuthResponse> {
    const normalizedEmail = email.trim().toLowerCase();

    try {
      const response = await apiClient.post<BackendLoginResponse>('/admin/auth/login', {
        email: normalizedEmail,
        password,
      });

      if (response?.data?.token) {
        const { user, token } = response.data;
        this._persist(user, token);
        return { user, token };
      }

      throw new Error(response?.message || 'Authentication failed. Please verify your credentials.');
    } catch (err: any) {
      if (err.statusCode === 400 || err.statusCode === 401) {
        throw new Error(err.message || 'Invalid administrator credentials.');
      }
      throw new Error(err.message || 'Unable to connect to authentication server. Please check backend status.');
    }
  }

  getCurrentUser(): AdminUser | null {
    if (typeof window === 'undefined') return null;
    try {
      const json = localStorage.getItem(STORAGE_USER_KEY);
      return json ? (JSON.parse(json) as AdminUser) : null;
    } catch {
      return null;
    }
  }

  getToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(STORAGE_TOKEN_KEY);
  }

  isAuthenticated(): boolean {
    return !!this.getToken() && !!this.getCurrentUser();
  }

  async logout(): Promise<void> {
    try {
      await apiClient.post('/admin/auth/logout', {});
    } catch {
      // Ignore network errors on logout
    } finally {
      this._clear();
    }
  }

  async updateProfile(updates: Partial<AdminUser>): Promise<AdminUser> {
    const current = this.getCurrentUser();
    if (!current) throw new Error('No active admin session.');

    try {
      if (updates.name) {
        await apiClient.put('/admin/auth/profile', { name: updates.name });
      }
    } catch (err: any) {
      console.warn('[AdminAuthService] Profile update warning:', err.message);
      throw err;
    }

    const updated = { ...current, ...updates };
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(updated));
    }
    return updated;
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await apiClient.post('/admin/auth/change-password', {
      currentPassword,
      newPassword,
    });
  }

  async getMe(): Promise<AdminUser> {
    const res = await apiClient.get<{ success: boolean; data: AdminUser }>('/admin/auth/me');
    if (res?.data) {
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(res.data));
      }
      return res.data;
    }
    throw new Error('Could not fetch user profile');
  }

  private _persist(user: AdminUser, token: string): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem(STORAGE_TOKEN_KEY, token);
    localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(user));
    document.cookie = `gts_admin_session=${token}; path=/; max-age=86400; SameSite=Lax`;
  }

  private _clear(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(STORAGE_TOKEN_KEY);
    localStorage.removeItem(STORAGE_USER_KEY);
    document.cookie = 'gts_admin_session=; path=/; max-age=0; SameSite=Lax';
  }
}

export const adminAuthService = new AdminAuthService();
