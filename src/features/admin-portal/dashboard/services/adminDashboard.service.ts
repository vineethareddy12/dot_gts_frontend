// ============================================================
// Admin Dashboard – Frontend Service
// File: src/features/admin-portal/dashboard/services/adminDashboard.service.ts
// ============================================================

import type { PageMeta } from '../../components/AdminPager';
import { DashboardMetrics, ActivityLogItem } from '@/types/admin';
import { apiClient } from '@/services/api/apiClient';

interface BackendStatsRes {
  success: boolean;
  data: DashboardMetrics;
}

interface BackendActivitiesRes {
  success: boolean;
  data: ActivityLogItem[];
  pagination: PageMeta;
}

class AdminDashboardService {
  async getMetrics(): Promise<DashboardMetrics> {
    try {
      const res = await apiClient.get<BackendStatsRes>('/admin/dashboard/stats');
      if (res?.data) return res.data;
    } catch (err: any) {
      console.warn('[DashboardService] Error fetching metrics:', err.message);
    }

    return {
      totalAdmins: 1,
      activeAdmins: 1,
      totalAuditLogs: 0,
      recentLoginsCount: 0,
    };
  }

  async getRecentActivities(page: number, kind: 'all' | 'logins' = 'all'): Promise<BackendActivitiesRes> {
    const query = new URLSearchParams({ page: String(page), pageSize: '10', kind });
    return apiClient.get<BackendActivitiesRes>('/admin/dashboard/recent-activity?' + query.toString(), { cache: 'no-store' });
  }
}
export const adminDashboardService = new AdminDashboardService();
