'use client';

import React, { useEffect, useState, type FormEvent, useRef } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Briefcase, CheckCircle2, Clock3, FileText, MapPin, Plus, Search } from 'lucide-react';
import { adminEmployeeService } from '../employees/services/employee.service';
import { adminJobs, type AdminJob, type JobFields } from './adminJobs.service';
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
  qualifications: '', technicalSkills: '',
});
const toEditor = (job: AdminJob): Editor => ({
  title: job.title, department: job.department, employmentType: job.employmentType,
  location: job.location, workMode: job.workMode, experience: job.experience,
  openings: String(job.openings), salaryRange: job.salaryRange ?? '', deadline: job.deadline ?? '',
  isFeatured: job.isFeatured, summary: job.summary, responsibilities: job.responsibilities.join('\n'),
  qualifications: job.qualifications.join('\n'), technicalSkills: job.technicalSkills.join('\n'),
});
const lines = (value: string) => value.split(/\r?\n/).map((text) => text.trim()).filter(Boolean);
const toFields = (editor: Editor): JobFields => ({
  ...editor, openings: Number(editor.openings), salaryRange: editor.salaryRange.trim() || null,
  deadline: editor.deadline || null, responsibilities: lines(editor.responsibilities),
  qualifications: lines(editor.qualifications), technicalSkills: lines(editor.technicalSkills),
});
const displayStatus = (job: AdminJob) => job.isExpired ? 'Expired' : job.status === 'open'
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
  { name: 'Closed', label: 'Closed', icon: Clock3, tone: 'bg-slate-100 text-slate-700' },
];
const inputClass = 'block w-full rounded-xl border border-brandBorder bg-white px-3 py-2 text-sm text-navy-950 focus:ring-2 focus:ring-primary';
const outline = 'rounded-xl border border-brandBorder bg-white px-4 py-2 text-sm font-semibold text-navy-950 hover:border-primary disabled:opacity-50';
const primary = 'rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50';

export default function AdminJobsPage() {
  const { isAuthenticated, isLoading } = useAdminAuth();
  const [jobs, setJobs] = useState<AdminJob[]>([]);
  const [listState, setListState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [departments, setDepartments] = useState<string[]>([]);
  const [departmentState, setDepartmentState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [departmentRetry, setDepartmentRetry] = useState(0);
  const [refreshCount, setRefreshCount] = useState(0);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [facets, setFacets] = useState({ department: '', employment: '', mode: '', location: '', featured: '' });
  const listHeading = useRef<HTMLHeadingElement>(null);
  const previewHeading = useRef<HTMLHeadingElement>(null);
  const [mode, setMode] = useState<'closed' | 'edit' | 'preview'>('closed');
  const [active, setActive] = useState<AdminJob | null>(null);
  const [editor, setEditor] = useState<Editor>(blank);
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!isAuthenticated) return;
    let current = true;
    setListState('loading');
    adminJobs.list().then(
      (result) => { if (current) { setJobs(result); setListState('ready'); } },
      () => { if (current) { setJobs([]); setListState('error'); } },
    );
    return () => { current = false; };
  }, [isAuthenticated, refreshCount]);

  useEffect(() => {
    if (!isAuthenticated || mode !== 'edit') return;
    let current = true;
    setDepartmentState('loading');
    adminEmployeeService.getDepartments().then(
      (result) => {
        if (!current) return;
        setDepartments([...new Set(result.map(({ name }) => name.trim()).filter(Boolean))]);
        setDepartmentState('ready');
      },
      () => { if (current) { setDepartments([]); setDepartmentState('error'); } },
    );
    return () => { current = false; };
  }, [isAuthenticated, mode, departmentRetry]);

  useEffect(() => {
    if (mode === 'preview') previewHeading.current?.focus();
  }, [mode, active?.id]);

  if (isLoading) return <p role="status">Loading administrator session…</p>;
  if (!isAuthenticated) return <p>Sign in as an administrator to manage job postings.</p>;

  const norm = (value: string) => value.trim().toLowerCase();
  const matching = jobs.filter((job) => {
    const query = norm(search);
    return (filter === 'All' || displayStatus(job) === filter) &&
      (!facets.department || norm(job.department) === facets.department) &&
      (!facets.employment || norm(job.employmentType) === facets.employment) &&
      (!facets.mode || norm(job.workMode) === facets.mode) &&
      (!facets.location || norm(job.location) === facets.location) &&
      (!facets.featured || job.isFeatured === (facets.featured === 'yes')) &&
      (!query || [job.title, job.department, job.location, ...job.technicalSkills].some((field) => norm(field).includes(query)));
  });
  const options = (field: 'department' | 'employmentType' | 'workMode' | 'location') =>
    [...new Map(jobs.map((job) => [norm(job[field]), job[field].trim()])).entries()]
      .filter(([value]) => value).sort((a, b) => a[1].localeCompare(b[1]));
  const clearFilters = () => {
    setSearch(''); setFilter('All');
    setFacets({ department: '', employment: '', mode: '', location: '', featured: '' });
  };
  const backToList = () => {
    setMode('closed');
    requestAnimationFrame(() => listHeading.current?.focus());
  };
  const setField = <K extends keyof Editor>(key: K, value: Editor[K]) =>
    setEditor((previous) => ({ ...previous, [key]: value }));
  const resetFeedback = () => { setAlert(''); setNotice(''); };
  const newDraft = () => { resetFeedback(); setActive(null); setEditor(blank()); setMode('edit'); };
  const open = async (job: AdminJob, next: 'edit' | 'preview') => {
    resetFeedback();
    setBusy(true);
    try {
      const data = await adminJobs.get(job.id);
      setActive(data); setEditor(toEditor(data)); setMode(next);
    } catch (err) {
      setAlert(err instanceof Error ? err.message : 'Could not open the vacancy.');
    } finally { setBusy(false); }
  };
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    resetFeedback();
    setBusy(true);
    try {
      const data = active ? await adminJobs.update(active.id, toFields(editor)) : await adminJobs.create(toFields(editor));
      setActive(data); setEditor(toEditor(data)); setMode('preview');
      setNotice(active ? 'Changes saved.' : 'Draft saved. It is not visible on Careers.');
      setRefreshCount((n) => n + 1);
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
  const count = (name: string) => jobs.filter((job) => displayStatus(job) === name).length;

  return <div className="min-w-0 space-y-3 lg:space-y-4">
    <header className="relative isolate overflow-hidden rounded-2xl bg-[#0b2146] px-5 py-4 text-white shadow-sm sm:px-7 sm:py-5">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,#2356a3,transparent_68%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-24 -z-10 h-72 w-72 rounded-full border border-white/15 shadow-[0_0_0_36px_rgba(255,255,255,0.04),0_0_0_72px_rgba(255,255,255,0.025)]" />
      <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-5">
        <div>
          <p className="mb-1.5 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-blue-100"><Briefcase size={14} aria-hidden="true" /> Recruitment</p>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Job Postings</h1>
          <p className="mt-1 max-w-xl text-sm leading-normal text-blue-100">Draft, preview, and publish vacancies to Careers.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/careers" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-white/30 px-4 py-2.5 text-sm font-semibold hover:bg-white/10">Careers page <ArrowUpRight size={15} aria-hidden="true" /></Link>
          <button type="button" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#0b2146] shadow-sm hover:bg-blue-50 disabled:opacity-50" disabled={busy || mode === 'edit'} onClick={newDraft}><Plus size={17} aria-hidden="true" /> Create Job</button>
        </div>
      </div>
    </header>

    {mode !== 'edit' && <div className="grid grid-cols-2 gap-3 md:grid-cols-4" aria-label="Posting status shortcuts">
      {filters.map(({ name, label, icon: Icon, tone }) => <button key={name} type="button" aria-pressed={filter === name}
        onClick={() => name === 'All' ? clearFilters() : setFilter(name)} className={`flex min-w-0 items-center gap-2.5 rounded-xl border bg-white px-3 py-2.5 text-left transition hover:border-blue-400 sm:gap-3 sm:px-4 ${filter === name ? 'border-blue-500 ring-1 ring-blue-500' : 'border-brandBorder'}`}>
        <span className={`inline-flex shrink-0 rounded-lg p-2 ${tone}`}><Icon size={17} aria-hidden="true" /></span>
        <span className="min-w-0"><span className="block text-xl font-bold leading-tight tabular-nums text-navy-950">{listState === 'ready' ? (name === 'All' ? jobs.length : count(name)) : '—'}</span>
        <span className="block text-xs font-medium text-slate-600 sm:text-sm">{label}</span></span>
      </button>)}
    </div>}

    {alert && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{alert}</p>}
    {notice && <p role="status" className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800">{notice}</p>}

    {mode === 'edit' && <section className="rounded-2xl border border-brandBorder bg-white p-5 shadow-sm sm:p-7" aria-labelledby="editor-title">
      <div className="mb-6 border-b border-brandBorder pb-4"><p className="text-xs font-bold uppercase tracking-wider text-primary">{active ? 'Editor' : 'Private draft'}</p><h2 id="editor-title" className="mt-1 text-2xl font-bold text-navy-950">{active ? 'Edit vacancy' : 'Create a job draft'}</h2><p className="mt-1 text-sm text-slate-600">Fill in the role details and review the preview before publishing.</p><a href="#vacancy-list" className="mt-3 inline-block text-sm font-semibold text-primary underline underline-offset-4">View existing job postings</a></div>
      <form className="space-y-6" onSubmit={save}>
        <fieldset className="grid min-w-0 gap-4 rounded-2xl border border-brandBorder bg-slate-50/60 p-4 md:grid-cols-2 sm:p-5">
          <legend className="px-2 text-sm font-bold text-navy-950">01 · Role details</legend>
        {([
          ['title', 'Job title', 150],
          ['location', 'Location', 100], ['experience', 'Experience', 60],
        ] as const).map(([key, label, max]) => <label key={key} className="space-y-1 text-sm font-semibold">
          <span>{label} *</span><input className={inputClass} required maxLength={max} value={editor[key]} onChange={(e) => setField(key, e.target.value)} />
        </label>)}
        <div className="space-y-1 text-sm font-semibold">
          <label htmlFor="job-department">Department *</label>
          <select id="job-department" className={inputClass} required value={editor.department}
            disabled={busy || (!active && (departmentState !== 'ready' || departments.length === 0))}
            onChange={(e) => setField('department', e.target.value)}>
            <option value="" disabled>{departmentState === 'loading' ? 'Loading departments…' : 'Select a department'}</option>
            {active?.department && !departments.includes(active.department) && <option value={active.department}>{active.department} (current)</option>}
            {departments.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
          {departmentState === 'error' && <p role="alert" className="text-xs font-normal text-red-700">Couldn’t load departments. <button type="button" className="font-semibold underline" onClick={() => setDepartmentRetry((n) => n + 1)}>Try again</button></p>}
          {departmentState === 'ready' && !departments.length && <p className="text-xs font-normal text-slate-600">No departments are configured.</p>}
        </div>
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
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-brandBorder pt-4">
          <button className={primary} type="submit" disabled={busy || (!active && (departmentState !== 'ready' || !departments.length))}>{busy ? 'Saving…' : active ? 'Save changes' : 'Save draft'}</button>
          <button type="button" className={outline} disabled={busy} onClick={() => setMode(active ? 'preview' : 'closed')}>Cancel</button>
        </div>
      </form>
    </section>}

    <section id="vacancy-list" className="scroll-mt-24 overflow-hidden rounded-2xl border border-brandBorder bg-white shadow-sm" aria-label="Vacancy list">
      <div className="px-4 pt-3 sm:px-5"><h2 ref={listHeading} tabIndex={-1} className="text-lg font-bold text-navy-950">Vacancy list</h2><p className="mt-0.5 text-sm text-slate-600">{mode === 'edit' ? 'Your existing postings stay visible here. Save or cancel the form before opening another job.' : 'Find a posting or open it to manage its visibility.'}</p></div>
      <div className="flex flex-wrap items-end gap-3 border-b border-brandBorder px-4 py-2.5 sm:px-5">
        <label className="flex-1 min-w-52 space-y-1 text-sm font-semibold"><span>Search jobs</span>
          <span className="relative block"><Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-3 text-slate-500" /><input className={`${inputClass} pl-9`} type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Title, skill, department, or location" /></span>
        </label>
        <label className="space-y-1 text-sm font-semibold"><span>Visibility</span>
          <select className={inputClass} value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="All">All ({jobs.length})</option>
            {['Draft', 'Published', 'Expired', 'Closed'].map((name) => <option key={name} value={name}>{name} ({count(name)})</option>)}
          </select>
        </label>
      </div>
      <div className="grid gap-2.5 border-b border-brandBorder px-4 py-2.5 sm:grid-cols-2 sm:px-5 lg:grid-cols-5">
        {([
          ['department', 'Department', options('department')],
          ['employment', 'Employment type', options('employmentType')],
          ['mode', 'Work mode', options('workMode')],
          ['location', 'Location', options('location')],
          ['featured', 'Featured', [['yes', 'Featured'], ['no', 'Not featured']]],
        ] as const).map(([key, label, values]) => <label className="min-w-0 space-y-1 text-sm font-semibold" key={key}>
          <span>{label}</span>
          <select className={inputClass} value={facets[key]} onChange={(event) => setFacets((previous) => ({ ...previous, [key]: event.target.value }))}>
            <option value="">All</option>
            {values.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
          </select>
        </label>)}
      </div>
      {listState === 'ready' && <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 text-sm text-slate-600 sm:px-5">
        <p role="status">Showing <strong>{matching.length}</strong> of <strong>{jobs.length}</strong> job postings</p>
        <button type="button" onClick={clearFilters} className="font-semibold text-primary hover:underline" disabled={!search && filter === 'All' && !Object.values(facets).some(Boolean)}>Clear all filters</button>
      </div>}
      {listState === 'loading' && <p role="status" className="p-5 text-sm text-slate-600">Loading vacancies…</p>}
      {listState === 'error' && <div role="alert" className="p-5 text-sm">Couldn’t load vacancies. <button className="text-primary underline" type="button" onClick={() => setRefreshCount((n) => n + 1)}>Try again</button></div>}
      {listState === 'ready' && !matching.length && <div className="flex flex-col items-center px-5 py-12 text-center sm:py-16">
        <span className="rounded-2xl bg-blue-50 p-4 text-blue-700"><Briefcase size={24} aria-hidden="true" /></span>
        <h3 className="mt-4 text-lg font-bold text-navy-950">{jobs.length ? 'No matching jobs' : 'No job postings yet'}</h3>
        <p className="mt-1 max-w-sm text-sm text-slate-600">{jobs.length ? 'Clear the filters or try a different search.' : 'Start with a private draft. Candidates won’t see it until you publish.'}</p>
        {jobs.length ? <button type="button" className={`${outline} mt-5`} onClick={clearFilters}>Clear filters</button> : <button type="button" className={`${primary} mt-5`} onClick={newDraft} disabled={busy || mode === 'edit'}>Create first job</button>}
      </div>}
      {listState === 'ready' && matching.length > 0 && <div className="overflow-x-auto">
        <table className="w-full md:min-w-[660px] text-left text-sm">
          <thead className="hidden bg-slate-50 text-slate-600 md:table-header-group"><tr>
            <th className="p-3">Vacancy</th><th className="p-3">Location</th><th className="p-3">Status</th>
            <th className="p-3">Deadline</th><th className="p-3">Actions</th>
          </tr></thead>
          <tbody className="divide-y divide-slate-100">{matching.map((job) => <tr key={job.id} className="grid grid-cols-2 gap-x-2 p-3 md:table-row md:p-0">
            <td className="col-span-2 min-w-0 p-2 md:p-3"><p className="break-words font-bold text-navy-950">{job.title}</p><p className="text-xs text-slate-600">{job.department} · {job.employmentType}</p></td>
            <td className="p-3"><span className="inline-flex items-center gap-1.5"><MapPin size={14} className="text-slate-500" aria-hidden="true" />{job.location}</span><br/><span className="text-xs text-slate-600">{job.workMode}</span></td>
            <td className="p-3 font-semibold"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs ring-1 ring-inset ${statusStyles[displayStatus(job)]}`}>{displayStatus(job)}</span>{job.isFeatured && <div className="text-xs text-slate-600">Featured</div>}</td>
            <td className="p-3 md:whitespace-nowrap"><span className="md:hidden">Deadline: </span>{job.deadline ?? 'None'}</td>
            <td className="col-span-2 p-2 md:p-3"><div className="flex flex-wrap gap-2">
              <button type="button" className={outline} disabled={busy || mode === 'edit'} onClick={() => void open(job, 'preview')} aria-label={`Preview ${job.title}`}>Preview</button>
              <button type="button" className={outline} disabled={busy || mode === 'edit'} onClick={() => void open(job, 'edit')} aria-label={`Edit ${job.title}`}>Edit</button>
            </div></td>
          </tr>)}</tbody>
        </table>
      </div>}
    </section>

    {mode === 'preview' && active && <section className="rounded-2xl border border-brandBorder bg-white p-5 shadow-sm sm:p-7" aria-labelledby="preview-title">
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
      <div className="mt-5 flex flex-wrap gap-2">
        {active.status !== 'open' && <button type="button" className={primary} disabled={busy} onClick={() => void visibility('publish')}>{active.status === 'closed' ? 'Reopen and publish' : 'Publish job'}</button>}
        {active.status === 'open' && <button type="button" className={outline} disabled={busy} onClick={() => void visibility('close')}>Close job</button>}
        <button type="button" className={outline} disabled={busy} onClick={() => setMode('edit')}>Edit vacancy</button>
        {active.status === 'open' && !active.isExpired && <Link className={outline} href={`/jobs/${encodeURIComponent(active.id)}`} target="_blank" rel="noopener">Open public listing</Link>}
        <button type="button" className={outline} onClick={backToList}>Back to list</button>
      </div>
    </section>}

  </div>;
}
