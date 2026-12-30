'use client';
import {useLiveRefresh} from '@/lib/liveData';

import React, { useState, useEffect } from 'react';
import RecruitmentOverview from './RecruitmentOverview';
import {
  Activity,
  RefreshCw,
  KeyRound,
  ArrowRight
} from 'lucide-react';
import { PageHeader, Card, Badge, Button, Skeleton, Modal, useToast } from '@/components/ui';
import { adminDashboardService as dashboardService } from '@/features/admin-portal/dashboard/services/adminDashboard.service';
import { AdminPager, emptyPage } from '../components/AdminPager';
import { DashboardMetrics, ActivityLogItem } from '@/types/admin';

export default function AdminDashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [activities, setActivities] = useState<ActivityLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activityLoading, setActivityLoading] = useState(true);
  const [activityError, setActivityError] = useState(false);
  const [activityPage, setActivityPage] = useState(1);
  const [activityMeta, setActivityMeta] = useState(emptyPage);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState(false);
  const [modalPage, setModalPage] = useState(1);
  const [modalMeta, setModalMeta] = useState(emptyPage);
  const [modalActivities, setModalActivities] = useState<ActivityLogItem[]>([]);
  const [revision, setRevision] = useState(0);
  const [selectedKpi, setSelectedKpi] = useState<string | null>(null);

  const toast = useToast();

  useEffect(() => {
    let current = true;
    setLoading(true);
    dashboardService.getMetrics().then((result) => {
      if (current) { setMetrics(result); setLoading(false); }
    }, () => { if (current) { setMetrics(null); setLoading(false); toast.error('Data Load Error', 'Could not fetch dashboard metrics.'); } });
    return () => { current = false; };
  }, [revision]);

  useEffect(() => {
    let current = true;
    setActivityLoading(true);
    setActivityError(false);
    dashboardService.getRecentActivities(activityPage).then((result) => {
      if (!current) return;
      const lastPage = Math.max(1, result.pagination.totalPages);
      if (activityPage > lastPage) { setActivityPage(lastPage); return; }
      setActivities(result.data); setActivityMeta(result.pagination); setActivityLoading(false);
    }, () => { if (current) { setActivityError(true); setActivityLoading(false); } });
    return () => { current = false; };
  }, [activityPage, revision]);

  useEffect(() => {
    if (selectedKpi !== 'events' && selectedKpi !== 'logins') return;
    let current = true;
    setModalLoading(true);
    setModalError(false);
    dashboardService.getRecentActivities(modalPage, selectedKpi === 'logins' ? 'logins' : 'all').then((result) => {
      if (!current) return;
      const lastPage = Math.max(1, result.pagination.totalPages);
      if (modalPage > lastPage) { setModalPage(lastPage); return; }
      setModalActivities(result.data); setModalMeta(result.pagination); setModalLoading(false);
    }, () => { if (current) { setModalError(true); setModalLoading(false); } });
    return () => { current = false; };
  }, [selectedKpi, modalPage, revision]);

  useLiveRefresh(async signal=>{const next=await dashboardService.getMetrics();if(!signal.aborted)setMetrics(next);},{enabled:!loading,key:String(revision)});
  useLiveRefresh(async signal=>{const next=await dashboardService.getRecentActivities(activityPage);if(signal.aborted)return;const last=Math.max(1,next.pagination.totalPages);if(activityPage>last){setActivityPage(last);return;}setActivities(next.data);setActivityMeta(next.pagination);setActivityError(false);},{enabled:!activityLoading,key:activityPage+':'+revision});
  useLiveRefresh(async signal=>{const next=await dashboardService.getRecentActivities(modalPage,selectedKpi==='logins'?'logins':'all');if(signal.aborted)return;if(modalPage>Math.max(1,next.pagination.totalPages)){setModalPage(Math.max(1,next.pagination.totalPages));return;}setModalActivities(next.data);setModalMeta(next.pagination);setModalError(false);},{enabled:!modalLoading&&(selectedKpi==='events'||selectedKpi==='logins'),key:selectedKpi+':'+modalPage+':'+revision});
  const kpiCards = [
    {
      id: 'events',
      label: 'Total Events',
      value: metrics?.totalAuditLogs,
      sub: 'Recorded activity',
      icon: Activity,
      color: 'text-sky-600 bg-sky-50',
    },
    {
      id: 'logins',
      label: 'Sign-In Records',
      value: metrics?.recentLoginsCount,
      sub: 'Successful logins',
      icon: KeyRound,
      color: 'text-amber-600 bg-amber-50',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Top Page Header */}
      <PageHeader
        title="Recruitment Dashboard"
        subtitle="Recruitment performance, active work and audit activity."
        breadcrumbs={[
          { label: 'Admin' },
          { label: 'Dashboard' },
        ]}
        actions={
          <Button
            size="sm"
            variant="outline"
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
            onClick={() => setRevision((value) => value + 1)}
            disabled={loading}
          >
            Refresh
          </Button>
        }
      />

      <RecruitmentOverview revision={revision}/>
      {/* Interactive KPI Cards Grid */}
      <section className="space-y-2.5"><div><h2 className="text-[17px] font-bold text-slate-900">System activity</h2><p className="mt-0.5 text-xs text-slate-500">Audit records and recent administrator sign-ins.</p></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {kpiCards.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div
                key={kpi.id}
                onClick={() => { setModalPage(1); setModalActivities([]); setModalMeta(emptyPage); setSelectedKpi(kpi.id); }}
                className="cursor-pointer group"
                role="button"
                tabIndex={0}
                onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setModalPage(1);setModalActivities([]);setModalMeta(emptyPage);setSelectedKpi(kpi.id);}}}
                aria-label={`View details for ${kpi.label}`}
              >
                <Card
                  padding="md"
                  hover={true}
                  className="flex flex-col justify-between transition-all group-hover:border-primary/50 group-hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-xs font-semibold text-brandText-secondary uppercase tracking-wider">
                        {kpi.label}
                      </span>
                      <div className="text-2xl sm:text-3xl font-extrabold text-brandText-primary mt-1">
                        {loading ? <Skeleton className="h-8 w-16" /> : kpi.value ?? '—'}
                      </div>
                    </div>
                    <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${kpi.color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-brandBorder/60 text-xs text-slate-400 font-medium flex items-center justify-between">
                    <span>{kpi.sub}</span>
                    <span className="text-[11px] text-primary font-semibold flex items-center gap-1">
                      View <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </Card>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent Activity Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-bold text-brandText-primary">
            Recent Activity
          </h2>
          <Badge variant="navy" size="sm">Activity Log · IST</Badge>
        </div>

        <Card padding="none" className="divide-y divide-brandBorder overflow-hidden">
          {activityLoading ? (
            <div className="p-6 space-y-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : activityError ? (
            <p role="alert" className="p-6 text-sm text-red-700">Couldn’t load recent activity.</p>
          ) : activities.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              No recent activity recorded.
            </div>
          ) : (
            activities.map((act) => (
              <div key={act.id} className="p-3 sm:p-4 flex items-start gap-3 hover:bg-slate-50/80 transition-colors">
                <div className="w-8 h-8 rounded-full bg-softblue-100 text-primary flex items-center justify-center shrink-0 mt-0.5 font-bold text-xs">
                  {act.actorName ? act.actorName.charAt(0).toUpperCase() : 'A'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <p className="text-xs sm:text-sm font-bold text-brandText-primary truncate">
                      {act.targetTitle}
                    </p>
                    <span className="text-[11px] text-slate-400">
                      {new Date(act.timestamp).toLocaleString('en-IN', { dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata' })}
                    </span>
                  </div>
                  {act.details && (
                    <p className="text-xs text-brandText-secondary mt-0.5 leading-relaxed">
                      {act.details}
                    </p>
                  )}
                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant="navy" size="sm">{act.actorRole}</Badge>
                    <span className="text-[10px] text-slate-400">By {act.actorName}</span>
                  </div>
                </div>
              </div>
            ))
          )}
          {!activityError && <AdminPager data={activityMeta} loading={activityLoading} label="activity records" onPage={setActivityPage} />}
        </Card>
      </div>

      {/* Interactive Detail Modal for KPI Cards */}
      <Modal
        open={!!selectedKpi}
        onClose={() => setSelectedKpi(null)}
        title={
          selectedKpi === 'events'
            ? 'Recorded Audit Events'
            : 'Sign-In Records'
        }
        description={
          selectedKpi === 'events'
            ? 'Chronological list of all recorded system activities.'
            : 'Recent verified login attempts and timestamp records.'
        }
        size="md"
      >
        <div className="space-y-4">
          {(selectedKpi === 'events' || selectedKpi === 'logins') && (<>
            <div className="space-y-2 max-h-64 overflow-y-auto divide-y divide-brandBorder">
              {modalLoading && <p role="status">Loading records…</p>}
              {modalError && <p role="alert">Couldn’t load records.</p>}
              {!modalLoading && !modalError && modalActivities.map((act) => (
                  <div key={act.id} className="pt-2 pb-2 flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-brandText-primary">{act.details || act.targetTitle}</p>
                      <p className="text-[10px] text-slate-400">{act.actorName} ({act.actorRole})</p>
                    </div>
                    <span className="text-[10px] text-slate-400 shrink-0">
                      {new Date(act.timestamp).toLocaleString('en-IN', { dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata' })}
                    </span>
                  </div>
                ))}
              {!modalLoading && !modalError && modalActivities.length === 0 && (
                <p className="text-xs text-slate-400 py-4 text-center">No records found.</p>
              )}
            </div>
            {!modalError && <AdminPager data={modalMeta} loading={modalLoading} label="audit records" onPage={setModalPage} />}
          </>)}

          <div className="pt-2 flex justify-end">
            <Button size="sm" variant="outline" onClick={() => setSelectedKpi(null)}>
              Close
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
