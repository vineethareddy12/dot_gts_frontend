'use client';
import {useLiveRefresh} from '@/lib/liveData';

import React, { useEffect, useState, type FormEvent, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PageHeader } from '@/components/ui';
import JobPipelineEditor from './JobPipelineEditor';
import { ArrowUpRight, Briefcase, CheckCircle2, Clock3, FileText, MapPin, Plus, Search } from 'lucide-react';
import { DepartmentSelect } from '../employees/components/DepartmentSelect';
import { AdminPager, emptyPage } from '../components/AdminPager';
import { adminJobs, type AdminJob, type AdminJobSummary, type JobStatusCounts, type JobFields } from './adminJobs.service';
import { documentLabels, noAdditionalRequirements, mandatoryProfileFields, profileRequirementLabels, supportingDocumentKinds } from '@/features/applicant-portal/applications/applicationRequirements';
import { useAdminAuth } from '@/features/admin-portal/auth/context/AdminAuthContext';

type Editor = Omit<JobFields, 'deadline' | 'salaryRange' | 'openings' | 'responsibilities' | 'qualifications' | 'technicalSkills'> & {
  deadline: string;
  salaryRange: string;
  openings: string;
  responsibilities: string;
  qualifications: string;
  technicalSkills: string;
};

const blank = (): Editor => ({
  title: '', department: '', employmentType: 'Full-time', location: '',
  workMode: 'Hybrid', experience: '', openings: '1', salaryRange: '',
  deadline: '', isFeatured: false, summary: '', responsibilities: '',
  qualifications: '', technicalSkills: '', applicationRequirements: noAdditionalRequirements(),
});
const toEditor = (job: AdminJob): Editor => ({
  title: job.title, department: job.department, employmentType: job.employmentType,
  location: job.location, workMode: job.workMode, experience: job.experience,
  openings: String(job.openings), salaryRange: job.salaryRange ?? '', deadline: job.deadline ?? '',
  isFeatured: job.isFeatured, summary: job.summary, responsibilities: job.responsibilities.join('\n'),
  qualifications: job.qualifications.join('\n'), technicalSkills: job.technicalSkills.join('\n'),
  applicationRequirements: job.applicationRequirements ?? noAdditionalRequirements(),
});
const lines = (value: string) => value.split(/\r?\n/).map((text) => text.trim()).filter(Boolean);
const toFields = (editor: Editor): JobFields => ({
  ...editor, applicationRequirements:{...editor.applicationRequirements,profileFields:mandatoryProfileFields}, openings: Number(editor.openings), salaryRange: editor.salaryRange.trim() || null,
  deadline: editor.deadline || null, responsibilities: lines(editor.responsibilities),
  qualifications: lines(editor.qualifications), technicalSkills: lines(editor.technicalSkills),
});
const displayStatus = (job: AdminJobSummary) => job.isExpired ? 'Expired' : job.status === 'open'
  ? 'Published' : job.status === 'draft' ? 'Draft' : 'Closed';

const statusStyles: Record<string, string> = {
  Published: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  Draft: 'bg-amber-50 text-amber-900 ring-amber-200',
  Expired: 'bg-rose-50 text-rose-800 ring-rose-200',
  Closed: 'bg-slate-100 text-slate-700 ring-slate-200',
};
const filters = [
  { name: 'All', label: 'All postings', icon: Briefcase, tone: 'bg-blue-50 text-blue-700' },
  { name: 'Draft', label: 'Drafts', icon: FileText, tone: 'bg-amber-50 text-amber-800' },
  { name: 'Published', label: 'Published', icon: CheckCircle2, tone: 'bg-emerald-50 text-emerald-800' },
  { name: 'Expired', label: 'Expired', icon: Clock3, tone: 'bg-rose-50 text-rose-800' },
  { name: 'Closed', label: 'Closed', icon: Clock3, tone: 'bg-slate-100 text-slate-700' },
];
const inputClass = 'block w-full rounded-xl border border-brandBorder bg-white px-3 py-2 text-sm text-navy-950 focus:ring-2 focus:ring-primary';
const outline = 'rounded-xl border border-brandBorder bg-white px-4 py-2 text-sm font-semibold text-navy-950 hover:border-primary disabled:opacity-50';
const primary = 'rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50';

export default function AdminJobsPage({ view = 'list', jobId, returnStatus, saved }: {
  view?: 'list' | 'new' | 'edit' | 'preview'; jobId?: string; returnStatus?: string; saved?: string;
} = {}) {
  const router = useRouter();
  const isList = view === 'list';
  const isEditor = view === 'new' || view === 'edit';
  const validReturn = ['draft','published','closed','expired'].includes(returnStatus ?? '') ? returnStatus : '';
  const listHref = '/admin/jobs' + (validReturn ? '?status=' + validReturn : '');
  const detailHref = (id: string, action: 'edit' | 'preview', message?: string) => {
    const query = new URLSearchParams();
    const status = isList && filter !== 'All' ? filter.toLowerCase() : validReturn;
    if (status) query.set('returnStatus', status);
    if (message) query.set('saved', message);
    return '/admin/jobs/' + encodeURIComponent(id) + '/' + action + (query.size ? '?' + query.toString() : '');
  };
  const { isAuthenticated, isLoading } = useAdminAuth();
  const [jobs, setJobs] = useState<AdminJobSummary[]>([]);
  const [listState, setListState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(emptyPage);
  const [counts, setCounts] = useState<JobStatusCounts>({ all: 0, draft: 0, published: 0, expired: 0, closed: 0 });
  const [suggestions, setSuggestions] = useState<{ departments: string[]; locations: string[] }>({ departments: [], locations: [] });
  const [refreshCount, setRefreshCount] = useState(0);
  const [filter, setFilter] = useState('All');
  useEffect(()=>{const requested=new URLSearchParams(window.location.search).get('status');const match=['Draft','Published','Expired','Closed'].find(s=>s.toLowerCase()===requested);if(match){setFilter(match);setPage(1);}},[]);
  const [search, setSearch] = useState('');
  const [facets, setFacets] = useState({ department: '', employment: '', mode: '', location: '', featured: '' });
  const listHeading = useRef<HTMLHeadingElement>(null);
  const previewHeading = useRef<HTMLHeadingElement>(null);
  const [detailLoading, setDetailLoading] = useState(Boolean(jobId));
  const [detailRevision, setDetailRevision] = useState(0);
  const [active, setActive] = useState<AdminJob | null>(null);
  const [editor, setEditor] = useState<Editor>(blank);
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState('');
  const [notice, setNotice] = useState(saved === 'draft' ? 'Draft saved. It is not visible on Careers.' : saved === 'changes' ? 'Changes saved.' : '');

  useEffect(() => {
    if (!isAuthenticated || !isList) return;
    let current = true;
    setListState('loading');
    const timer = window.setTimeout(() => {
      adminJobs.list(page, {
        q: search, status: filter === 'All' ? '' : filter.toLowerCase(),
        department: facets.department, employmentType: facets.employment,
        workMode: facets.mode, location: facets.location,
        featured: facets.featured === '' ? '' : String(facets.featured === 'yes'),
      }).then((result) => {
        if (!current) return;
        const lastPage = Math.max(1, result.pagination.totalPages);
        if (page > lastPage) {
          setPage(lastPage);
          return;
        }
        setJobs(result.data);
        setPagination(result.pagination);
        setCounts(result.statusCounts);
        setSuggestions(result.facets);
        setListState('ready');
      }, () => { if (current) { setJobs([]); setListState('error'); } });
    }, 200);
    return () => { current = false; window.clearTimeout(timer); };
  }, [isAuthenticated, isList, refreshCount, page, filter, search, facets]);

  useEffect(() => {
    if (!isAuthenticated || !jobId || isList) return;
    let current = true;
    setDetailLoading(true);
    setAlert('');
    adminJobs.get(jobId).then(data => {
      if (current) { setActive(data); setEditor(toEditor(data)); setDetailLoading(false); }
    }, err => {
      if (current) { setActive(null); setDetailLoading(false); setAlert(err instanceof Error ? err.message : 'Could not open the vacancy.'); }
    });
    return () => { current = false; };
  }, [isAuthenticated, jobId, isList, detailRevision]);

  useEffect(() => {
    if (view === 'preview' && active) previewHeading.current?.focus({preventScroll:true});
  }, [view, active?.id]);

  useLiveRefresh(async signal=>{const r=await adminJobs.list(page,{q:search,status:filter==='All'?'':filter.toLowerCase(),department:facets.department,employmentType:facets.employment,workMode:facets.mode,location:facets.location,featured:facets.featured===''?'':String(facets.featured==='yes')});if(signal.aborted)return;if(page>Math.max(1,r.pagination.totalPages)){setPage(Math.max(1,r.pagination.totalPages));return;}setJobs(r.data);setPagination(r.pagination);setCounts(r.statusCounts);setSuggestions(r.facets);setListState('ready');},{enabled:isAuthenticated&&isList&&listState!=='loading',key:JSON.stringify([page,filter,search,facets,refreshCount])});
  useLiveRefresh(async signal=>{if(!jobId)return;const r=await adminJobs.get(jobId);if(!signal.aborted)setActive(r);},{enabled:isAuthenticated&&view==='preview'&&!detailLoading&&!busy,key:jobId+':'+detailRevision,pauseOnInput:true});
  if (isLoading) return <p role="status">Loading administrator session…</p>;
  if (!isAuthenticated) return <p>Sign in as an administrator to manage job postings.</p>;

  const clearFilters = () => {
    setSearch(''); setFilter('All'); setPage(1);
    setFacets({ department: '', employment: '', mode: '', location: '', featured: '' });
  };
  const setStatusFilter = (value: string) => { setFilter(value); setPage(1); };
  const setFacet = (key: keyof typeof facets, value: string) => {
    setFacets((previous) => ({ ...previous, [key]: value }));
    setPage(1);
  };
  const backToList = () => router.push(listHref);
  const setField = <K extends keyof Editor>(key: K, value: Editor[K]) =>
    setEditor((previous) => ({ ...previous, [key]: value }));
  const resetFeedback = () => { setAlert(''); setNotice(''); };
  const newDraft = () => router.push('/admin/jobs/new' + (filter !== 'All' ? '?returnStatus=' + filter.toLowerCase() : ''));
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || (view === 'edit' && !active)) return;
    resetFeedback();
    setBusy(true);
    try {
      const data = active ? await adminJobs.update(active.id, toFields(editor)) : await adminJobs.create(toFields(editor));
      router.replace(detailHref(data.id, 'preview', active ? 'changes' : 'draft'));
    } catch (err) {
      setAlert(err instanceof Error ? err.message : 'Could not save the vacancy.');
    } finally { setBusy(false); }
  };
  const visibility = async (operation: 'publish' | 'close') => {
    if (!active) return;
    resetFeedback();
    setBusy(true);
    try {
      const data = await adminJobs[operation](active.id);
      setActive(data); setEditor(toEditor(data));
      setNotice(operation === 'publish' ? 'Vacancy published. It is now visible on Careers.' : 'Vacancy closed. It is no longer visible on Careers.');
      setRefreshCount((n) => n + 1);
    } catch (err) {
      setAlert(err instanceof Error ? err.message : 'Could not change visibility.');
    } finally { setBusy(false); }
  };
  const count = (name: string) => counts[name.toLowerCase() as keyof JobStatusCounts];

  return <div className="space-y-6">
    {isList ? <header className="relative isolate overflow-hidden rounded-xl bg-[#0b2146] px-5 py-5 text-white shadow-sm sm:px-6 sm:py-6">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,#2356a3,transparent_68%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-24 -z-10 h-72 w-72 rounded-full border border-white/15 shadow-[0_0_0_36px_rgba(255,255,255,0.04),0_0_0_72px_rgba(255,255,255,0.025)]" />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-2 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-blue-100"><Briefcase size={14} aria-hidden="true" /> Recruitment</p>
          <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">Job Postings</h1>
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-blue-100">Create a draft, preview what candidates will see, and publish it to your Careers page when it’s ready.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/careers" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-white/30 px-4 py-2.5 text-sm font-semibold hover:bg-white/10">Careers page <ArrowUpRight size={15} aria-hidden="true" /></Link>
          <button type="button" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#0b2146] shadow-sm hover:bg-blue-50 disabled:opacity-50" disabled={busy} onClick={newDraft}><Plus size={17} aria-hidden="true" /> Create Job</button>
        </div>
      </div>
    </header> : <PageHeader title={view==='new'?'Create Job':view==='edit'?'Edit Job':'Job Preview'}
      subtitle={active?.title ?? (isEditor?'Manage the vacancy details and application requirements.':'Review the vacancy and recruitment pipeline.')}
      breadcrumbs={[{label:'Admin',href:'/admin/dashboard'},{label:'Job Postings',href:listHref},{label:view==='new'?'Create Job':view==='edit'?'Edit Job':'Preview'}]}
      actions={<Link href={listHref} className={outline}>Back to jobs</Link>}/>}
    {isList && <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5" aria-label="Posting status shortcuts">
      {filters.map(({ name, label, icon: Icon, tone }) => <button key={name} type="button" aria-pressed={filter === name}
        onClick={() => setStatusFilter(name)} className={`rounded-xl border bg-white p-3.5 text-left transition hover:border-blue-400 ${filter === name ? 'border-blue-500 ring-1 ring-blue-500' : 'border-brandBorder'}`}>
        <span className={`mb-2 inline-flex rounded-lg p-2 ${tone}`}><Icon size={17} aria-hidden="true" /></span>
        <span className="block text-2xl font-bold tabular-nums text-navy-950">{listState === 'ready' ? count(name) : '—'}</span>
        <span className="mt-0.5 block text-sm font-medium text-slate-600">{label}</span>
      </button>)}
    </div>}

    {alert && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{alert}</p>}
    {notice && <p role="status" className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800">{notice}</p>}

    {!isList && detailLoading && <p role="status" className="portal-surface p-5 text-sm">Loading vacancy…</p>}
    {!isList && !detailLoading && jobId && !active && <button type="button" className={outline} onClick={()=>setDetailRevision(v=>v+1)}>Retry loading job</button>}
    {isEditor && !detailLoading && (view==='new' || active) && <section className="rounded-2xl border border-brandBorder bg-white p-5 shadow-sm sm:p-7" aria-labelledby="editor-title">
      <div className="mb-6 border-b border-brandBorder pb-4"><p className="text-xs font-bold uppercase tracking-wider text-primary">{active ? 'Editor' : 'Private draft'}</p><h2 id="editor-title" className="mt-1 text-2xl font-bold text-navy-950">{active ? 'Edit vacancy' : 'Create a job draft'}</h2><p className="mt-1 text-sm text-slate-600">Fill in the role details and review the preview before publishing.</p></div>
      <form className="space-y-6" onSubmit={save}>
        <fieldset className="grid min-w-0 gap-4 rounded-2xl border border-brandBorder bg-slate-50/60 p-4 md:grid-cols-2 sm:p-5">
          <legend className="px-2 text-sm font-bold text-navy-950">01 · Role details</legend>
        {([
          ['title', 'Job title', 150],
          ['location', 'Location', 100], ['experience', 'Experience', 60],
        ] as const).map(([key, label, max]) => <label key={key} className="space-y-1 text-sm font-semibold">
          <span>{label} *</span><input className={inputClass} required maxLength={max} value={editor[key]} onChange={(e) => setField(key, e.target.value)} />
        </label>)}
        <DepartmentSelect label="Department *" value={editor.department} disabled={busy}
          onChange={(department) => setField('department', department)} className={inputClass} />
        <label className="space-y-1 text-sm font-semibold"><span>Employment type</span>
          <select className={inputClass} value={editor.employmentType} onChange={(e) => setField('employmentType', e.target.value as Editor['employmentType'])}>
            <option>Full-time</option><option>Internship</option><option>Part-time</option><option>Contract</option>
          </select>
        </label>
        <label className="space-y-1 text-sm font-semibold"><span>Work mode</span>
          <select className={inputClass} value={editor.workMode} onChange={(e) => setField('workMode', e.target.value as Editor['workMode'])}>
            <option>Hybrid</option><option>On-site</option><option>Remote</option>
          </select>
        </label>
        <label className="space-y-1 text-sm font-semibold"><span>Openings *</span>
          <input className={inputClass} type="number" min={1} max={10000} step={1} required value={editor.openings} onChange={(e) => setField('openings', e.target.value)} />
        </label>
        <label className="space-y-1 text-sm font-semibold"><span>Deadline (India time)</span>
          <input className={inputClass} type="date" value={editor.deadline} onChange={(e) => setField('deadline', e.target.value)} />
          <span className="block text-xs font-normal text-slate-500">Leave blank for no deadline.</span>
        </label>
        <label className="space-y-1 text-sm font-semibold"><span>Salary range (optional)</span>
          <input className={inputClass} maxLength={80} value={editor.salaryRange} onChange={(e) => setField('salaryRange', e.target.value)} />
        </label>
        <label className="flex items-center gap-3 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-950">
          <input type="checkbox" checked={editor.isFeatured} onChange={(e) => setField('isFeatured', e.target.checked)} />
          Show on the homepage (optional)
        </label>
        <p className="text-xs text-slate-600 md:col-span-2">Published jobs appear on Careers either way. This only adds homepage visibility while the job is open.</p>
        </fieldset>
        <fieldset className="grid min-w-0 gap-4 rounded-2xl border border-brandBorder p-4 sm:p-5">
          <legend className="px-2 text-sm font-bold text-navy-950">02 · Public job description</legend>
        <label className="space-y-1 text-sm font-semibold"><span>Job summary *</span>
          <textarea className={inputClass} required rows={4} maxLength={6000} value={editor.summary} onChange={(e) => setField('summary', e.target.value)} />
        </label>
        {([
          ['responsibilities', 'Responsibilities'], ['qualifications', 'Qualifications'],
          ['technicalSkills', 'Technical skills'],
        ] as const).map(([key, label]) => <label key={key} className="space-y-1 text-sm font-semibold">
          <span>{label} (one per line)</span>
          <textarea className={inputClass} rows={3} value={editor[key]} onChange={(e) => setField(key, e.target.value)} />
        </label>)}
        </fieldset>
        <fieldset className="grid min-w-0 gap-5 rounded-2xl border border-brandBorder p-4 sm:p-5">
          <legend className="px-2 text-sm font-bold text-navy-950">03 · Applicant requirements</legend>
          <p className="text-sm text-slate-600">Name, email, phone and a PDF résumé are mandatory. Notice period is required for every job. Employment history is required for experienced applicants. Choose only the supporting documents needed specifically for this role.</p>
          <section><h3 className="mb-3 text-sm font-bold">Required for every applicant</h3><div className="grid gap-2 sm:grid-cols-2">
            {mandatoryProfileFields.map(field=><div key={field} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm"><CheckCircle2 size={16} className="text-emerald-700"/>{profileRequirementLabels[field]}</div>)}
          </div><p className="mt-2 text-xs text-slate-600">Expected salary, GitHub and portfolio remain optional. Employment history is required for experienced applicants.</p></section>
          <section><h3 className="mb-3 text-sm font-bold">Required supporting documents</h3><p className="mb-2 text-xs text-slate-500">A résumé is mandatory for every job. Select only documents relevant to this role.</p><div className="grid gap-2 sm:grid-cols-2">
            {supportingDocumentKinds.map(kind=><label key={kind} className="flex items-center gap-2 rounded-lg border border-slate-200 p-3 text-sm"><input type="checkbox" checked={editor.applicationRequirements.documentKinds.includes(kind)} onChange={e=>setField('applicationRequirements',{...editor.applicationRequirements,documentKinds:e.target.checked?[...editor.applicationRequirements.documentKinds,kind]:editor.applicationRequirements.documentKinds.filter(value=>value!==kind)})}/>{kind==='CERTIFICATE'?'Any certificate':documentLabels[kind]}</label>)}
          </div></section>
        </fieldset>
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-brandBorder pt-4">
          <button className={primary} type="submit" disabled={busy || !editor.department}>{busy ? 'Saving…' : active ? 'Save changes' : 'Save draft'}</button>
          <button type="button" className={outline} disabled={busy} onClick={backToList}>Cancel</button>
        </div>
      </form>
    </section>}

    {isList && <section id="vacancy-list" className="scroll-mt-24 overflow-hidden rounded-2xl border border-brandBorder bg-white shadow-sm" aria-label="Vacancy list">
      <div className="px-5 pt-5"><h2 ref={listHeading} tabIndex={-1} className="text-lg font-bold text-navy-950">Vacancy list</h2><p className="mt-0.5 text-sm text-slate-600">Find a posting or open it to manage its visibility.</p></div>
      <div className="border-b border-brandBorder px-5 pt-4 pb-3">
        <p id="job-status-filter-label" className="mb-2 text-sm font-semibold text-navy-950">Job status</p>
        <div role="group" aria-labelledby="job-status-filter-label" className="flex flex-wrap gap-2">
          {(['All', 'Draft', 'Published', 'Closed', 'Expired'] as const).map((name) => (
            <button key={name} type="button" aria-pressed={filter === name} onClick={() => setStatusFilter(name)}
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${filter === name ? 'border-primary bg-blue-50 text-blue-800 ring-1 ring-primary' : 'border-brandBorder bg-white text-slate-700 hover:border-blue-400 hover:bg-slate-50'}`}>
              {name === 'All' ? 'All jobs' : name}
              <span className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${filter === name ? 'bg-blue-100 text-blue-900' : 'bg-slate-100 text-slate-600'}`}>{listState === 'ready' ? count(name) : '—'}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-3 border-b border-brandBorder px-5 py-4">
        <label className="flex-1 min-w-0 space-y-1 text-sm font-semibold"><span>Search jobs</span>
          <span className="relative block"><Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-3 text-slate-500" /><input className={`${inputClass} pl-9`} type="search" maxLength={150} value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Title, skill, department, or location" /></span>
        </label>
      </div>
      <div className="grid gap-3 border-b border-brandBorder px-5 py-4 sm:grid-cols-2 lg:grid-cols-5">
        {([
          ['department', 'Department', suggestions.departments],
          ['location', 'Location', suggestions.locations],
        ] as const).map(([key, label, values]) => <label key={key} className="min-w-0 space-y-1 text-sm font-semibold">
          <span>{label}</span>
          <input list={'job-filter-' + key} className={inputClass} placeholder={'All ' + label.toLowerCase() + 's'}
            maxLength={100} value={facets[key]} onChange={(event) => setFacet(key, event.target.value)} />
          <datalist id={'job-filter-' + key}>{values.map((value) => <option key={value} value={value} />)}</datalist>
        </label>)}
        {([
          ['employment', 'Employment type', [['Full-time', 'Full-time'], ['Internship', 'Internship'], ['Part-time', 'Part-time'], ['Contract', 'Contract']]],
          ['mode', 'Work mode', [['Hybrid', 'Hybrid'], ['On-site', 'On-site'], ['Remote', 'Remote']]],
          ['featured', 'Featured', [['yes', 'Featured'], ['no', 'Not featured']]],
        ] as const).map(([key, label, values]) => <label className="min-w-0 space-y-1 text-sm font-semibold" key={key}>
          <span>{label}</span>
          <select className={inputClass} value={facets[key]} onChange={(event) => setFacet(key, event.target.value)}>
            <option value="">All</option>
            {values.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
          </select>
        </label>)}
      </div>
      {listState === 'ready' && <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm text-slate-600">
        <p role="status"><strong>{pagination.total}</strong> matching job postings</p>
        <button type="button" onClick={clearFilters} className="font-semibold text-primary hover:underline" disabled={!search && filter === 'All' && !Object.values(facets).some(Boolean)}>Clear all filters</button>
      </div>}
      {listState === 'loading' && <p role="status" className="p-5 text-sm text-slate-600">Loading vacancies…</p>}
      {listState === 'error' && <div role="alert" className="p-5 text-sm">Couldn’t load vacancies. <button className="text-primary underline" type="button" onClick={() => setRefreshCount((n) => n + 1)}>Try again</button></div>}
      {listState === 'ready' && !jobs.length && <div className="flex flex-col items-center px-5 py-12 text-center sm:py-16">
        <span className="rounded-2xl bg-blue-50 p-4 text-blue-700"><Briefcase size={24} aria-hidden="true" /></span>
        <h3 className="mt-4 text-lg font-bold text-navy-950">{counts.all ? 'No matching jobs' : 'No job postings yet'}</h3>
        <p className="mt-1 max-w-sm text-sm text-slate-600">{counts.all ? 'Clear the filters or try a different search.' : 'Start with a private draft. Candidates won’t see it until you publish.'}</p>
        {counts.all ? <button type="button" className={`${outline} mt-5`} onClick={clearFilters}>Clear filters</button> : <button type="button" className={`${primary} mt-5`} onClick={newDraft} disabled={busy}>Create first job</button>}
      </div>}
      {listState === 'ready' && jobs.length > 0 && <div className="overflow-x-auto">
        <table className="w-full md:min-w-[660px] text-left text-sm">
          <thead className="hidden bg-slate-50 text-slate-600 md:table-header-group"><tr>
            <th className="p-3">Vacancy</th><th className="p-3">Location</th><th className="p-3">Status</th>
            <th className="p-3">Deadline</th><th className="p-3">Actions</th>
          </tr></thead>
          <tbody className="divide-y divide-slate-100">{jobs.map((job) => <tr key={job.id} className="grid grid-cols-2 gap-x-2 p-3 md:table-row md:p-0">
            <td className="col-span-2 min-w-0 p-2 md:p-3"><p className="break-words font-bold text-navy-950">{job.title}</p><p className="text-xs text-slate-600">{job.department} · {job.employmentType}</p></td>
            <td className="p-3"><span className="inline-flex items-center gap-1.5"><MapPin size={14} className="text-slate-500" aria-hidden="true" />{job.location}</span><br/><span className="text-xs text-slate-600">{job.workMode}</span></td>
            <td className="p-3 font-semibold"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs ring-1 ring-inset ${statusStyles[displayStatus(job)]}`}>{displayStatus(job)}</span>{job.isFeatured && <div className="text-xs text-slate-600">Featured</div>}</td>
            <td className="p-3 md:whitespace-nowrap"><span className="md:hidden">Deadline: </span>{job.deadline ?? 'None'}</td>
            <td className="col-span-2 p-2 md:p-3"><div className="flex flex-wrap gap-2">
              <Link className={outline} href={detailHref(job.id,'preview')} aria-label={`Preview ${job.title}`}>Preview</Link>
              <Link className={outline} href={detailHref(job.id,'edit')} aria-label={`Edit ${job.title}`}>Edit</Link>
            </div></td>
          </tr>)}</tbody>
        </table>
      </div>}
      {listState === 'ready' && <AdminPager data={pagination} loading={false} label="job postings" onPage={setPage} />}
    </section>}

    {view === 'preview' && !detailLoading && active && <section className="rounded-2xl border border-brandBorder bg-white p-5 shadow-sm sm:p-7" aria-labelledby="preview-title">
      <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <p className="mr-1 text-xs font-bold uppercase tracking-wider text-primary">Admin preview</p>
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyles[displayStatus(active)]}`}>{displayStatus(active)}</span>
          {active.isFeatured && <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-blue-800">Featured</span>}
        </div>
        <h2 id="preview-title" ref={previewHeading} tabIndex={-1} className="mt-3 break-words text-2xl font-bold text-navy-950 sm:text-3xl">{active.title}</h2>
        <p className="mt-2 break-words text-sm font-medium text-slate-700">{active.department} · {active.location} · {active.workMode} · {active.employmentType}</p>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {([['Experience', active.experience], ['Openings', active.openings], ['Deadline (India)', active.deadline ?? 'None'], ['Salary', active.salaryRange ?? 'Not specified']] as const).map(([label, value]) =>
          <div key={label} className="min-w-0 rounded-xl border border-brandBorder px-3 py-2.5"><dt className="text-xs font-semibold text-slate-600">{label}</dt><dd className="mt-1 break-words text-sm font-semibold text-navy-950">{value}</dd></div>)}
      </dl>
      <h3 className="mt-6 text-base font-bold text-navy-950">Job summary</h3>
      <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700">{active.summary}</p>
      {([
        ['Responsibilities', active.responsibilities], ['Qualifications', active.qualifications],
        ['Technical skills', active.technicalSkills],
      ] as const).filter(([, items]) => items.length).map(([label, items]) => <div key={label} className="mt-3">
        <h3 className="text-sm font-bold">{label}</h3>
        <ul className="list-disc pl-5 text-sm">{items.map((item, i) => <li key={i}>{item}</li>)}</ul>
      </div>)}
      <section className="mt-5 rounded-xl border border-brandBorder bg-slate-50 p-4"><h3 className="text-sm font-bold">Application requirements</h3><p className="mt-1 text-sm">Name, email, mobile number and résumé.</p><p className="mt-1 text-xs text-slate-600">Required profile: {mandatoryProfileFields.map(f=>profileRequirementLabels[f]).join(', ')}</p><p className="mt-1 text-xs text-slate-600">Required supporting files: {(active.applicationRequirements?.documentKinds??[]).map(k=>k==='CERTIFICATE'?'Any certificate':documentLabels[k]).join(', ')||'None'}</p></section>
      <JobPipelineEditor key={active.id} jobId={active.id}/>
      <div className="mt-5 flex flex-wrap gap-2">
        {active.status !== 'open' && <button type="button" className={primary} disabled={busy} onClick={() => void visibility('publish')}>{active.status === 'closed' ? 'Reopen and publish' : 'Publish job'}</button>}
        {active.status === 'open' && <button type="button" className={outline} disabled={busy} onClick={() => void visibility('close')}>Close job</button>}
        <button type="button" className={outline} disabled={busy} onClick={() => router.push(detailHref(active.id,'edit'))}>Edit vacancy</button>
        {active.status === 'open' && !active.isExpired && <Link className={outline} href={`/jobs/${encodeURIComponent(active.id)}`} target="_blank" rel="noopener">Open public listing</Link>}
        <button type="button" className={outline} onClick={backToList}>Back to list</button>
      </div>
    </section>}

  </div>;
}
