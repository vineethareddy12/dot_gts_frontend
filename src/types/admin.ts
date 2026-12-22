import { ReactNode } from 'react';

export type AdminRole = 'SUPER_ADMIN' | 'HR_MANAGER' | 'RECRUITER';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  avatarUrl?: string;
  lastLoginAt: string;
}

export interface DashboardMetrics {
  totalAdmins: number;
  activeAdmins: number;
  totalAuditLogs: number;
  recentLoginsCount: number;
}

export interface ActivityLogItem {
  id: string;
  action: string;
  actorName: string;
  actorRole: AdminRole;
  targetType: 'JOB' | 'APPLICATION' | 'OFFER' | 'SERVICE' | 'ENQUIRY' | 'EMPLOYEE' | 'ID_CARD';
  targetId: string;
  targetTitle: string;
  timestamp: string;
  details?: string;
}

export interface AdminNavItem {
  label: string;
  href: string;
  icon: string;
  badge?: string | number;
  badgeVariant?: 'primary' | 'success' | 'warning' | 'danger' | 'navy';
  phase?: number;
}

export interface AdminNavSection {
  title: string;
  items: AdminNavItem[];
}
