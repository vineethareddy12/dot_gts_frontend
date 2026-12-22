'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  actionError, ApplicantWorkspaceError, applicantWorkspace as api, MAX_DOCUMENT_SIZE,
  type ApplicantDocument, type ApplicationDetail, type DocumentKind, type Pager, type Profile, type ProfileResult,
} from './workspace-api';
import { APPLICANT_HOME, applyPath, applicantAuthLink } from './apply-path';
import type { PublicJob } from '../../public-website/jobs/services/publicJobs.service';
import { usePublicJobs } from '../../public-website/jobs/services/usePublicJobs';

const primary = 'rounded-xl bg-primary px-4 py-2.5 font-semibold text-white hover:bg-primary-hover disabled:opacity-60';
const secondary = 'rounded-xl border border-brandBorder px-4 py-2.5 font-semibold text-brandText-primary hover:bg-softblue-50 disabled:opacity-60';
const card = 'rounded-2xl border border-brandBorder bg-white p-5 shadow-sm sm:p-7';
const field = 'mt-1 w-full rounded-xl border border-brandBorder bg-white px-3 py-2.5 text-sm';
const link = 'font-semibold text-primary hover:underline';
const authLink = (next?: string) => <Link href={applicantAuthLink('/login', next)} className={link}>Sign in</Link>;
const formatDate = (date: string) => new Date(date).toLocaleDateString('en-IN');
const statusLabel = {SUBMITTED:'Submitted', UNDER_REVIEW:'Under Review', SHORTLISTED:'Shortlisted', REJECTED:'Rejected'} as const;

function useResource<T>(load: (s: AbortSignal) => Promise<T>) {
  const [value, setValue] = useState<T>();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(true);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setPending(true);
    setError('');
    load(controller.signal).then(next => {
      if (!controller.signal.aborted) setValue(next);
    }).catch(e => {
      if (!controller.signal.aborted) setError(actionError(e,'Could not load this section. Please try again.'));
    }).finally(() => { if (!controller.signal.aborted) setPending(false); });
    return () => controller.abort();
  }, [load, version]);
  return { value, error, pending, refresh: () => setVersion(v => v+1) };
}

function Alert({message,good=false}: {message:string; good?:boolean}) {
  if (!message) return null;
  return <p role={good ? 'status' : 'alert'} className={good ? 'rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800' : 'rounded-xl bg-red-50 p-3 text-sm text-red-800'}>{message}{message.startsWith('Your session ended') ? <> {authLink()}</> : null}</p>;
}

function PageNav({page,change,busy,pagination}: {page:number;change:(p:number)=>void;busy:boolean;pagination?:Pager}) {
  if (!pagination || pagination.totalPages < 1) return null;
  return <nav aria-label="Results pages" className="flex flex-wrap items-center gap-3 border-t border-brandBorder pt-4 text-sm">
    <button type="button" className={secondary} disabled={busy || page <= 1} onClick={() => change(page - 1)}>Previous</button>
    <span aria-live="polite">Page {page} of {pagination.totalPages} · {pagination.total} total</span>
    <button type="button" className={secondary} disabled={busy || page >= pagination.totalPages} onClick={() => change(page + 1)}>Next</button>
  </nav>;
}

function title(name: string, description: string) {
  return <header className="mb-5"><h1 className="text-2xl font-extrabold text-brandText-primary sm:text-3xl">{name}</h1><p className="mt-1 text-sm text-brandText-secondary">{description}</p></header>;
}

function ProfileEditor({saved,onSave}: {saved:ProfileResult;onSave:()=>void}) {
  const original = saved.data;
  const [name,setName] = useState(original.fullName);
  const [phone,setPhone] = useState(original.phone ?? '');
  const [education,setEducation] = useState(original.education ?? '');
  const [skills,setSkills] = useState(original.skills.join(', '));
  const [experience,setExperience] = useState(original.experienceYears?.toString() ?? '');
  const [location,setLocation] = useState(original.location ?? '');
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');
  const [busy,setBusy] = useState(false);
  async function save(e:FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(''); setNotice('');
    const years = experience.trim() === '' ? null : Number(experience);
    const telephone = phone.trim();
    if (name.trim().length < 2 || (saved.phoneRequired && !telephone)) return setError('Complete the required fields.');
    if (telephone && (!/^\+?[0-9 ()-]{7,24}$/.test(telephone) || !/^\d{7,15}$/.test(telephone.replace(/[^0-9]/g,'')))) return setError('Enter a valid phone number, including country code if needed.');
    if (years !== null && (!Number.isFinite(years) || years < 0 || years > 60 || Math.abs(years*10-Math.round(years*10))>0.00001)) return setError('Enter 0 to 60 years, with up to one decimal place.');
    const skillList = skills.split(',').map(s=>s.trim()).filter(Boolean);
    if (skillList.length > 30 || skillList.some(s=>s.length > 60)) return setError('Use up to 30 skills, each at most 60 characters.');
    setBusy(true);
    try {
      const reply = await api.saveProfile({fullName:name.trim(),phone:telephone || null,education:education.trim() || null,skills:skillList,experienceYears:years,location:location.trim() || null});
      setPhone(reply.data.phone ?? ''); setNotice('Profile saved.'); onSave();
    } catch(e) { setError(actionError(e,'Check the profile fields and try again.')); }
    finally { setBusy(false); }
  }
  return <form className={card+' space-y-5'} onSubmit={save} aria-busy={busy}>
    <Alert message={error}/><Alert message={notice} good/>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-semibold">Full name (required)<input className={field} required maxLength={100} value={name} onChange={e=>setName(e.target.value)}/></label>
      <label className="text-sm font-semibold">Account email (required)<input className={field+' bg-slate-50'} readOnly value={original.email}/></label>
      <label className="text-sm font-semibold">Phone ({saved.phoneRequired ? 'required' : 'optional'})<input className={field} type="tel" maxLength={24} required={saved.phoneRequired} value={phone} onChange={e=>setPhone(e.target.value)}/></label>
    </div>
    <details className="border-t border-brandBorder pt-4"><summary className="cursor-pointer font-semibold text-brandText-primary">Optional profile details</summary>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold">Education<input className={field} maxLength={500} value={education} onChange={e=>setEducation(e.target.value)}/></label>
        <label className="text-sm font-semibold">Location<input className={field} maxLength={150} value={location} onChange={e=>setLocation(e.target.value)}/></label>
        <label className="text-sm font-semibold">Experience in years<input className={field} type="number" min={0} max={60} step={0.1} placeholder="0 if you have no experience" value={experience} onChange={e=>setExperience(e.target.value)}/></label>
        <label className="text-sm font-semibold">Skills (separated by commas)<input className={field} maxLength={1850} value={skills} onChange={e=>setSkills(e.target.value)}/></label>
      </div>
    </details>
    <button className={primary} disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button>
  </form>;
}

export function ProfileView(){
  const load = useCallback((signal: AbortSignal)=>api.profile(signal),[]);
  const data=useResource(load);
  return <>{title('My Profile','Save your details once and reuse them when applying.')}
    {data.error && <><Alert message={data.error}/><button className={secondary} onClick={data.refresh}>Try again</button></>}
    {data.value ? <ProfileEditor saved={data.value} onSave={data.refresh}/> : data.pending && <p role="status">Loading profile…</p>}
  </>;
}

async function rawBase64(file:File) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let raw = '';
  for (let i=0;i<bytes.length;i+=8192) raw += String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(raw);
}

function DocumentUploader({onUploaded,onlyResume=false}: {onUploaded:(d:ApplicantDocument)=>void;onlyResume?:boolean}) {
  const [kind,setKind]=useState<DocumentKind>('RESUME');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  async function upload(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form=e.currentTarget;
    const file = new FormData(form).get('file');
    setError('');
    if (!(file instanceof File) || file.size===0) return setError('Choose a file to upload.');
    if (file.size>MAX_DOCUMENT_SIZE) return setError('Choose a file no larger than 3 MB.');
    if (!(kind==='RESUME' ? /\.pdf$/i : /\.(?:pdf|jpe?g|png)$/i).test(file.name)) return setError('Use PDF for a résumé, or PDF, JPG, or PNG for a certificate.');
    setBusy(true);
    try {
      const uploaded=await api.addDocument(kind,file.name,await rawBase64(file));
      form.reset();
      onUploaded(uploaded.data);
    } catch(e) { setError(actionError(e,'Could not upload this document. Check its file type and contents.')); }
    finally { setBusy(false); }
  }
  return <form onSubmit={upload} className="space-y-3 rounded-xl border border-brandBorder bg-softblue-50 p-4" aria-busy={busy}>
    <Alert message={error}/>
    {!onlyResume && <label className="block text-sm font-semibold">Document type<select className={field} value={kind} onChange={e=>setKind(e.target.value as DocumentKind)}><option value="RESUME">Résumé (PDF)</option><option value="CERTIFICATE">Certificate (PDF, JPG, PNG)</option></select></label>}
    <label className="block text-sm font-semibold">{onlyResume ? 'Upload a résumé' : 'Choose a file'}<input name="file" required type="file" accept={kind==='RESUME' ? '.pdf,application/pdf' : '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png'} className="mt-1 block w-full text-sm"/></label>
    <p className="text-xs text-brandText-secondary">Maximum 3 MB per file. Your documents are private.</p>
    <button className={primary} disabled={busy}>{busy ? 'Uploading…' : 'Upload'}</button>
  </form>;
}

export function DocumentsView(){
  const [page,setPage]=useState(1);
  const [notice,setNotice]=useState('');
  const [error,setError]=useState('');
  const [removing,setRemoving]=useState('');
  const [confirm,setConfirm]=useState('');
  const resource=useResource(useCallback((signal:AbortSignal)=>api.documents(page,signal),[page]));
  async function remove(id:string){
    if(removing) return;
    setRemoving(id);setError('');setNotice('');
    try {
      await api.removeDocument(id);
      if(resource.value?.data.length===1 && page>1)setPage(page-1); else resource.refresh();
      setNotice('Document removed.');setConfirm('');
    } catch(e){setError(actionError(e,'This document could not be removed. Documents attached to applications are kept.'));}
    finally{setRemoving('');}
  }
  return <>{title('My Documents','Upload a PDF résumé and any optional certificates. Only you and authorized recruiters can access submitted files.')}
    <div className={card+' space-y-4'}><Alert message={error||resource.error}/><Alert message={notice} good/>
      <DocumentUploader onUploaded={()=>{setNotice('Document uploaded.');setError('');if(page!==1)setPage(1);else resource.refresh();}}/>
      <section aria-busy={resource.pending} className="space-y-3">
        <h2 className="font-semibold">Your saved files</h2>
        {resource.pending&&!resource.value && <p role="status">Loading documents…</p>}
        {!resource.pending&&!resource.error&&resource.value?.data.length===0&&<p className="text-sm text-brandText-secondary">No documents uploaded yet.</p>}
        {resource.value?.data.map(doc=><article key={doc.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-brandBorder pb-3 text-sm">
          <div className="min-w-0"><p className="break-all font-semibold">{doc.fileName}</p><p className="text-xs text-brandText-secondary">{doc.kind==='RESUME'?'Résumé':'Certificate'} · {Math.ceil(doc.sizeBytes/1024)} KB {doc.attached?' · Attached to an application':''}</p></div>
          <div className="flex flex-wrap items-center gap-3"><a className={link} href={api.download(doc.id)}>Download</a>
            {!doc.attached&&(confirm===doc.id? <><button type="button" className="font-semibold text-red-700" onClick={()=>void remove(doc.id)} disabled={Boolean(removing)}>{removing===doc.id?'Removing…':'Confirm removal'}</button><button type="button" className={link} onClick={()=>setConfirm('')}>Cancel</button></>:<button type="button" className="font-semibold text-red-700" onClick={()=>setConfirm(doc.id)}>Remove</button>)}</div>
        </article>)}
        <PageNav page={page} change={setPage} busy={resource.pending} pagination={resource.value?.pagination}/>
      </section>
    </div>
  </>;
}

export function DashboardJobsView(){
  const [page,setPage]=useState(1);
  const [search,setSearch]=useState('');
  const [query,setQuery]=useState('');
  const jobs=usePublicJobs({page,pageSize:10,q:query});
  return <>{title('Open Jobs','Choose an open role and apply without leaving your applicant dashboard.')}
    <form className="mb-5 flex flex-wrap items-end gap-2" onSubmit={e=>{e.preventDefault();setPage(1);setQuery(search.trim());}}>
      <label className="grow text-sm font-semibold">Search jobs<input className={field} value={search} maxLength={120} onChange={e=>setSearch(e.target.value)}/></label>
      <button className={primary}>Search</button>
    </form>
    <div className={card+' space-y-4'}>
      {jobs.status==='loading' && <p role="status">Loading open jobs…</p>}
      {jobs.status==='error'&&<><Alert message="Could not load open jobs."/><button className={secondary} onClick={jobs.retry}>Try again</button></>}
      {jobs.status==='ready' && jobs.jobs.length===0&&<p>No open jobs match your search.</p>}
      {jobs.jobs.map(job=><article key={job.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-brandBorder pb-4"><div><h2 className="font-semibold">{job.title}</h2><p className="text-sm text-brandText-secondary">{job.department} · {job.location}</p></div><Link href={applyPath(job.slug)} className={primary}>Apply Now</Link></article>)}
      <PageNav page={page} change={setPage} busy={jobs.status==='loading'} pagination={jobs.pagination ?? undefined}/>
    </div>
  </>;
}

export function ApplyView({job}: {job:PublicJob}) {
  const [page,setPage]=useState(1);
  const docs=useResource(useCallback((signal:AbortSignal)=>api.documents(page,signal),[page]));
  const profile=useResource(useCallback((signal:AbortSignal)=>api.profile(signal),[]));
  const [resume,setResume]=useState<ApplicantDocument>();
  const [certs,setCerts]=useState<ApplicantDocument[]>([]);
  const [ack,setAck]=useState(false);
  const [review,setReview]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [success,setSuccess]=useState('');
  const profileReady=!!(profile.value?.data.fullName.trim()&&profile.value.data.email&&(!profile.value.phoneRequired||profile.value.data.phone));
  async function submit(e:FormEvent) {
    e.preventDefault();
    if (busy||!review||!resume||!profileReady||!ack||success) return;
    setError('');setBusy(true);
    try {
      const reply=await api.submit(job.id,resume.id,certs.map(doc=>doc.id));
      setSuccess(reply.data.reference);
    } catch(e){
      if(e instanceof ApplicantWorkspaceError && e.code==='ALREADY_APPLIED') setError('You already applied for this role. Check My Applications for your status.');
      else if(e instanceof ApplicantWorkspaceError && e.code==='JOB_NOT_OPEN') setError('This role is no longer accepting applications.');
      else if(e instanceof ApplicantWorkspaceError && e.code==='PROFILE_INCOMPLETE')setError('Finish the required fields in My Profile before applying.');
      else if(e instanceof ApplicantWorkspaceError && e.code==='INVALID_APPLICATION_DOCUMENTS')setError('Check that your selected documents are still available, then choose them again.');
      else setError(actionError(e,'Could not submit your application. Please try again.'));
    } finally {setBusy(false);}
  }
  if(success) return <>{title('Application submitted',job.title)}<section className={card+' space-y-4'}><p role="status">Your reference number is <strong>{success}</strong>.</p><Link href={APPLICANT_HOME+'/applications'} className={link}>Go to My Applications</Link></section></>;
  return <>{title('Apply for '+job.title,job.department+' · '+job.location+' · '+job.workMode)}
    <div className={card+' space-y-5'}><Alert message={error||profile.error||docs.error}/>
      {(!profile.value&&profile.pending)&&<p role="status">Checking your profile…</p>}
      {profile.value&&!profileReady&&<p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm">Complete the required fields in <Link className={link} href={APPLICANT_HOME+'/profile'}>My Profile</Link> first. You can come back to this role afterward.</p>}
      {review ? <form onSubmit={submit} aria-busy={busy} className="space-y-4">
        <h2 className="text-lg font-semibold">Review and submit</h2>
        <dl className="space-y-2 break-words text-sm">
          <div><dt className="font-semibold">Applicant</dt><dd>{profile.value?.data.fullName} · {profile.value?.data.email}</dd></div>
          <div><dt className="font-semibold">Résumé</dt><dd>{resume?.fileName}</dd></div>
          <div><dt className="font-semibold">Certificates (optional)</dt><dd>{certs.map(doc=>doc.fileName).join(', ')||'None selected'}</dd></div>
        </dl>
        <p className="rounded-xl bg-softblue-50 p-3 text-sm">We use your profile and selected files to review this application. Authorized recruitment staff can view the submission and its documents. Later changes to your profile won’t change this submission.</p>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={ack} onChange={e=>setAck(e.target.checked)} className="mt-1"/> I acknowledge how my information and documents will be used for recruitment.</label>
        <div className="flex flex-wrap gap-3"><button type="button" className={secondary} disabled={busy} onClick={()=>{setAck(false);setReview(false);}}>Edit selection</button><button className={primary} disabled={busy||!ack||!profileReady}>{busy?'Submitting…':'Submit application'}</button></div>
      </form> : <>
        <h2 className="text-lg font-semibold">Choose your documents</h2>
        <p className="text-sm text-brandText-secondary">One PDF résumé is required. Certificates are optional.</p>
        <DocumentUploader onlyResume onUploaded={doc=>{setResume(doc);if(page!==1)setPage(1);else docs.refresh();}}/>
        <div className="space-y-2" aria-busy={docs.pending}>
          <p className="break-all text-sm">{resume ? 'Selected résumé: '+resume.fileName : 'No résumé selected'}</p>
          <p className="break-all text-sm">{certs.length} certificate{certs.length===1?'':'s'} selected{certs.length?' — '+certs.map(doc=>doc.fileName).join(', '):''}</p>
          {docs.pending&&!docs.value&&<p role="status">Loading saved documents…</p>}
          {docs.value?.data.map(doc=><label key={doc.id} className="flex items-center gap-2 break-all rounded-xl border border-brandBorder p-2 text-sm">
            {doc.kind==='RESUME'?<input type="radio" name="selected-resume" checked={resume?.id===doc.id} onChange={()=>setResume(doc)}/>:<input type="checkbox" checked={certs.some(d=>d.id===doc.id)} onChange={e=>{if(e.target.checked&&certs.length>=9){setError('Select up to nine certificates.');return;} setError('');setCerts(current=>e.target.checked?[...current,doc]:current.filter(d=>d.id!==doc.id));}}/>}{doc.fileName} <span className="text-xs text-brandText-secondary">({doc.kind==='RESUME'?'résumé':'certificate'})</span>
          </label>)}
          <PageNav page={page} change={setPage} busy={docs.pending} pagination={docs.value?.pagination}/>
        </div>
        <button type="button" className={primary} disabled={!profileReady||!resume} onClick={()=>{setError('');setReview(true);}}>Review application</button>
      </>}
      <p className="text-sm"><Link href={APPLICANT_HOME+'/applications'} className={link}>My Applications</Link> · <Link className={link} href={APPLICANT_HOME+'/documents'}>My Documents</Link></p>
    </div>
  </>;
}

export function ApplicationsView(){
  const [page,setPage]=useState(1);
  const [selected,setSelected]=useState('');
  const [detail,setDetail]=useState<ApplicationDetail>();
  const [detailError,setDetailError]=useState('');
  const [detailBusy,setDetailBusy]=useState(false);
  const data=useResource(useCallback((signal:AbortSignal)=>api.applications(page,signal),[page]));
  useEffect(()=>{
    if(!selected){setDetailBusy(false);setDetail(undefined);return;}
    setDetail(undefined);setDetailError('');setDetailBusy(true);
    const controller=new AbortController();
    api.application(selected,controller.signal).then(reply=>{if(!controller.signal.aborted)setDetail(reply.data);})
      .catch(e=>{if(!controller.signal.aborted)setDetailError(actionError(e,'Could not load this application.'));})
      .finally(()=>{if(!controller.signal.aborted)setDetailBusy(false);});
    return ()=>controller.abort();
  },[selected]);
  return <>{title('My Applications','See your references and where your applications stand.')}
    <div className={card+' space-y-4'}><Alert message={data.error}/>
      {data.pending&&!data.value&&<p role="status">Loading applications…</p>}
      {!data.pending&&!data.error&&data.value?.data.length===0&&<p>No applications yet. <Link href={APPLICANT_HOME+'/jobs'} className={link}>Browse open jobs</Link></p>}
      {data.value?.data.map(row=><article key={row.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-brandBorder pb-4"><div><h2 className="font-semibold">{row.jobTitle}</h2><p className="text-sm text-brandText-secondary">{row.reference} · Submitted {formatDate(row.submittedAt)}</p><p className="text-sm font-semibold">{statusLabel[row.status]}</p></div><button className={secondary} type="button" aria-expanded={selected===row.id} onClick={()=>setSelected(current=>current===row.id?'':row.id)}>{selected===row.id?'Hide details':'View details'}</button></article>)}
      <PageNav page={page} change={next=>{setSelected('');setPage(next);}} busy={data.pending} pagination={data.value?.pagination}/>
      {selected&&<section className="space-y-2 rounded-xl bg-softblue-50 p-4 text-sm" aria-busy={detailBusy}>
        {detailBusy&&<p role="status">Loading application details…</p>}<Alert message={detailError}/>
        {detail&&<><h2 className="font-semibold">{detail.jobTitle} · {detail.reference}</h2><p>{statusLabel[detail.status]} · Updated {formatDate(detail.updatedAt)}</p>
          {detail.profile&&<p>Submitted as {detail.profile.fullName}</p>}
          <ul className="space-y-1">{detail.documents.map(doc=><li key={doc.id}><a className={link} href={api.download(doc.id)}>{doc.fileName}</a></li>)}</ul></>}
      </section>}
    </div>
  </>;
}
