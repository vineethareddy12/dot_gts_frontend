'use client';

import React, { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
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

const inputClass = 'block w-full rounded-xl border border-brandBorder bg-white px-3 py-2 text-sm text-navy-950 focus:ring-2 focus:ring-primary';
const outline = 'rounded-xl border border-brandBorder bg-white px-4 py-2 text-sm font-semibold text-navy-950 hover:border-primary disabled:opacity-50';
const primary = 'rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50';

export default function AdminJobsPage() {
  const { isAuthenticated, isLoading } = useAdminAuth();
  const [jobs, setJobs] = useState<AdminJob[]>([]);
  const [listState, setListState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [refreshCount, setRefreshCount] = useState(0);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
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

  if (isLoading) return <p role="status">Loading administrator session…</p>;
  if (!isAuthenticated) return <p>Sign in as an administrator to manage job postings.</p>;

  const matching = jobs.filter((job) => {
    const query = search.trim().toLowerCase();
    return (filter === 'All' || displayStatus(job) === filter) &&
      (!query || `${job.title} ${job.department} ${job.location}`.toLowerCase().includes(query));
  });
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

  return <div className="space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-primary">Recruitment</p>
        <h1 className="text-3xl font-bold text-navy-950">Job Postings</h1>
        <p className="mt-1 text-sm text-slate-600">Create and preview vacancies before publishing them to Careers.</p>
      </div>
      <button type="button" className={primary} disabled={busy} onClick={newDraft}>Create Job</button>
    </header>

    {alert && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{alert}</p>}
    {notice && <p role="status" className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800">{notice}</p>}

    {mode === 'edit' && <section className="rounded-2xl border border-brandBorder bg-white p-5" aria-labelledby="editor-title">
      <h2 id="editor-title" className="mb-4 text-xl font-bold text-navy-950">{active ? 'Edit vacancy' : 'Create a job draft'}</h2>
      <form className="grid gap-4 md:grid-cols-2" onSubmit={save}>
        {([
          ['title', 'Job title', 150], ['department', 'Department', 100],
          ['location', 'Location', 100], ['experience', 'Experience', 60],
        ] as const).map(([key, label, max]) => <label key={key} className="space-y-1 text-sm font-semibold">
          <span>{label} *</span><input className={inputClass} required maxLength={max} value={editor[key]} onChange={(e) => setField(key, e.target.value)} />
        </label>)}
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
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={editor.isFeatured} onChange={(e) => setField('isFeatured', e.target.checked)} />
          Feature on the homepage after publishing
        </label>
        <label className="space-y-1 text-sm font-semibold md:col-span-2"><span>Job summary *</span>
          <textarea className={inputClass} required rows={4} maxLength={6000} value={editor.summary} onChange={(e) => setField('summary', e.target.value)} />
        </label>
        {([
          ['responsibilities', 'Responsibilities'], ['qualifications', 'Qualifications'],
          ['technicalSkills', 'Technical skills'],
        ] as const).map(([key, label]) => <label key={key} className="space-y-1 text-sm font-semibold md:col-span-2">
          <span>{label} (one per line)</span>
          <textarea className={inputClass} rows={3} value={editor[key]} onChange={(e) => setField(key, e.target.value)} />
        </label>)}
        <div className="flex flex-wrap gap-2 md:col-span-2">
          <button className={primary} type="submit" disabled={busy}>{busy ? 'Saving…' : active ? 'Save changes' : 'Save draft'}</button>
          <button type="button" className={outline} disabled={busy} onClick={() => setMode(active ? 'preview' : 'closed')}>Cancel</button>
        </div>
      </form>
    </section>}

    {mode === 'preview' && active && <section className="rounded-2xl border border-brandBorder bg-white p-5" aria-labelledby="preview-title">
      <p className="text-xs font-bold uppercase tracking-widest text-primary">Admin preview · {displayStatus(active)}</p>
      <h2 id="preview-title" className="mt-2 text-2xl font-bold text-navy-950">{active.title}</h2>
      <p className="mt-1 text-sm text-slate-600">{active.department} · {active.location} · {active.workMode} · {active.employmentType}</p>
      <p className="mt-1 text-sm text-slate-600">Experience: {active.experience} · Openings: {active.openings} · Deadline: {active.deadline ?? 'None'}</p>
      {active.salaryRange && <p className="mt-1 text-sm text-slate-600">Salary: {active.salaryRange}</p>}
      <p className="mt-3 whitespace-pre-wrap text-sm">{active.summary}</p>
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
        <button type="button" className={outline} onClick={() => setMode('closed')}>Back to list</button>
      </div>
    </section>}

    <section className="overflow-hidden rounded-2xl border border-brandBorder bg-white" aria-label="Vacancy list">
      <div className="flex flex-wrap items-end gap-3 border-b border-brandBorder p-4">
        <label className="flex-1 min-w-52 space-y-1 text-sm font-semibold"><span>Search jobs</span>
          <input className={inputClass} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Title, department, or location" />
        </label>
        <label className="space-y-1 text-sm font-semibold"><span>Visibility</span>
          <select className={inputClass} value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="All">All ({jobs.length})</option>
            {['Draft', 'Published', 'Expired', 'Closed'].map((name) => <option key={name} value={name}>{name} ({count(name)})</option>)}
          </select>
        </label>
      </div>
      {listState === 'loading' && <p role="status" className="p-5 text-sm text-slate-600">Loading vacancies…</p>}
      {listState === 'error' && <div role="alert" className="p-5 text-sm">Couldn’t load vacancies. <button className="text-primary underline" type="button" onClick={() => setRefreshCount((n) => n + 1)}>Try again</button></div>}
      {listState === 'ready' && !matching.length && <p className="p-5 text-sm text-slate-600">{jobs.length ? 'No jobs match these filters.' : 'No jobs yet. Create a draft to get started.'}</p>}
      {listState === 'ready' && matching.length > 0 && <div className="overflow-x-auto">
        <table className="w-full min-w-[660px] text-left text-sm">
          <thead className="bg-slate-50 text-slate-600"><tr>
            <th className="p-3">Vacancy</th><th className="p-3">Location</th><th className="p-3">Status</th>
            <th className="p-3">Deadline</th><th className="p-3">Actions</th>
          </tr></thead>
          <tbody className="divide-y divide-slate-100">{matching.map((job) => <tr key={job.id}>
            <td className="p-3"><p className="font-bold text-navy-950">{job.title}</p><p className="text-xs text-slate-600">{job.department} · {job.employmentType}</p></td>
            <td className="p-3">{job.location}<br/><span className="text-xs text-slate-600">{job.workMode}</span></td>
            <td className="p-3 font-semibold">{displayStatus(job)}{job.isFeatured && <div className="text-xs text-slate-600">Featured</div>}</td>
            <td className="p-3 whitespace-nowrap">{job.deadline ?? 'None'}</td>
            <td className="p-3"><div className="flex gap-2">
              <button type="button" className={outline} disabled={busy} onClick={() => void open(job, 'preview')} aria-label={`Preview ${job.title}`}>Preview</button>
              <button type="button" className={outline} disabled={busy} onClick={() => void open(job, 'edit')} aria-label={`Edit ${job.title}`}>Edit</button>
            </div></td>
          </tr>)}</tbody>
        </table>
      </div>}
    </section>
  </div>;
}
