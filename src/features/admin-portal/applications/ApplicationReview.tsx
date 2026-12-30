'use client';
import InterviewManagement from './InterviewManagement';
import AdminOfferManagement from './AdminOfferManagement';
import AdminOnboardingManagement from './AdminOnboardingManagement';
import { RecruitmentTimeline } from '@/features/applicant-portal/applications/RecruitmentTimeline';
import Link from 'next/link';

import { EmploymentHistorySummary, displayNotice, displaySalary } from '@/features/applicant-portal/applications/EmploymentHistory';
import { documentLabels, profileRequirementLabels } from '@/features/applicant-portal/applications/applicationRequirements';
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Download, Eye, FileText, LockKeyhole } from 'lucide-react';
import { ApiError } from '@/services/api/apiClient';
import { Badge, Button, Card, Modal } from '@/components/ui';
import { AdminPager, emptyPage } from '../components/AdminPager';
import {
  adminApplications, statusLabels, type ApplicationDetail, type ApplicationStatus, type ApplicationsPage,
  type InternalNote, type ReviewHistory, type SubmittedDocument,
} from './adminApplications.service';
import { ApplicationBadge, formatApplicationDate } from './applicationPresentation';

type ReviewTab = 'submission' | 'notes' | 'history';
const tabLabels: Record<ReviewTab, string> = { submission: 'Submission', notes: 'Internal notes', history: 'Status history' };
const statusAction: Partial<Record<ApplicationStatus, string>> = {
  UNDER_REVIEW: 'Start review', SHORTLISTED: 'Shortlist application', REJECTED: 'Reject application',
};

export default function ApplicationReview({ id, onClose, onStatusChange }: {
  id: string;
  onClose: () => void;
  onStatusChange: (detail: ApplicationDetail) => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [detail, setDetail] = useState<ApplicationDetail | null>(null);
  const [problem, setProblem] = useState('');
  const [revision, setRevision] = useState(0);
  const [tab, setTab] = useState<ReviewTab>('submission');
  const [confirm, setConfirm] = useState<ApplicationStatus | null>(null);
  const [saving, setSaving] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [notice, setNotice] = useState('');
  const [historyRevision, setHistoryRevision] = useState(0);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState('');
  const [previewFile, setPreviewFile] = useState<SubmittedDocument | null>(null);
  const downloads = useRef<AbortController | null>(null);

  useEffect(() => {
    heading.current?.focus();
    return () => downloads.current?.abort();
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    setProblem('');
    adminApplications.get(id, controller.signal).then(({ data }) => {
      if (!controller.signal.aborted) setDetail(data);
    }, (error) => {
      if (controller.signal.aborted) return;
      if (error instanceof ApiError && [401, 403, 404].includes(error.statusCode)) setDetail(null);
      setProblem('Couldn’t load this application.');
    });
    return () => controller.abort();
  }, [id, revision]);

  const submitStatus = async () => {
    if (!confirm || !detail?.nextStatuses.includes(confirm) || saving) return;
    setSaving(true);
    setStatusError('');
    try {
      const { data } = await adminApplications.updateStatus(id, confirm);
      setDetail(data);
      onStatusChange(data);
      setHistoryRevision((value) => value + 1);
      setNotice('Status updated to ' + statusLabels[data.status] + '.');
      setConfirm(null);
    } catch (error) {
      setStatusError(error instanceof Error ? error.message : 'Couldn’t update this application.');
      setRevision((value) => value + 1);
    } finally { setSaving(false); }
  };

  const startPipeline=async()=>{
    if(saving||detail?.status!=='SHORTLISTED'||detail.pipeline)return;
    setSaving(true);setStatusError('');setNotice('');
    try{const {data}=await adminApplications.startPipeline(id);setDetail(data);onStatusChange(data);setNotice('Interview process started using the current job pipeline.');}
    catch(error){setStatusError(error instanceof Error?error.message:'Could not start. Configure the job recruitment pipeline first.');}finally{setSaving(false);}
  };
  const download = async (file: SubmittedDocument) => {
    if (downloading) return;
    setDownloading(file.id);
    setDownloadError('');
    const controller = new AbortController();
    downloads.current?.abort();
    downloads.current = controller;
    try {
      const contents = await adminApplications.download(id, file.id, controller.signal);
      if (controller.signal.aborted) return;
      if (!contents.size) throw new Error('The file is empty.');
      const source = URL.createObjectURL(contents);
      const anchor = document.createElement('a');
      anchor.href = source;
      anchor.download = file.fileName.replace(/[\/\\\r\n]/g, '_') || 'application-document';
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(source), 1500);
    } catch {
      if (!controller.signal.aborted) setDownloadError('Couldn’t download this document. Please try again.');
    } finally {
      if (!controller.signal.aborted) setDownloading(null);
    }
  };

  return <Card padding="none" className="overflow-hidden">
    <section aria-labelledby="selected-application" className="scroll-mt-24">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-brandBorder px-5 py-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">Application review</p>
          <h2 ref={heading} id="selected-application" tabIndex={-1} className="mt-1 break-words text-xl font-bold outline-none">
            {detail?.fullName || 'Selected application'}
          </h2>
          {detail && <p className="mt-1 break-words text-sm text-slate-600">{detail.reference} · {detail.jobTitle}</p>}
        </div>
        <Button type="button" size="sm" variant="outline" onClick={onClose} disabled={saving}>Back to list</Button>
      </div>
      {problem && <p role="alert" className="p-5 text-sm text-red-700">
        {problem} <button type="button" className="font-semibold underline" onClick={() => setRevision((value) => value + 1)}>Retry</button>
      </p>}
      {!detail && !problem && <p role="status" className="p-5 text-sm text-slate-600">Loading application…</p>}
      {detail && <>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brandBorder px-5 py-4">
          <div className="flex flex-wrap items-center gap-2">
            <ApplicationBadge status={detail.status} />
            <span className="text-xs text-slate-600">Submitted {formatApplicationDate(detail.submittedAt)}</span>
          </div>
          {detail.nextStatuses.length > 0 ? <div className="flex flex-wrap gap-2" aria-label="Review actions">
            {detail.nextStatuses.map((status) => statusAction[status] && <Button key={status} type="button"
              variant={status === 'REJECTED' ? 'danger' : 'primary'} size="sm"
              disabled={saving} onClick={() => { setStatusError(''); setNotice(''); setConfirm(status); }}>
              {statusAction[status]}
            </Button>)}
          </div> : <span className="text-xs text-slate-600">No further status changes are available.</span>}
        </div>
        {statusError&&!confirm&&<p role="alert" className="bg-red-50 p-3 text-sm text-red-800">{statusError}</p>}
        {notice && <p role="status" className="border-b border-green-100 bg-green-50 px-5 py-3 text-sm text-green-900">{notice}</p>}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-brandBorder bg-slate-50/60 p-3" aria-label="Application detail views">
          {(Object.keys(tabLabels) as ReviewTab[]).map((value) =>
            <Button type="button" key={value} size="sm" variant={tab === value ? 'secondary' : 'ghost'} aria-pressed={tab === value}
              onClick={() => setTab(value)}>{tabLabels[value]}</Button>,
          )}
        </div>
        {tab==='submission'&&<div className="grid items-start gap-4 p-4 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.2fr)]"><div className="min-w-0"><RecruitmentTimeline status={detail.status} pipeline={detail.pipeline} offer={detail.offer} onboarding={detail.onboarding}/>{detail.status==='SHORTLISTED'&&!detail.pipeline&&<div className="mt-3 flex flex-wrap gap-2"><Button type="button" loading={saving} onClick={()=>void startPipeline()}>Start interview process</Button><Link className="rounded-lg border px-3 py-2 text-sm font-semibold" href="/admin/jobs">Configure job pipeline</Link></div>}</div><div className="min-w-0 space-y-3"><InterviewManagement key={detail.id} detail={detail} onChange={data=>{setDetail(data);onStatusChange(data);}}/><AdminOfferManagement key={detail.id} detail={detail} onChange={data=>{setDetail(data);onStatusChange(data);}}/><AdminOnboardingManagement key={detail.id} detail={detail} onChange={data=>{setDetail(data);onStatusChange(data);}}/></div></div>}
        {tab === 'submission' && <div className="grid gap-5 p-5 lg:grid-cols-2">
          <section aria-label="Submitted profile" className="min-w-0 space-y-3">
            <h3 className="text-sm font-bold">Submitted profile</h3>
            <p className="text-xs text-slate-600">This is a snapshot of the details the applicant submitted.</p>{detail.requirements&&<p className="rounded-lg bg-blue-50 p-3 text-xs text-slate-700">Required at submission: Name, email, phone, résumé{detail.requirements.profileFields.length>0?"; "+detail.requirements.profileFields.map(key=>profileRequirementLabels[key]).join(", "):""}{detail.requirements.documentKinds.length>0?"; "+detail.requirements.documentKinds.map(kind=>kind==="CERTIFICATE"?"Any certificate":documentLabels[kind]).join(", "):""}.</p>}
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              {[
                ['Full name', detail.profile.fullName], ['Email', detail.profile.email],
                ['Phone', detail.profile.phone], ['Location', detail.profile.location],
                ['Highest qualification', detail.profile.education], ['College/university', detail.profile.college],
                ['Graduation year', detail.profile.graduationYear == null ? null : String(detail.profile.graduationYear)], ['Current/previous employer', detail.profile.employer],
                ['LinkedIn', detail.profile.linkedinUrl], ['GitHub', detail.profile.githubUrl], ['Portfolio', detail.profile.portfolioUrl],
                ['Experience (years)', detail.profile.experienceYears == null ? null : String(detail.profile.experienceYears)],
                ['Notice period / availability',displayNotice(detail.profile.noticePeriodDays)], ['Expected annual salary (INR)',displaySalary(detail.profile.expectedSalaryAnnual)],
              ].map(([label, value]) => <div key={label} className="min-w-0 rounded-lg bg-slate-50 p-2">
                <dt className="font-semibold">{label}</dt><dd className="whitespace-pre-wrap break-words text-slate-700">{value || 'Not provided'}</dd>
              </div>)}
            </dl>
            <EmploymentHistorySummary entries={detail.profile.employmentHistory}/>
            <h4 className="text-sm font-bold">Skills</h4>
            {detail.profile.skills?.length
              ? <ul className="flex flex-wrap gap-2">{detail.profile.skills.map((skill, index) => <li key={skill + index}><Badge variant="neutral">{skill}</Badge></li>)}</ul>
              : <p className="text-sm text-slate-600">No skills provided.</p>}
          </section>
          <section aria-label="Submitted documents" className="min-w-0 space-y-3">
            <h3 className="text-sm font-bold">Submitted documents</h3>
            <p className="flex items-center gap-2 text-xs text-slate-600"><LockKeyhole aria-hidden="true" className="h-4 w-4" /> Private to authorized reviewers.</p>
            {downloadError && <p role="alert" className="text-sm text-red-700">{downloadError}</p>}
            {detail.documents.length ? <ul className="space-y-2">
              {detail.documents.map((file) => <li key={file.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brandBorder p-3">
                <div className="flex min-w-0 items-start gap-2">
                  <FileText className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                  <div className="min-w-0"><p className="break-all text-sm font-semibold">{file.fileName}</p>
                    <p className="text-xs text-slate-600">{documentLabels[file.kind]} · {Math.max(1, Math.round(file.sizeBytes / 1024))} KB</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" size="sm" variant="outline" aria-label={'Preview ' + file.fileName}
                    leftIcon={<Eye aria-hidden="true" className="h-4 w-4" />} onClick={() => setPreviewFile(file)}>Preview</Button>
                  <Button type="button" size="sm" variant="outline" loading={downloading === file.id} disabled={Boolean(downloading)}
                    aria-label={'Download ' + file.fileName} leftIcon={<Download aria-hidden="true" className="h-4 w-4" />} onClick={() => void download(file)}>Download</Button>
                </div>
              </li>)}
            </ul> : <p className="text-sm text-slate-600">No documents were submitted.</p>}
          </section>
        </div>}
        {tab === 'notes' && <InternalNotes id={id} />}
        {tab === 'history' && <StatusHistory id={id} revision={historyRevision} />}
      </>}
      {previewFile && <AdminDocumentPreview key={previewFile.id} applicationId={id} file={previewFile} onClose={()=>setPreviewFile(null)}/> }
      <Modal open={Boolean(confirm)} onClose={() => { if (!saving) setConfirm(null); }} size="sm"
        title={confirm ? statusAction[confirm] || 'Update application' : 'Update application'}
        description={confirm === 'REJECTED' || confirm === 'SHORTLISTED'
          ? 'This status is final in this workflow. Check the application before continuing.'
          : 'Move this submitted application into active review.'}
        footer={<div className="flex justify-end gap-2">
          <Button type="button" size="sm" variant="ghost" disabled={saving} onClick={() => setConfirm(null)}>Cancel</Button>
          <Button type="button" size="sm" loading={saving} disabled={!confirm || !detail?.nextStatuses.includes(confirm)}
            variant={confirm === 'REJECTED' ? 'danger' : 'primary'} onClick={() => void submitStatus()}>Confirm status change</Button>
        </div>}>
        {statusError && <p role="alert" className="text-sm text-red-700">{statusError}</p>}
      </Modal>
    </section>
  </Card>;
}

// Preview only the three supported document formats, over the same authenticated
// attachment endpoint. Never expose the file URL or bearer token to another origin.
function AdminDocumentPreview({applicationId,file,onClose}:{applicationId:string;file:SubmittedDocument;onClose:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [source,setSource]=useState<{url:string;mime:string}|null>(null);
  const [error,setError]=useState('');
  const [revision,setRevision]=useState(0);
  useEffect(()=>{
    const el=dialog.current;if(!el)return;
    const opener=document.activeElement as HTMLElement|null;
    el.showModal();
    return()=>{el.close();if(opener?.isConnected)opener.focus({preventScroll:true});};
  },[]);
  useEffect(()=>{
    const controller=new AbortController();
    let objectUrl:string|undefined;
    setSource(null);setError('');
    void (async()=>{
      try{
        const mime=file.mimeType.toLowerCase();
        if(!['application/pdf','image/png','image/jpeg'].includes(mime)){
          throw new Error('This file type cannot be previewed. Use Download instead.');
        }
        const contents=await adminApplications.download(applicationId,file.id,controller.signal);
        if(controller.signal.aborted)return;
        if(!contents.size || contents.type.toLowerCase().split(';')[0]!==mime)throw new Error('The file format could not be verified. Use Download instead.');
        const bytes=new Uint8Array(await contents.slice(0,8).arrayBuffer());
        if(controller.signal.aborted)return;
        const signatureOk=mime==='application/pdf'?String.fromCharCode(...bytes.slice(0,5))==='%PDF-':
          mime==='image/png'?[137,80,78,71,13,10,26,10].every((byte,index)=>bytes[index]===byte):
          bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
        if(!signatureOk)throw new Error('The file format could not be verified. Use Download instead.');
        objectUrl=URL.createObjectURL(new Blob([contents],{type:mime}));
        setSource({url:objectUrl,mime});
      }catch(e){if(!controller.signal.aborted)setError(e instanceof Error?e.message:'Could not preview this document.');}
    })();
    return()=>{controller.abort();if(objectUrl)URL.revokeObjectURL(objectUrl);};
  },[applicationId,file.id,file.mimeType,revision]);
  return <dialog ref={dialog} aria-labelledby="admin-document-preview-title" onCancel={e=>{e.preventDefault();onClose();}} className="m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-5xl overflow-hidden rounded-xl border border-slate-200 bg-white p-0 shadow-2xl backdrop:bg-slate-900/60">
    <div className="flex max-h-[92dvh] flex-col">
      <header className="flex shrink-0 flex-wrap items-start justify-between gap-3 border-b bg-slate-50 px-4 py-4 sm:px-6">
        <div className="min-w-0 flex-1"><p className="flex items-center gap-1 text-xs font-medium text-blue-700"><LockKeyhole size={14}/> Private document preview</p><h2 id="admin-document-preview-title" className="mt-1 break-all text-lg font-semibold">{file.fileName}</h2><p className="mt-1 text-xs text-slate-600">Only visible to authorized recruitment staff.</p></div>
        <Button type="button" size="sm" variant="outline" onClick={onClose}>Close preview</Button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5">
        {error ? <div role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">{error} <button type="button" className="font-semibold underline" onClick={()=>setRevision(n=>n+1)}>Retry</button></div> :
          !source ? <p role="status" className="p-8 text-center text-sm text-slate-600">Loading private document…</p> :
          source.mime==='application/pdf' ? <iframe title={'PDF preview: '+file.fileName} src={source.url} className="h-[70dvh] min-h-64 w-full rounded-lg border border-slate-200" referrerPolicy="no-referrer"/> :
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={source.url} alt={'Preview: '+file.fileName} className="mx-auto max-h-[70dvh] max-w-full object-contain"/>}
      </div>
      <p className="shrink-0 border-t px-4 py-3 text-xs text-slate-500">If preview is not supported by your browser, close it and choose Download.</p>
    </div>
  </dialog>;
}

function useReviewPage<T>(
  fetchPage: (page: number, signal: AbortSignal) => Promise<ApplicationsPage<T>>, revision: number,
) {
  const [rows, setRows] = useState<T[]>([]);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState(emptyPage);
  const [retry, setRetry] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const request = useRef(0);
  const refresh = useCallback(() => { request.current++; setRetry((value) => value + 1); }, []);
  useEffect(() => {
    const controller = new AbortController();
    const number = ++request.current;
    setLoading(true);
    setError(false);
    fetchPage(page, controller.signal).then((result) => {
      if (controller.signal.aborted || number !== request.current) return;
      const last = Math.max(1, result.pagination.totalPages);
      if (page > last) { setPage(last); return; }
      setRows(result.data);
      setMeta(result.pagination);
      setLoaded(true);
      setLoading(false);
    }, (error) => {
      if (controller.signal.aborted || number !== request.current) return;
      if (error instanceof ApiError && [401, 403, 404].includes(error.statusCode)) {
        setRows([]);
        setMeta(emptyPage);
        setLoaded(false);
      }
      setError(true);
      setLoading(false);
    });
    return () => controller.abort();
  }, [fetchPage, page, revision, retry]);

  const prepend = (row: T) => {
    refresh();
    if (page !== 1) { setPage(1); return; }
    setRows((previous) => [row, ...previous].slice(0, 10));
  };
  return { rows, meta, setPage, refresh, loading, loaded, error, prepend };
}

function Records<T extends { id: string }>({ state, label, empty, render }: {
  state: ReturnType<typeof useReviewPage<T>>;
  label: string;
  empty: string;
  render: (item: T) => ReactNode;
}) {
  return <div className="overflow-hidden rounded-xl border border-brandBorder">
    {state.error && <p role="alert" className="p-3 text-sm text-red-700">
      {state.loaded ? 'Couldn’t refresh. Previously loaded records are still shown.' : 'Couldn’t load records.'}
      {' '}<button type="button" className="font-semibold underline" onClick={state.refresh}>Retry</button>
    </p>}
    {state.loading && !state.loaded && !state.rows.length && <p role="status" className="p-3 text-sm text-slate-600">Loading {label}…</p>}
    {!state.loading && !state.error && !state.rows.length && <p className="p-3 text-sm text-slate-600">{empty}</p>}
    {state.rows.length > 0 && <ol aria-busy={state.loading} className="divide-y divide-brandBorder">
      {state.rows.map((row) => <li key={row.id} className="p-3">{render(row)}</li>)}
    </ol>}
    {state.loaded && <AdminPager data={state.meta} label={label} loading={state.loading || state.error} onPage={state.setPage} />}
  </div>;
}

function InternalNotes({ id }: { id: string }) {
  const fetchPage = useCallback((page: number, signal: AbortSignal) => adminApplications.notes(id, page, signal), [id]);
  const notes = useReviewPage<InternalNote>(fetchPage, 0);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || !text.trim()) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const { data } = await adminApplications.addNote(id, text.trim());
      notes.prepend(data);
      setText('');
      setNotice('Internal note saved.');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Couldn’t save the internal note.');
    } finally { setBusy(false); }
  };
  return <section className="space-y-4 p-5" aria-label="Internal reviewer notes">
    <p className="flex items-center gap-2 text-sm text-slate-700"><LockKeyhole aria-hidden="true" className="h-4 w-4" />
      These notes are for authorized reviewers and are not visible to the applicant.</p>
    <form onSubmit={onSubmit} className="space-y-2">
      <label htmlFor="internal-note-text" className="block text-sm font-semibold">Add an internal note</label>
      <textarea id="internal-note-text" required maxLength={1000} rows={3} value={text} disabled={busy} onChange={(event) => setText(event.target.value)}
        className="w-full rounded-xl border border-brandBorder p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" />
      <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
        <span>{text.length}/1,000 characters</span><Button type="submit" size="sm" loading={busy} disabled={!text.trim()}>Save note</Button>
      </div>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

        {notice && <p role="status" className="text-sm text-green-800">{notice}</p>}
    </form>
    <Records state={notes} label="internal notes" empty="No internal notes yet." render={(note) => <>
      <p className="whitespace-pre-wrap break-words text-sm">{note.text}</p>
      <p className="mt-1 text-xs text-slate-600">{note.actorName || 'Reviewer'} · {formatApplicationDate(note.createdAt)}</p>
    </>} />
  </section>;
}

function StatusHistory({ id, revision }: { id: string; revision: number }) {
  const fetchPage = useCallback((page: number, signal: AbortSignal) => adminApplications.history(id, page, signal), [id]);
  const history = useReviewPage<ReviewHistory>(fetchPage, revision);
  return <section className="space-y-3 p-5" aria-label="Application status history">
    <p className="text-sm text-slate-600">Changes to this application, listed newest first.</p>
    <Records state={history} label="status updates" empty="No status updates yet." render={(entry) => <>
      <p className="text-sm font-semibold">{entry.fromStatus
        ? statusLabels[entry.fromStatus] + ' → ' + statusLabels[entry.toStatus]
        : statusLabels[entry.toStatus]}</p>
      <p className="mt-1 text-xs text-slate-600">{entry.actorName ? entry.actorName + ' · ' : ''}{formatApplicationDate(entry.createdAt)}</p>
    </>} />
  </section>;
}
