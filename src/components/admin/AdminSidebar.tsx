'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  UserPlus,
  FileSpreadsheet,
  Contact2,
  Briefcase,
  UserCheck,
  GitPullRequest,
  CalendarDays,
  FileBadge,
  Mail,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Building2,
  ExternalLink,
  Sparkles,
} from 'lucide-react';
import Logo from '@/components/common/Logo';
import { useAdminAuth } from '@/features/admin-portal/auth/context/AdminAuthContext';
import { Badge } from '@/components/ui';

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  badgeVariant?: 'primary' | 'success' | 'warning' | 'danger' | 'navy';
  isNextPhase?: boolean;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

export interface AdminSidebarProps {
  isMobileOpen?: boolean;
  onMobileClose?: () => void;
}

export function AdminSidebar({ isMobileOpen = false, onMobileClose }: AdminSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const { user, logout } = useAdminAuth();

  const navSections: NavSection[] = [
    {
      title: 'Command Center',
      items: [
        { label: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
      ],
    },
    {
      title: 'Workforce & ID Cards',
      items: [
        { 
          label: 'Employee Directory', 
          href: '/admin/employees', 
          icon: Users,
        },
        { 
          label: 'Add Employee', 
          href: '/admin/employees/create', 
          icon: UserPlus,
        },
        { 
          label: 'Bulk Import (Excel/ZIP)', 
          href: '/admin/employees/import', 
          icon: FileSpreadsheet,
          badge: 'Batch',
          badgeVariant: 'navy',
        },
        { 
          label: 'Digital ID Cards', 
          href: '/admin/employees/id-cards', 
          icon: Contact2,
          badge: 'QR Code',
          badgeVariant: 'success',
        },
        { 
          label: 'Departments', 
          href: '/admin/employees/departments', 
          icon: Building2,
        },
      ],
    },
    {
      title: 'Recruitment & Operations',
      items: [
        { label: 'Job Postings', href: '/admin/jobs', icon: Briefcase },
        { label: 'Applicant Directory', href: '/admin/applicants', icon: UserCheck },
        { label: 'Applications Pipeline', href: '/admin/applications', icon: GitPullRequest },
        { label: 'Interview Schedules', href: '/admin/interviews', icon: CalendarDays },
        { label: 'Offer Letters', href: '/admin/offers', icon: FileBadge },
      ],
    },
    {
      title: 'Communications & Audit',
      items: [
        { label: 'Contact Enquiries', href: '/admin/enquiries', icon: Mail, badge: '5 New', badgeVariant: 'warning' },
        { label: 'Activity Logs', href: '/admin/activity-logs', icon: ShieldCheck },
      ],
    },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-navy-950/80 backdrop-blur-sm lg:hidden transition-opacity"
          onClick={onMobileClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`
          fixed top-0 bottom-0 left-0 z-40 bg-navy-950 text-white border-r border-slate-800
          transition-all duration-300 flex flex-col justify-between
          ${collapsed ? 'w-20' : 'w-64'}
          ${isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        {/* Sidebar Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800/80 shrink-0 bg-navy-900/40">
          {!collapsed ? (
            <div className="flex items-center gap-3">
              <div className="bg-white px-2 py-0.5 rounded-lg shadow-sm">
                <Logo asLink={false} size="sm" />
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-mono font-bold text-white tracking-wider">
                  ADMIN CONSOLE
                </span>
                <span className="text-[10px] text-cyan-accent font-semibold">
                  v1.2 Enterprise
                </span>
              </div>
            </div>
          ) : (
            <div className="mx-auto bg-white p-1 rounded-lg">
              <Logo asLink={false} size="sm" />
            </div>
          )}

          {/* Desktop Collapse Toggle */}
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation Menu List */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {navSections.map((section, sIdx) => (
            <div key={sIdx} className="space-y-1">
              {!collapsed && (
                <div className="px-3 pb-1.5 flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 font-mono">
                    {section.title}
                  </span>
                </div>
              )}

              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onMobileClose}
                    title={collapsed ? item.label : undefined}
                    className={`
                      group relative flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold transition-all duration-150
                      ${isActive 
                        ? 'bg-primary text-white shadow-glow' 
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                      }
                      ${collapsed ? 'justify-center px-0' : ''}
                    `}
                  >
                    <Icon className={`w-4 h-4 shrink-0 transition-transform ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-cyan-accent group-hover:scale-110'}`} />

                    {!collapsed && (
                      <span className="truncate flex-1">
                        {item.label}
                      </span>
                    )}

                    {!collapsed && item.badge && (
                      <Badge 
                        variant={item.badgeVariant || 'primary'} 
                        size="sm"
                        className="py-0 px-1.5 text-[9px] font-bold uppercase tracking-wider"
                      >
                        {item.badge}
                      </Badge>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </div>

        {/* Sidebar Footer & User Profile */}
        <div className="p-3 border-t border-slate-800/80 bg-navy-900/60 shrink-0">
          {!collapsed ? (
            <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-900/80 border border-slate-800">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center text-primary font-extrabold text-xs shrink-0">
                  {user?.name ? user.name.charAt(0) : 'A'}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate leading-tight">
                    {user?.name || 'Administrator'}
                  </p>
                  <p className="text-[10px] text-cyan-accent font-mono truncate">
                    {user?.role || 'SUPER_ADMIN'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={logout}
                title="Sign out of console"
                className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={logout}
              title="Sign Out"
              className="w-full flex items-center justify-center p-2 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-xl transition-colors"
            >
              <LogOut className="w-5 h-5" />
            </button>
          )}

          {!collapsed && (
            <div className="mt-2 text-center">
              <Link
                href="/"
                target="_blank"
                className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-cyan-accent transition-colors"
              >
                <span>View Public Site</span>
                <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
