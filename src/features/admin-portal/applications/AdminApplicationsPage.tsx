'use client';
import {useLiveRefresh} from '@/lib/liveData';
import { offerStateLabel } from '@/features/applicant-portal/applications/OfferSummary';
import { onboardingLabel } from '@/features/applicant-portal/applications/OnboardingSummary';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ClipboardList, RefreshCw, Search } from 'lucide-react';
import { Button, Card, PageHeader } from '@/components/ui';
import { ApiError } from '@/services/api/apiClient';
import { useAdminAuth } from '../auth/context/AdminAuthContext';
import { AdminPager, emptyPage } from '../components/AdminPager';
import { adminJobs, type AdminJobSummary } from '../jobs/adminJobs.service';
import {
  adminApplications, applicationStatuses, statusLabels, recruitmentStages, type RecruitmentStage,
  type ApplicationDetail, type ApplicationStatus, type ApplicationSummary,
} from './adminApplications.service';
import ApplicationReview from './ApplicationReview';
import BulkInterviewPanel from './BulkInterviewPanel';
import {interviewLabel} from '@/features/applicant-portal/applications/RecruitmentTimeline';
import { ApplicationBadge, formatApplicationDate } from './applicationPresentation';

const roles = ['SUPER_ADMIN', 'HR_MANAGER', 'RECRUITER'];
const inputClass = 'w-full min-w-0 rounded-xl border border-brandBorder bg-white px-3 py-2 text-sm text-brandText-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

type JobChoice = Pick<AdminJobSummary, 'id' | 'title'>;

function ApplicationJobFilter({ value, onChange }: { value: JobChoice | null; onChange: (value: JobChoice | null) => void }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [epoch, setEpoch] = useState(0);
  const [rows, setRows] = useState<JobChoice[]>([]);
  const [meta, setMeta] = useState(emptyPage);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!open) return;
    let current = true;
    setLoading(true);
    setError(false);
    const timer = window.setTimeout(async () => {
      try {
        const result = await adminJobs.list(page, { q: search });
        if (!current) return;
        const last = Math.max(1, result.pagination.totalPages);
        if (page > last) { setPage(last); return; }
        setRows(result.data.map(({ id, title }) => ({ id, title })));
        setMeta(result.pagination);
        setLoaded(true);
        setLoading(false);
      } catch {
        if (!current) return;
        setError(true);
        setLoading(false);
      }
    }, 180);
    return () => { current = false; window.clearTimeout(timer); };
  }, [open, search, page, epoch]);

  return <div className="min-w-0 space-y-1 text-sm font-semibold">
    <span>Job</span>
    <div className="flex min-w-0 items-center gap-2">
      <button type="button" className={inputClass + ' truncate text-left'} aria-expanded={open} aria-controls="application-job-choices"
        aria-label={value ? 'Filter by job: ' + value.title : 'Filter by job: All jobs'}
        onClick={() => setOpen(!open)}>{value?.title || 'All jobs'}</button>
      {value && <Button variant="ghost" size="sm" onClick={() => onChange(null)}>Clear</Button>}
    </div>
    {open && <div id="application-job-choices" className="space-y-2 rounded-xl border border-brandBorder bg-slate-50 p-2">
      <label className="block text-xs">Find a job
        <input type="search" maxLength={150} value={search} className={inputClass}
          onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
      </label>
      {error && <p role="alert" className="text-xs text-red-700">Jobs couldn’t load. <button type="button" className="underline" onClick={() => setEpoch((value) => value + 1)}>Retry</button></p>}
      {loading && !loaded && <p role="status" className="text-xs text-slate-500">Loading jobs…</p>}
      {!loading && !error && loaded && !rows.length && <p className="text-xs text-slate-500">No matching jobs.</p>}
      {rows.length > 0 && <ul aria-busy={loading} className="max-h-44 space-y-1 overflow-auto">
        {rows.map((row) => <li key={row.id}>
          <button type="button" className="w-full break-words rounded-md p-1.5 text-left text-xs hover:bg-blue-50 disabled:opacity-50"
            disabled={loading || error} onClick={() => { onChange(row); setOpen(false); }}><span>{row.title}</span></button>
        </li>)}
      </ul>}
      {loaded && meta.totalPages > 1 && <AdminPager data={meta} label="jobs" loading={loading || error} onPage={setPage} />}
    </div>}
  </div>;
}

export default function AdminApplicationsPage() {
  const { user, isAuthenticated, isLoading } = useAdminAuth();
  if (isLoading) return <p role="status">Loading administrator session…</p>;
  if (!isAuthenticated || !user) return <p>Sign in as an administrator to review applications.</p>;
  if (!roles.includes(user.role)) return <p>You don’t have access to recruitment applications.</p>;
  return <ApplicationsWorkspace key={user.id} />;
}

function ApplicationsWorkspace() {
  const [rows, setRows] = useState<ApplicationSummary[]>([]);
  const [pagination, setPagination] = useState(emptyPage);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<ApplicationStatus | ''>('');
  const [stage,setStage]=useState<RecruitmentStage|''>('');
  const [job, setJob] = useState<JobChoice | null>(null);
  const [selectedId, setSelectedId] = useState('');
  const [bulk,setBulk]=useState<string[]>([]);
  const [bulkNotice,setBulkNotice]=useState('');
  const [revision, setRevision] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [pending, setPending] = useState(true);
  const [failed, setFailed] = useState(false);
  const requestNumber = useRef(0);
  const listHeading = useRef<HTMLHeadingElement>(null);
  const jobId = job?.id;
  useEffect(()=>{setBulk([]);setBulkNotice('');},[jobId,search,status,stage,page]);
  const eligible=(row:ApplicationSummary)=>Boolean(jobId&&row.jobId===jobId&&row.status==='SHORTLISTED'&&row.recruitmentOutcome==='IN_PROGRESS'&&row.interviewPosition&&!row.interviewState);
  useEffect(()=>{
    const params=new URLSearchParams(window.location.search);
    const statusParam=params.get('status');const stageParam=params.get('stage');
    const requested=params.get('applicationId');if(requested&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requested))setSelectedId(requested);
    if(statusParam&&applicationStatuses.includes(statusParam as ApplicationStatus))setStatus(statusParam as ApplicationStatus);
    if(stageParam&&Object.hasOwn(recruitmentStages,stageParam))setStage(stageParam as RecruitmentStage);
    const id=params.get('jobId');
    if(!id)return;
    let active=true;adminJobs.get(id).then(j=>{if(active){setJob({id:j.id,title:j.title});setPage(1);}},()=>{});
    return()=>{active=false;};
  },[]);
  const refresh = useCallback(() => {
    requestNumber.current += 1;
    setRevision((revision) => revision + 1);
  }, []);

  useEffect(() => {
    const request = ++requestNumber.current;
    const controller = new AbortController();
    setPending(true);
    setFailed(false);
    const timer = window.setTimeout(async () => {
      try {
        const result = await adminApplications.list({ search, status, stage, jobId, page }, controller.signal);
        if (controller.signal.aborted || requestNumber.current !== request) return;
        const last = Math.max(1, result.pagination.totalPages);
        if (page > last) { setPage(last); return; }
        setRows(result.data);
        setPagination(result.pagination);
        setLoaded(true);
        setPending(false);
      } catch (error) {
        if (controller.signal.aborted || requestNumber.current !== request) return;
        if (error instanceof ApiError && (error.statusCode === 401 || error.statusCode === 403)) {
          setRows([]);
          setPagination(emptyPage);
          setLoaded(false);
          setSelectedId('');
        }
        setFailed(true);
        setPending(false);
      }
    }, 220);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [search, status, stage, jobId, page, revision]);

  useLiveRefresh(async signal=>{const r=await adminApplications.list({search,status,stage,jobId,page},signal);if(signal.aborted)return;if(page>Math.max(1,r.pagination.totalPages)){setPage(Math.max(1,r.pagination.totalPages));return;}setRows(r.data);setPagination(r.pagination);setLoaded(true);setFailed(false);},{enabled:!pending&&!bulk.length,key:JSON.stringify([search,status,stage,jobId,page,revision])});
  const syncStatus = useCallback(({ id, status, updatedAt, interviewStage, interviewPosition, interviewState, recruitmentOutcome, offerState, onboardingState }: ApplicationDetail) => {
    refresh();
    setRows((rows) => rows.map((row) => row.id === id ? { ...row, status, updatedAt, interviewStage, interviewPosition, interviewState, recruitmentOutcome, offerState, onboardingState } : row));
  }, [refresh]);
  const closeDetail = useCallback(() => {
    setSelectedId('');
    window.requestAnimationFrame(() => listHeading.current?.focus());
  }, []);

  const filtersActive = Boolean(search.trim() || status || stage || job);
  return <div className="space-y-4">
    <PageHeader title="Applications" subtitle="Review applications as submitted and record hiring decisions."
      breadcrumbs={[{ label: 'Admin', href: '/admin/dashboard' }, { label: 'Applications' }]}
      actions={<Button type="button" variant="outline" size="sm" loading={pending} onClick={refresh}
        leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}>Refresh</Button>} />
    <div className="space-y-4">
      <Card padding="none" className="overflow-hidden">
        <section aria-label="Applicant submissions">
          <div className="border-b border-brandBorder px-4 py-3 flex flex-wrap items-center justify-between gap-2"><div>
            <h2 ref={listHeading} tabIndex={-1} className="text-base font-bold outline-none">Submitted applications</h2>
            <p className="mt-1 text-sm text-slate-600">Review a candidate’s submission, then move it through the review stages.</p></div><span className="text-xs font-semibold rounded-full bg-blue-50 text-blue-800 px-3 py-1">{pending?'Loading…':pagination.total+' matching applications'}</span>
          </div>
          <div className="grid gap-3 border-b border-brandBorder bg-slate-50/50 p-4 md:grid-cols-2 xl:grid-cols-4">
            <label className="space-y-1 text-sm font-semibold">
              <span>Search</span>
              <span className="relative block">
                <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <input type="search" value={search} maxLength={100} className={inputClass + ' pl-9'}
                  placeholder="Name, email, reference or job" onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
              </span>
            </label>
            <label className="space-y-1 text-sm font-semibold">
              <span>Status</span>
              <select className={inputClass} value={status} onChange={(event) => { setStatus(event.target.value as ApplicationStatus | ''); setPage(1); }}>
                <option value="">All statuses</option>
                {applicationStatuses.map((value) => <option key={value} value={value}>{statusLabels[value]}</option>)}
              </select>
            </label>
            <label className="space-y-1 text-sm font-semibold"><span>Recruitment stage</span><select className={inputClass} value={stage} onChange={e=>{setStage(e.target.value as RecruitmentStage|'');setPage(1);}}><option value="">All recruitment stages</option>{Object.entries(recruitmentStages).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
            <ApplicationJobFilter value={job} onChange={(value) => { setJob(value); setPage(1); }} />
          </div>
          {filtersActive && <div className="flex justify-end border-b border-brandBorder px-5 py-2">
            <Button size="sm" variant="ghost" onClick={() => { setJob(null); setStatus(''); setStage(''); setSearch(''); setPage(1); }}>Clear filters</Button>
          </div>}
          {bulkNotice&&<p role="status" className="bg-emerald-50 p-3 text-sm text-emerald-800">{bulkNotice}</p>}
          {jobId&&rows.some(r=>bulk.includes(r.id)&&eligible(r))&&<BulkInterviewPanel key={bulk.join(',')} jobId={jobId} rows={rows.filter(r=>bulk.includes(r.id)&&eligible(r))} onDone={()=>{setBulk([]);setBulkNotice('Interviews scheduled. Candidate portal notifications are available.');refresh();}}/>}
          {failed && <div role="alert" className="border-b border-rose-100 bg-rose-50 px-5 py-3 text-sm text-rose-800">
            {loaded ? 'Couldn’t refresh. Previously loaded applications are still shown.' : 'Couldn’t load applications.'}
            {' '}<button type="button" className="font-semibold underline" onClick={refresh}>Try again</button>
          </div>}
          {!loaded && pending && <p role="status" className="p-8 text-center text-sm text-slate-600">Loading applications…</p>}
          {loaded && !rows.length && !failed && !pending && <div className="flex flex-col items-center gap-2 px-5 py-9 text-center">
            <ClipboardList aria-hidden="true" className="h-7 w-7 text-slate-500" />
            <h3 className="text-sm font-bold">{filtersActive ? 'No matching applications' : 'No applications yet'}</h3>
            <p className="text-sm text-slate-600">{filtersActive ? 'Try another search or clear your filters.' : 'New candidate submissions will appear here.'}</p>
          </div>}
          {rows.length > 0 && <div className="overflow-x-auto" aria-busy={pending}>
            <table className="w-full text-left text-sm">
              <thead className="hidden bg-slate-50 text-slate-600 md:table-header-group"><tr>
                <th scope="col" className="p-3">Applicant</th><th scope="col" className="p-3">Job</th>
                <th scope="col" className="p-3">Status</th><th scope="col" className="p-3">Submitted (IST)</th>
                <th scope="col" className="p-3">Action</th>
              </tr></thead>
              <tbody className="divide-y divide-brandBorder">{rows.map((row) => <tr key={row.id}
                className={'grid min-w-0 grid-cols-2 gap-x-2 px-3 py-2 md:table-row md:p-0 ' + (selectedId === row.id ? 'bg-blue-50/50' : '')}>
                <td className="col-span-2 min-w-0 p-2 md:p-3">
                  {eligible(row)&&<label className="mb-2 flex items-center gap-2 text-xs font-semibold text-blue-800"><input type="checkbox" checked={bulk.includes(row.id)} onChange={e=>setBulk(old=>e.target.checked?[...old,row.id]:old.filter(id=>id!==row.id))}/> Select for bulk scheduling</label>}<p className="break-words font-bold">{row.fullName}</p>
                  <p className="break-all text-xs text-slate-600">{row.email}</p>
                  <p className="break-words text-xs text-slate-500">{row.reference}</p>
                </td>
                <td className="min-w-0 break-words p-2 md:p-3">{row.jobTitle}</td>
                <td className="min-w-0 p-2 md:p-3"><ApplicationBadge status={row.status} />{row.interviewStage&&<p className="mt-1 break-words text-xs text-blue-800">{row.recruitmentOutcome&&row.recruitmentOutcome!=='IN_PROGRESS'?interviewLabel(row.recruitmentOutcome):row.interviewStage+' · '+interviewLabel(row.interviewState||'READY_TO_SCHEDULE')}</p>}{row.offerState&&<p className="mt-1 text-xs font-semibold text-emerald-800">{offerStateLabel(row.offerState)}</p>}{row.onboardingState&&<p className="mt-1 text-xs font-semibold text-blue-800">{onboardingLabel(row.onboardingState)}</p>}</td>
                <td className="min-w-0 p-2 text-xs text-slate-600 md:p-3">{formatApplicationDate(row.submittedAt)}</td>
                <td className="p-2 md:p-3">
                  <Button type="button" size="sm" variant="outline" aria-label={'Review application ' + row.reference}
                    aria-expanded={selectedId === row.id} onClick={() => setSelectedId(row.id)}>Review</Button>
                </td>
              </tr>)}</tbody>
            </table>
          </div>}
          {loaded && <AdminPager data={pagination} label="applications" loading={pending || failed} onPage={setPage} />}
        </section>
      </Card>
      {selectedId && <ApplicationReview key={selectedId} id={selectedId} onClose={closeDetail} onStatusChange={syncStatus} />}
    </div>
  </div>;
}
