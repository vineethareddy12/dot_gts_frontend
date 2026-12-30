'use client';
import {useLiveRefresh} from '@/lib/liveData';
import {PrivateDocumentPreview} from '@/components/documents/PrivateDocumentPreview';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowRight, BriefcaseBusiness, CheckCircle2, ClipboardList, FileText, MapPin, ShieldCheck, UserRound } from 'lucide-react';
import {
  actionError, ApplicantWorkspaceError, applicantWorkspace as api, MAX_DOCUMENT_SIZE,
  type ApplicantDocument, type ApplicationDetail, type DocumentKind, type Pager, type Profile, type ProfileResult, type EmploymentEntry,
} from './workspace-api';
import { documentLabels, documentRequirementMet, noAdditionalRequirements, mandatoryProfileFields, profileRequirementFields, profileRequirementLabels, requiredValuePresent, supportingDocumentKinds, type ProfileRequirementField } from './applicationRequirements';
import { EmploymentHistoryEditor, EmploymentHistorySummary, historyComplete, displayNotice, displaySalary } from './EmploymentHistory';
import PagedRecruitmentUpdates from './PagedRecruitmentUpdates';
import ApplicantInterviewActions from './ApplicantInterviewActions';
import ApplicantOfferManagement from './ApplicantOfferManagement';
import ApplicantOnboardingManagement from './ApplicantOnboardingManagement';
import {onboardingLabel} from './OnboardingSummary';
import { offerStateLabel } from './OfferSummary';
import { RecruitmentTimeline, interviewLabel } from './RecruitmentTimeline';
import ApplicantPasswordForm from '../auth/ApplicantPasswordForm';
import { isApplicantPhone } from '../auth/applicantAuth.shared';
import { APPLICANT_HOME, applyPath, applicantAuthLink } from './apply-path';
import { getPublicJob,type PublicJob } from '../../public-website/jobs/services/publicJobs.service';
import { usePublicJobs } from '../../public-website/jobs/services/usePublicJobs';

const primary = 'inline-flex items-center justify-center rounded-lg bg-[#174c82] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#103d6b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-50';
const secondary = 'inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50';
const card = 'min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6';
const field = 'mt-1 block w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100';
const link = 'font-semibold text-[#174c82] hover:underline';
const authLink = (next?: string) => <Link href={applicantAuthLink('/login', next)} className={link}>Sign in</Link>;
const formatDate = (date: string) => new Date(date).toLocaleDateString('en-IN');
const statusLabel = {SUBMITTED:'Submitted', UNDER_REVIEW:'Under Review', SHORTLISTED:'Shortlisted', REJECTED:'Rejected'} as const;

function useResource<T>(load: (s: AbortSignal) => Promise<T>, live=true) {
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
  useLiveRefresh(async signal=>{try{const next=await load(signal);if(!signal.aborted){setValue(next);setError('');}}catch(e){if(!signal.aborted&&e instanceof ApplicantWorkspaceError&&e.status===401){setValue(undefined);setError(actionError(e,'Your session ended. Sign in to continue.'));}throw e;}}, {enabled:live&&!pending,key:load,pauseOnInput:true});
  return { value, error, pending, refresh: () => setVersion(v => v+1), replace: (next:T) => {setValue(next);setError('');setVersion(v=>v+1);} };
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
  return <header className="mb-7"><p className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-blue-700">Candidate workspace</p><h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{name}</h1><p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p></header>;
}


function StatusBadge({status}:{status:ApplicationDetail['status']}) {
  const colours = {SUBMITTED:'bg-blue-50 text-blue-800', UNDER_REVIEW:'bg-amber-50 text-amber-800', SHORTLISTED:'bg-emerald-50 text-emerald-800', REJECTED:'bg-red-50 text-red-800'};
  return <span className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-semibold ${colours[status]}`}>{statusLabel[status]}</span>;
}

export function ApplicantOverview({fullName}:{fullName:string}) {
  const profile=useResource(useCallback((signal:AbortSignal)=>api.profile(signal),[]));
  const documents=useResource(useCallback((signal:AbortSignal)=>api.documents(1,signal),[]));
  const applications=useResource(useCallback((signal:AbortSignal)=>api.applications(1,signal),[]));
  const jobs=usePublicJobs({page:1,pageSize:10});
  const offers=useResource(useCallback((signal:AbortSignal)=>api.myOffers(1,signal),[]));
  const p=profile.value?.data;
  const items=p?[
    {label:'Personal details', done:Boolean(p.fullName.trim() && p.email), optional:false},
    {label:'Phone number', done:isApplicantPhone(p.phone), optional:false},
    ...profileRequirementFields.map(field=>({label:profileRequirementLabels[field],done:requiredValuePresent(p[field]),optional:!mandatoryProfileFields.includes(field)})),
    {label:'Employment history',done:historyComplete(p.experienceYears,p.employmentHistory),optional:!(Number(p.experienceYears)>0)},
  ]:[];
  const requiredItems=items.filter(item=>!item.optional);
  const percent=requiredItems.length?Math.round(requiredItems.filter(i=>i.done).length/requiredItems.length*100):null;
  const stats=[
    {label:'My applications',value:applications.error?undefined:applications.value?.pagination.total,icon:ClipboardList,href:'/applications'},
    {label:'Open jobs',value:jobs.status==='error'?undefined:jobs.pagination?.total,icon:BriefcaseBusiness,href:'/jobs'},
    {label:'Saved documents',value:documents.error?undefined:documents.value?.pagination.total,icon:FileText,href:'/documents'},
    {label:'My offers',value:offers.error?undefined:offers.value?.pagination.total,icon:CheckCircle2,href:'/offers'},
  ];
  return <div className="space-y-6">
    <section className="overflow-hidden rounded-2xl bg-[#0b203b] px-6 py-7 text-white sm:flex sm:items-center sm:justify-between sm:gap-4 sm:px-8">
      <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-widest text-blue-200">Your career workspace</p><h1 className="mt-2 break-words text-2xl font-bold sm:text-3xl">Welcome, {p?.fullName??fullName}</h1><p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300">Manage your profile, discover opportunities and track every application in one place.</p></div>
      <Link href={APPLICANT_HOME+'/jobs'} className="mt-5 inline-flex shrink-0 items-center gap-2 rounded-lg bg-white px-4 py-3 text-sm font-semibold text-[#0b203b] sm:mt-0">Explore jobs <ArrowRight size={16}/></Link>
    </section>
    {(documents.error||offers.error)&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">Could not refresh all dashboard counts. <button className="underline" onClick={()=>{documents.refresh();offers.refresh();}}>Retry</button></p>}
    <section aria-label="Applicant summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map(({label,value,icon:Icon,href})=><Link key={href} href={APPLICANT_HOME+href} className={card+' group flex items-start justify-between gap-3 hover:border-blue-300'}><div><p className="text-sm font-medium text-slate-600">{label}</p><p className="mt-2 text-3xl font-bold text-slate-900">{value??'—'}</p></div><span className="rounded-lg bg-blue-50 p-3 text-blue-800 group-hover:bg-blue-100"><Icon size={22} aria-hidden="true"/></span></Link>)}
    </section>
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <section className={card+' space-y-4'}><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-bold">Recent applications</h2><Link className={link+' text-sm'} href={APPLICANT_HOME+'/applications'}>View all →</Link></div><Alert message={applications.error}/>{applications.pending&&!applications.value&&<p role="status" className="text-sm text-slate-500">Loading applications…</p>}
        {applications.value?.data.length===0&&<div className="rounded-xl bg-slate-50 py-8 text-center"><ClipboardList className="mx-auto text-slate-400" size={32}/><p className="mt-3 font-semibold">Your journey starts here</p><p className="mx-3 mt-1 text-sm text-slate-500">Apply for a role to start tracking it here.</p><Link className={link+' mt-3 inline-block text-sm'} href={APPLICANT_HOME+'/jobs'}>Find an opportunity →</Link></div>}
        {applications.value?.data.slice(0,4).map(a=><article key={a.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 py-3 last:border-0"><div className="min-w-0"><p className="break-words font-semibold">{a.jobTitle}</p><p className="mt-1 break-all text-xs text-slate-500">{a.reference} · {formatDate(a.submittedAt)}</p></div><div className="flex items-center gap-2"><div className="flex flex-col items-end gap-1"><StatusBadge status={a.status}/>{a.onboardingState?<span className="text-xs text-blue-800">{onboardingLabel(a.onboardingState)}</span>:a.offerState?<span className="text-xs font-semibold text-emerald-800">{offerStateLabel(a.offerState)}</span>:a.recruitmentOutcome?<span className="text-xs text-blue-800">{a.recruitmentOutcome==='IN_PROGRESS'?(a.interviewStage||'Interview')+' · '+interviewLabel(a.interviewState||'READY_TO_SCHEDULE'):interviewLabel(a.recruitmentOutcome)}</span>:null}</div><Link className={link+' text-xs'} href={APPLICANT_HOME+'/applications?applicationId='+encodeURIComponent(a.id)}>View details →</Link></div></article>)}
      </section>
      <section className={card+' space-y-4'}><div className="flex items-center justify-between"><h2 className="text-lg font-bold">Profile completion</h2><UserRound size={20} className="text-blue-800"/></div>
        <Alert message={profile.error}/>{profile.error&&<button type="button" className={secondary} onClick={profile.refresh}>Try again</button>}{profile.pending&&!profile.value&&<p role="status">Loading profile…</p>}
        {percent!==null&&<><div><div className="mb-2 flex justify-between text-sm font-semibold"><span>{requiredItems.filter(i=>i.done).length} of {requiredItems.length} required</span><span>{percent}%</span></div><div className="h-2 rounded-full bg-slate-200"><div role="progressbar" aria-label="Profile completeness" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="h-2 rounded-full bg-[#174c82]" style={{width:percent+'%'}}/></div></div><ul className="space-y-2.5">{items.map(item=><li key={item.label} className="flex items-center gap-2 text-sm"><CheckCircle2 size={17} className={item.done?'text-emerald-600':'text-slate-300'}/><span className="grow">{item.label}</span><span className="text-xs text-slate-500">{item.done?'Complete':item.optional?'Optional':'Required'}</span></li>)}</ul></>}
        <Link className={secondary+' w-full'} href={APPLICANT_HOME+'/profile'}>Manage profile</Link><p className="flex items-center gap-2 text-xs text-slate-500"><ShieldCheck size={16}/>Your saved details remain private.</p>
      </section>
    </div>
    <section className={card+' space-y-4'}><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-bold">Open opportunities</h2><Link className={link+' text-sm'} href={APPLICANT_HOME+'/jobs'}>All jobs →</Link></div>
      {jobs.status==='loading'&&<p role="status" className="text-sm text-slate-500">Loading jobs…</p>}{jobs.status==='error'&&<><Alert message="Could not load open jobs."/><button className={secondary} onClick={jobs.retry}>Try again</button></>}
      {jobs.status==='ready'&&jobs.jobs.length===0&&<p className="text-sm text-slate-500">No open vacancies right now.</p>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{jobs.jobs.slice(0,3).map(job=><article key={job.id} className="min-w-0 rounded-xl border border-slate-200 p-4"><span className="mb-3 inline-flex rounded-lg bg-blue-50 p-2 text-blue-800"><BriefcaseBusiness size={20}/></span><h3 className="text-sm break-words font-semibold">{job.title}</h3><p className="mt-1 text-xs text-slate-600">{job.department} · {job.location}</p><Link href={applyPath(job.slug)} className={link+' mt-4 inline-flex items-center gap-2 text-sm'}>Apply Now <ArrowRight size={14}/></Link></article>)}</div>
    </section>
  </div>;
}

function ProfileEditor({saved,onSave,onCancel,requiredForJob=[]}: {saved:ProfileResult;onSave:(result:ProfileResult)=>void;onCancel?:()=>void;requiredForJob?:ProfileRequirementField[]}) {
  const original = saved.data;
  const [name,setName] = useState(original.fullName);
  const [phone,setPhone] = useState(original.phone ?? '');
  const [education,setEducation] = useState(original.education ?? '');
  const [skills,setSkills] = useState(original.skills.join(', '));
  const [experience,setExperience] = useState(original.experienceYears?.toString() ?? '');
  const [location,setLocation] = useState(original.location ?? '');
  const [college,setCollege] = useState(original.college ?? '');
  const [graduationYear,setGraduationYear] = useState(original.graduationYear?.toString() ?? '');
  const [employer,setEmployer] = useState(original.employer ?? '');
  const [linkedinUrl,setLinkedinUrl] = useState(original.linkedinUrl ?? '');
  const [githubUrl,setGithubUrl] = useState(original.githubUrl ?? '');
  const [portfolioUrl,setPortfolioUrl] = useState(original.portfolioUrl ?? '');
  const [noticePeriod,setNoticePeriod] = useState(original.noticePeriodDays?.toString()??'');
  const [salary,setSalary] = useState(original.expectedSalaryAnnual?.toString()??'');
  const [history,setHistory] = useState<EmploymentEntry[]>(original.employmentHistory??[]);
  const roleMarker = (field:ProfileRequirementField) => mandatoryProfileFields.includes(field)?<span className="text-red-700">*</span>:<span className="text-xs font-normal text-slate-500">(optional)</span>;
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');
  const [busy,setBusy] = useState(false);
  const [dirty,setDirty]=useState(false);
  useEffect(()=>{if(dirty||busy)return;setName(original.fullName);setPhone(original.phone??'');setEducation(original.education??'');setSkills(original.skills.join(', '));setExperience(original.experienceYears?.toString()??'');setLocation(original.location??'');setCollege(original.college??'');setGraduationYear(original.graduationYear?.toString()??'');setEmployer(original.employer??'');setLinkedinUrl(original.linkedinUrl??'');setGithubUrl(original.githubUrl??'');setPortfolioUrl(original.portfolioUrl??'');setNoticePeriod(original.noticePeriodDays?.toString()??'');setSalary(original.expectedSalaryAnnual?.toString()??'');setHistory(original.employmentHistory??[]);},[original,dirty,busy]);
  async function save(e:FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(''); setNotice('');
    const years = experience.trim() === '' ? null : Number(experience);
    const telephone = phone.trim();
    const graduation = graduationYear.trim()===''?null:Number(graduationYear);
    if(graduation!==null&&(!Number.isInteger(graduation)||graduation<1900||graduation>2100))return setError('Enter a valid graduation year.');
    for(const value of [linkedinUrl,githubUrl,portfolioUrl]) {
      if(!value.trim())continue;
      try {const u=new URL(value.trim());if(u.protocol!=='https:'||u.username||u.password)throw Error();} catch {return setError('Professional links must be valid HTTPS URLs.');}
    }
    if (name.trim().length < 2) return setError('Complete the required fields.');
    if (!isApplicantPhone(telephone)) return setError('Enter a valid phone number, including country code if needed.');
    if (years !== null && (!Number.isFinite(years) || years < 0 || years > 60 || Math.abs(years*10-Math.round(years*10))>0.00001)) return setError('Enter 0 to 60 years, with up to one decimal place.');
    const skillList = skills.split(',').map(s=>s.trim()).filter(Boolean);
    const noticePeriodDays=noticePeriod.trim()===''?null:Number(noticePeriod);
    const expectedSalaryAnnual=salary.trim()===''?null:Number(salary);
    if(noticePeriodDays===null||!Number.isInteger(noticePeriodDays)||noticePeriodDays<0||noticePeriodDays>365)return setError('Enter a notice period in days, from 0 (Immediate joiner) to 365.');
    if(expectedSalaryAnnual!==null&&(!Number.isInteger(expectedSalaryAnnual)||expectedSalaryAnnual<1||expectedSalaryAnnual>100000000))return setError('Enter a valid annual salary in INR, or leave it blank.');
    if(!historyComplete(years,history))return setError('Complete employment history, including dates and responsibilities, for each experience entry.');
    const values = {education,college,graduationYear:graduation,skills:skillList,experienceYears:years,employer,location,linkedinUrl,noticePeriodDays};
    const missing = mandatoryProfileFields.filter(key=>!requiredValuePresent(values[key as keyof typeof values]));
    if(missing.length)return setError('Complete all required fields: '+missing.map(key=>profileRequirementLabels[key]).join(', ')+'.');
    if (skillList.length > 30 || skillList.some(s=>s.length > 60)) return setError('Use up to 30 skills, each at most 60 characters.');
    setBusy(true);
    try {
      const reply = await api.saveProfile({fullName:name.trim(),phone:telephone,education:education.trim() || null,skills:skillList,experienceYears:years,location:location.trim() || null,college:college.trim()||null,graduationYear:graduation,employer:employer.trim()||null,linkedinUrl:linkedinUrl.trim()||null,githubUrl:githubUrl.trim()||null,portfolioUrl:portfolioUrl.trim()||null,noticePeriodDays,expectedSalaryAnnual,employmentHistory:history});
      setPhone(reply.data.phone ?? '');setDirty(false); setNotice('Profile saved.'); onSave(reply);
    } catch(e) { setError(actionError(e,'Check the profile fields and try again.')); }
    finally { setBusy(false); }
  }
  return <form className={card+' space-y-5'} onSubmit={save} onChange={()=>setDirty(true)} data-live-dirty={dirty?'true':undefined} aria-busy={busy}>
    <div className="flex items-start gap-3"><span className="rounded-lg bg-blue-50 p-2.5 text-blue-800"><UserRound size={22}/></span><div><h2 className="text-lg font-bold">Personal Details</h2><p className="mt-1 text-xs leading-relaxed text-slate-500">Maintain your contact details for future applications.</p></div></div>
    <Alert message={error}/><Alert message={notice} good/>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-semibold">Full name <span className="text-red-700">*</span><input className={field} required maxLength={100} value={name} onChange={e=>setName(e.target.value)}/></label>
      <label className="text-sm font-semibold">Account email <span className="text-red-700">*</span><input className={field+' bg-slate-50'} readOnly value={original.email}/><span className="mt-1 block text-xs font-normal text-slate-500">Your sign-in email cannot be edited here.</span></label>
      <label className="text-sm font-semibold">Phone number <span className="text-red-700">*</span><input className={field} type="tel" maxLength={24} required autoComplete="tel" placeholder="Include country code if needed" value={phone} onChange={e=>setPhone(e.target.value)}/></label>
    </div>
    <section className="border-t border-slate-200 pt-5"><div className="mb-4 flex items-start gap-3"><span className="rounded-lg bg-blue-50 p-2.5 text-blue-800"><BriefcaseBusiness size={22}/></span><div><h2 className="text-lg font-bold text-slate-900">Professional Details</h2><p className="mt-1 text-xs text-slate-500">Complete the required professional details before applying.</p></div></div>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold">Highest qualification {roleMarker("education")}<input className={field} maxLength={500} required value={education} onChange={e=>setEducation(e.target.value)}/></label>
        <label className="text-sm font-semibold">Current location {roleMarker("location")}<input className={field} maxLength={150} required value={location} onChange={e=>setLocation(e.target.value)}/></label>
        <label className="text-sm font-semibold">Total experience (years) {roleMarker("experienceYears")}<input className={field} type="number" min={0} max={60} step={0.1} placeholder="0 if you have no experience" required value={experience} onChange={e=>setExperience(e.target.value)}/></label>
        <label className="text-sm font-semibold">Technical skills (separated by commas) {roleMarker("skills")}<input className={field} maxLength={1850} required value={skills} onChange={e=>setSkills(e.target.value)}/></label>
        <label className="text-sm font-semibold">College or university {roleMarker('college')}<input className={field} maxLength={250} required value={college} onChange={e=>setCollege(e.target.value)}/></label>
        <label className="text-sm font-semibold">Graduation year {roleMarker('graduationYear')}<input className={field} type="number" min={1900} max={2100} step={1} placeholder="Completed or expected" required value={graduationYear} onChange={e=>setGraduationYear(e.target.value)}/></label>
        <div className="sm:col-span-2"><label className="block text-sm font-semibold">Current or previous employer {roleMarker('employer')}<input className={field} maxLength={250} required value={employer} disabled={employer==='No previous employer'} onChange={e=>setEmployer(e.target.value)} placeholder="Employer name or self-employed"/></label><label className="mt-2 flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={employer==='No previous employer'} onChange={e=>setEmployer(e.target.checked?'No previous employer':'')}/> No previous employer / fresher</label></div>
      </div>
    </section>
    <section className="border-t border-slate-200 pt-5"><h2 className="text-lg font-bold">Professional links</h2><p className="mt-1 text-xs text-slate-500">LinkedIn is required. GitHub and portfolio links are optional.</p>
      <div className="mt-4 grid gap-4">
        <label className="text-sm font-semibold">LinkedIn profile {roleMarker('linkedinUrl')}<input className={field} type="url" maxLength={500} placeholder="https://www.linkedin.com/in/..." required value={linkedinUrl} onChange={e=>setLinkedinUrl(e.target.value)}/></label>
        <label className="text-sm font-semibold">GitHub profile {roleMarker('githubUrl')}<input className={field} type="url" maxLength={500} placeholder="https://github.com/..." value={githubUrl} onChange={e=>setGithubUrl(e.target.value)}/></label>
        <label className="text-sm font-semibold">Portfolio URL {roleMarker('portfolioUrl')}<input className={field} type="url" maxLength={500} placeholder="https://..." value={portfolioUrl} onChange={e=>setPortfolioUrl(e.target.value)}/></label>

        <label className="text-sm font-semibold">Notice period / availability {roleMarker('noticePeriodDays')}<input className={field} type="number" min={0} max={365} step={1} required placeholder="0 for immediate joiner" value={noticePeriod} onChange={e=>setNoticePeriod(e.target.value)}/><span className="block text-xs font-normal text-slate-500 mt-1">Days until you can join. Enter 0 if immediately available.</span></label>
        <label className="text-sm font-semibold">Expected annual salary (INR) {roleMarker('expectedSalaryAnnual')}<input className={field} type="number" min={1} max={100000000} step={1} placeholder="e.g. 600000" value={salary} onChange={e=>setSalary(e.target.value)}/><span className="block text-xs font-normal text-slate-500 mt-1">Optional CTC expectation in rupees per year.</span></label>
      </div>
    </section>
    <EmploymentHistoryEditor entries={history} onChange={v=>{setDirty(true);setHistory(v);}} required={Number(experience)>0}/>
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4"><p className="text-xs text-slate-500">* Required fields</p><div className="flex flex-wrap gap-2">{onCancel&&<button type="button" className={secondary} disabled={busy} onClick={onCancel}>Cancel</button>}<button className={primary} disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button></div></div>
  </form>;
}

export function ProfileView({returnTo,requiredForJob=[]}:{returnTo?:string;requiredForJob?:ProfileRequirementField[]}={}){
  const load = useCallback((signal: AbortSignal)=>api.profile(signal),[]);
  const data=useResource(load);
  return <>{title('My Profile','Save your details once and reuse them when applying.')}
    {data.error && <><Alert message={data.error}/><button className={secondary} onClick={data.refresh}>Try again</button></>}
    {data.value ? <>
      <section className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex min-w-0 items-center gap-4"><span aria-hidden="true" className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#0b203b] text-xl font-bold text-white">{data.value.data.fullName.trim().split(/\s+/).slice(0,2).map(s=>s[0]?.toUpperCase()).join('')}</span><div className="min-w-0"><h2 className="break-words text-xl font-bold">{data.value.data.fullName}</h2><p className="mt-1 break-all text-sm text-slate-600">{data.value.data.email}</p><p className="mt-1 text-xs font-medium text-slate-500">Applicant account</p></div></div>
        <div className="flex flex-wrap items-center gap-3"><span className={`rounded-full px-3 py-1 text-xs font-semibold ${isApplicantPhone(data.value.data.phone)&&mandatoryProfileFields.every(key=>requiredValuePresent(data.value!.data[key]))&&historyComplete(data.value.data.experienceYears,data.value.data.employmentHistory)?'bg-emerald-50 text-emerald-800':'bg-amber-50 text-amber-800'}`}>{isApplicantPhone(data.value.data.phone)&&mandatoryProfileFields.every(key=>requiredValuePresent(data.value!.data[key]))&&historyComplete(data.value.data.experienceYears,data.value.data.employmentHistory)?'Required profile complete':'Required profile incomplete'}</span><a href="#account-security" className={secondary}>Account Security</a></div>
      </section>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <ProfileEditor saved={data.value} onSave={data.replace} requiredForJob={requiredForJob}/>
        <ApplicantPasswordForm/>
      </div>
    </> : data.pending && <p role="status">Loading profile…</p>}
    {returnTo&&<div className="mt-4 flex justify-end"><Link href={returnTo} className={primary}>Return to application <ArrowRight size={16} className="ml-2"/></Link></div>}
  </>;
}

async function rawBase64(file:File) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let raw = '';
  for (let i=0;i<bytes.length;i+=8192) raw += String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(raw);
}

function SavedDocumentPreview({doc}:{doc:ApplicantDocument}){
 return <PrivateDocumentPreview fileName={doc.fileName} mimeType={doc.mimeType} href={api.download(doc.id)}/>;
}
function DocumentUploader({onUploaded,onlyResume=false,initialKind='RESUME',lockedKind=false}: {onUploaded:(d:ApplicantDocument)=>void;onlyResume?:boolean;initialKind?:DocumentKind;lockedKind?:boolean}) {
  const [kind,setKind]=useState<DocumentKind>(initialKind);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [selectedFile,setSelectedFile]=useState<File|null>(null);
  async function upload(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form=e.currentTarget;
    const file = new FormData(form).get('file');
    setError('');
    if (!(file instanceof File) || file.size===0) return setError('Choose a file to upload.');
    if (file.size>MAX_DOCUMENT_SIZE) return setError('Choose a file no larger than 3 MB.');
    if (!(kind==='RESUME' ? /\.pdf$/i : /\.(?:pdf|jpe?g|png)$/i).test(file.name)) return setError('Use PDF for a résumé, or PDF, JPG, or PNG for supporting documents.');
    setBusy(true);
    try {
      const uploaded=await api.addDocument(kind,file.name,await rawBase64(file));
      form.reset();setSelectedFile(null);
      onUploaded(uploaded.data);
    } catch(e) { setError(actionError(e,'Could not upload this document. Check its file type and contents.')); }
    finally { setBusy(false); }
  }
  return <form onSubmit={upload} className="space-y-4 rounded-xl border border-dashed border-blue-300 bg-blue-50/60 p-5" aria-busy={busy}>
    <div className="flex items-center gap-3"><span className="rounded-lg bg-white p-2 text-blue-800"><FileText size={22}/></span><div><h3 className="text-sm font-semibold text-slate-900">Add a document</h3><p className="text-xs text-slate-600">Select a file and upload it securely</p></div></div><Alert message={error}/>
    {!onlyResume && <label className="block text-sm font-semibold">Document type<select className={field} value={kind} disabled={busy||lockedKind} onChange={e=>setKind(e.target.value as DocumentKind)}><option value="RESUME">Résumé / CV (PDF)</option>{supportingDocumentKinds.map(value=><option key={value} value={value}>{documentLabels[value]} (PDF, JPG, PNG)</option>)}</select></label>}
    <label className="block text-sm font-semibold">{onlyResume ? 'Upload a résumé' : 'Choose a file'}<input name="file" required type="file" accept={kind==='RESUME' ? '.pdf,application/pdf' : '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png'} className="mt-2 block w-full min-w-0 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:font-semibold file:text-blue-800" onChange={e=>setSelectedFile(e.target.files?.[0]??null)}/></label>
    {selectedFile&&<PrivateDocumentPreview key={selectedFile.name+selectedFile.lastModified} fileName={selectedFile.name} mimeType={selectedFile.type} file={selectedFile} label="Preview selected file"/>}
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
  const [replacement,setReplacement]=useState<ApplicantDocument>();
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
  return <>{title('My Documents','Upload PDF résumés, educational, internship and experience certificates, or other supporting documents. Submitted files are private to you and authorized recruiters.')}
    <div className={card+' space-y-4'}><Alert message={error||resource.error}/><Alert message={notice} good/>
      {replacement&&<div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm"><div>Upload a replacement for <strong className="break-all">{replacement.fileName}</strong>. The original remains until you remove it.</div><button type="button" className={link} onClick={()=>setReplacement(undefined)}>Cancel replacement</button></div>}
      <DocumentUploader key={replacement?.id??'new'} initialKind={replacement?.kind??'RESUME'} lockedKind={Boolean(replacement)} onUploaded={()=>{setNotice(replacement?'Replacement uploaded. You may now remove the original if it is no longer needed.':'Document uploaded.');setReplacement(undefined);setError('');if(page!==1)setPage(1);else resource.refresh();}}/>
      <section aria-busy={resource.pending} className="space-y-3">
        <h2 className="text-lg font-bold">Your saved files</h2>
        {resource.pending&&!resource.value && <p role="status">Loading documents…</p>}
        {!resource.pending&&!resource.error&&resource.value?.data.length===0&&<p className="text-sm text-brandText-secondary">No documents uploaded yet.</p>}
        {resource.value?.data.map(doc=><article key={doc.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-brandBorder pb-3 text-sm">
          <div className="min-w-0"><p className="break-all font-semibold">{doc.fileName}</p><p className="text-xs text-brandText-secondary">{documentLabels[doc.kind]} · {Math.ceil(doc.sizeBytes/1024)} KB {doc.attached?' · Attached to an application':''}</p></div>
          <div className="flex flex-wrap items-center gap-3"><SavedDocumentPreview doc={doc}/><a className={link} href={api.download(doc.id)}>Download</a>
            {!doc.attached&&<button type="button" className={link} onClick={()=>{setNotice('');setReplacement(doc);}}>Replace</button>}
            {!doc.attached&&(confirm===doc.id? <><button type="button" className="font-semibold text-red-700" onClick={()=>void remove(doc.id)} disabled={Boolean(removing)}>{removing===doc.id?'Removing…':'Confirm removal'}</button><button type="button" className={link} onClick={()=>setConfirm('')}>Cancel</button></>:<button type="button" className="font-semibold text-red-700" onClick={()=>setConfirm(doc.id)}>Remove</button>)}</div>
        </article>)}
        <PageNav page={page} change={setPage} busy={resource.pending||Boolean(resource.error)} pagination={resource.value?.pagination}/>
      </section>
    </div>
  </>;
}

export function DashboardJobsView(){
  const [page,setPage]=useState(1);
  const [search,setSearch]=useState('');
  const [query,setQuery]=useState('');
  const jobs=usePublicJobs({page,pageSize:10,q:query});
  return <>{title('Find Jobs','Choose an open role and apply without leaving your applicant dashboard.')}
    <form className="mb-5 flex flex-wrap items-end gap-2" onSubmit={e=>{e.preventDefault();setPage(1);setQuery(search.trim());}}>
      <label className="grow text-sm font-semibold">Search jobs<input placeholder="Job title, department or keyword" className={field} value={search} maxLength={120} onChange={e=>setSearch(e.target.value)}/></label>
      <button className={primary}>Search</button>
    </form>
    <div className={card+' space-y-4'}>
      {jobs.status==='loading' && <p role="status">Loading open jobs…</p>}
      {jobs.status==='error'&&<><Alert message="Could not load open jobs."/><button className={secondary} onClick={jobs.retry}>Try again</button></>}
      {jobs.status==='ready' && jobs.jobs.length===0&&<p>No open jobs match your search.</p>}
      {jobs.jobs.map(job=><article key={job.id} className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-slate-200 p-4 sm:p-5"><div className="flex min-w-0 flex-1 items-start gap-3"><span className="rounded-lg bg-blue-50 p-3 text-blue-800"><BriefcaseBusiness size={21}/></span><div className="min-w-0"><h2 className="break-words text-lg font-semibold">{job.title}</h2><p className="mt-1 text-sm text-slate-600">{job.department}</p><div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-600"><span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1"><MapPin size={13}/>{job.location}</span><span className="rounded-full bg-slate-100 px-2.5 py-1">{job.employmentType}</span><span className="rounded-full bg-slate-100 px-2.5 py-1">{job.workMode}</span></div></div></div><Link href={applyPath(job.slug)} className={primary}>Apply Now <ArrowRight className="ml-2" size={16}/></Link></article>)}
      <PageNav page={page} change={setPage} busy={jobs.status!=='ready'} pagination={jobs.pagination ?? undefined}/>
    </div>
  </>;
}

function ProfileSnapshot({profile}:{profile:Profile}) {
  return <><dl className="grid gap-3 text-sm sm:grid-cols-2">
    {([['Full name',profile.fullName],['Email address',profile.email],['Phone number',profile.phone],...profileRequirementFields.map(key=>[profileRequirementLabels[key],key==='noticePeriodDays'?displayNotice(profile.noticePeriodDays):key==='expectedSalaryAnnual'?displaySalary(profile.expectedSalaryAnnual):Array.isArray(profile[key])?(profile[key] as string[]).join(', '):profile[key]])] as [string,string|number|null|undefined][]).map(([label,value])=><div key={label} className="min-w-0 rounded-lg border border-slate-200 bg-slate-50 p-3"><dt className="text-xs font-semibold text-slate-500">{label}</dt><dd className="mt-1 break-words font-medium text-slate-900">{value===null||value===undefined||value===''?'Not provided':value}</dd></div>)}
  </dl><EmploymentHistorySummary entries={profile.employmentHistory} /></>;
}

export function ApplyView({job:initialJob}: {job:PublicJob}) {
  const [job,setJob]=useState(initialJob);const [roleClosed,setRoleClosed]=useState(false);
  const requirements={...(job.applicationRequirements??noAdditionalRequirements()),profileFields:mandatoryProfileFields};
  const [page,setPage]=useState(1);
  const docs=useResource(useCallback((signal:AbortSignal)=>api.documents(page,signal),[page]));
  const profile=useResource(useCallback((signal:AbortSignal)=>api.profile(signal),[]));
  const [resume,setResume]=useState<ApplicantDocument>();
  const [supporting,setSupporting]=useState<ApplicantDocument[]>([]);
  const [ack,setAck]=useState(false);
  const [step,setStep]=useState(0);
  const [editingProfile,setEditingProfile]=useState(false);
  const [profileNotice,setProfileNotice]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [success,setSuccess]=useState('');
  const [blocked,setBlocked]=useState(false);
  useLiveRefresh(async signal=>{const fresh=await getPublicJob(initialJob.id,signal);if(signal.aborted)return;setRoleClosed(!fresh);if(fresh)setJob(fresh);},{enabled:!success&&!busy&&!editingProfile,key:initialJob.id,pauseOnInput:true});
  const p=profile.value?.data;
  const missingProfile=p?[...(!p.fullName.trim()?['Full name']:[]),...(!p.email?['Email address']:[]),...(!isApplicantPhone(p.phone)?['Phone number']:[]),...requirements.profileFields.filter(key=>!requiredValuePresent(p[key])).map(key=>profileRequirementLabels[key]),...(!historyComplete(p.experienceYears,p.employmentHistory)?['Employment history']:[])]:[];
  const profileReady=Boolean(p&&!missingProfile.length&&!profile.error&&!profile.pending);
  const missingDocs=requirements.documentKinds.filter(kind=>!documentRequirementMet(kind,supporting.map(d=>d.kind)));
  const docsReady=Boolean(resume&&!missingDocs.length&&!docs.error&&!docs.pending);
  function go(next:number){setError('');setAck(false);setEditingProfile(false);setProfileNotice('');setStep(next);}
  async function submit(e:FormEvent) {
    e.preventDefault();
    if (busy||step!==3||!resume||!profileReady||!docsReady||!ack||success||blocked||roleClosed) return;
    setError('');setBusy(true);
    try {
      const reply=await api.submit(job.id,resume.id,supporting.map(doc=>doc.id));
      setSuccess(reply.data.reference);
    } catch(e){
      if(e instanceof ApplicantWorkspaceError && e.code==='ALREADY_APPLIED'){setBlocked(true);setError('You already applied for this role. Check My Applications for your status.');}
      else if(e instanceof ApplicantWorkspaceError && e.code==='JOB_NOT_OPEN'){setBlocked(true);setError('This role is no longer accepting applications.');}
      else if(e instanceof ApplicantWorkspaceError && e.code==='PROFILE_INCOMPLETE'){setStep(1);setAck(false);profile.refresh();setError('Required profile information is incomplete. The recruiter may have updated this role. Refresh the role if needed.');}
      else if(e instanceof ApplicantWorkspaceError && e.code==='REQUIRED_DOCUMENTS_MISSING'){setStep(2);setAck(false);setError('Attach all required supporting documents. Refresh the job if its requirements have changed.');}
      else if(e instanceof ApplicantWorkspaceError && e.code==='INVALID_APPLICATION_DOCUMENTS'){setStep(2);setAck(false);setResume(undefined);setSupporting([]);docs.refresh();setError('Check that your selected documents are still available, then choose them again.');}
      else setError('Submission could not be confirmed. Check My Applications for an existing reference before trying again.');
    } finally {setBusy(false);}
  }
  if(success) return <>{title('Application submitted',job.title)}<section className={card+' space-y-4'}><CheckCircle2 className="text-emerald-600" size={42}/><p role="status">Your reference number is <strong className="break-all">{success}</strong>.</p><Link href={APPLICANT_HOME+'/applications'} className={primary}>Go to My Applications</Link></section></>;
  return <><Link href={APPLICANT_HOME+'/jobs'} className={link+' mb-4 inline-block text-sm'}>← Back to Find Jobs</Link>{title('Apply for '+job.title,job.department+' · '+job.location+' · '+job.workMode)}
    <ol aria-label="Application progress" className="mb-5 grid gap-2 sm:grid-cols-4">{['Review job','Applicant profile','Documents','Review & submit'].map((label,index)=><li key={label} aria-current={step===index?'step':undefined} className={`flex items-center gap-2 rounded-lg border px-3 py-3 text-sm font-semibold ${step===index?'border-blue-400 bg-blue-50 text-blue-900':'border-slate-200 bg-white text-slate-600'}`}><span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs ${index<step?'bg-emerald-100 text-emerald-700':index===step?'bg-blue-800 text-white':'bg-slate-100 text-slate-600'}`}>{index<step?'✓':index+1}</span>{label}</li>)}</ol>
    {roleClosed&&<Alert message="This role is no longer accepting applications. You can still review your saved details."/>}
    <div className={card+' space-y-5'}><Alert message={error}/>
      {step===0&&<>
        <h2 className="text-lg font-bold">Job overview</h2>
        <div className="grid gap-3 text-sm sm:grid-cols-3">{[['Employment',job.employmentType],['Experience',job.experience],['Deadline (India)',job.deadline??'No fixed deadline'],['Openings',job.openings],['Salary',job.salaryRange??'Not disclosed']].map(([label,value])=><div key={label} className="rounded-lg border p-3"><p className="text-xs font-semibold text-slate-500">{label}</p><p className="mt-1 font-medium">{value}</p></div>)}</div>
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{job.summary}</p>
        {([['Responsibilities',job.responsibilities],['Qualifications',job.qualifications],['Technical skills',job.technicalSkills]] as const).map(([label,items])=>Boolean(items?.length)&&<section key={label}><h3 className="text-sm font-semibold">{label}</h3><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">{items.map((value,i)=><li key={i}>{value}</li>)}</ul></section>)}
        <section className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm"><h3 className="text-sm font-semibold">Required to apply</h3><p className="mt-2">Full name, email, phone number and a PDF résumé. You must provide the profile information below before continuing. Employment history is required for experienced applicants; expected salary is optional.</p>{requirements.profileFields.length>0&&<p className="mt-2">Required profile details: {requirements.profileFields.map(key=>profileRequirementLabels[key]).join(', ')}.</p>}{requirements.documentKinds.length>0&&<p className="mt-2">Supporting documents: {requirements.documentKinds.map(kind=>kind==='CERTIFICATE'?'Any certificate':documentLabels[kind]).join(', ')}.</p>}</section>
        <button className={primary} type="button" onClick={()=>go(1)}>Continue to profile <ArrowRight size={16} className="ml-2"/></button>
      </>}
      {step===1&&<>
        <h2 className="text-lg font-bold">Review your applicant profile</h2><p className="text-sm text-slate-600">These saved details will be included in this application. Update missing information before proceeding.</p>
        <Alert message={profile.error}/>{profile.error&&<button type="button" className={secondary} onClick={profile.refresh}>Try again</button>}{profile.pending&&!p&&<p role="status">Loading your profile…</p>}
        <Alert message={profileNotice} good/>
        {p&&missingProfile.length>0&&<p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Complete all required profile fields: {missingProfile.join(', ')}.</p>}
        {editingProfile&&profile.value ? <section aria-label="Edit applicant profile"><p className="mb-3 text-sm font-semibold text-slate-700">Update your saved details here. You will stay on this job application.</p><ProfileEditor saved={profile.value} requiredForJob={requirements.profileFields} onCancel={()=>setEditingProfile(false)} onSave={saved=>{profile.replace(saved);setEditingProfile(false);setProfileNotice('Profile saved. Review your details, then continue to documents.');}}/></section>
          : <>{p&&<ProfileSnapshot profile={p}/>}<div className="flex flex-wrap gap-3"><button type="button" className={secondary} onClick={()=>go(0)}>Back</button><button type="button" className={secondary} disabled={!profile.value||profile.pending} onClick={()=>{setProfileNotice('');setEditingProfile(true);}}>Edit profile</button><button type="button" className={primary} disabled={!profileReady} onClick={()=>go(2)}>Continue to documents</button></div></>}
      </>}
      {step===2&&<>
        <h2 className="text-lg font-bold">Select or upload documents</h2><p className="text-sm text-slate-600">Select one PDF résumé, any role-required certificates, and additional relevant supporting files (up to nine).</p>
        <section className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm"><h3 className="text-sm font-semibold">Required documents</h3><div className="flex flex-wrap items-center justify-between gap-2"><p className={resume?'text-emerald-800':'text-amber-800'}>{resume?'✓':'○'} Résumé / CV: {resume?.fileName??'Not selected'}</p>{resume&&<SavedDocumentPreview doc={resume}/>}</div>{requirements.documentKinds.map(kind=><p key={kind} className={missingDocs.includes(kind)?'text-amber-800':'text-emerald-800'}>{missingDocs.includes(kind)?'○':'✓'} {kind==='CERTIFICATE'?'Any certificate':documentLabels[kind]}</p>)}</section>
        <DocumentUploader onUploaded={doc=>{if(doc.kind==='RESUME')setResume(doc);else if(supporting.length<9)setSupporting(current=>[...current,doc]);if(page!==1)setPage(1);else docs.refresh();}}/>
        <Alert message={docs.error}/>{docs.error&&<button className={secondary} type="button" onClick={docs.refresh}>Try again</button>}
        <div className="space-y-2" aria-busy={docs.pending}><h3 className="text-sm font-semibold">Saved documents</h3>
          {docs.pending&&!docs.value&&<p role="status">Loading saved files…</p>}{docs.value?.data.length===0&&<p className="text-sm text-slate-600">No files uploaded yet.</p>}
          {docs.value?.data.map(doc=><div key={doc.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 text-sm"><label className="flex flex-1 min-w-0 items-center gap-3 break-all">
            {doc.kind==='RESUME'?<input type="radio" name="selected-resume" checked={resume?.id===doc.id} onChange={()=>setResume(doc)}/>:<input type="checkbox" checked={supporting.some(d=>d.id===doc.id)} onChange={e=>{if(e.target.checked&&supporting.length>=9){setError('Select up to nine supporting files.');return;}setError('');setSupporting(current=>e.target.checked?[...current,doc]:current.filter(d=>d.id!==doc.id));}}/>}<span className="min-w-0 grow"><span className="block font-semibold">{doc.fileName}</span><span className="text-xs text-slate-500">{documentLabels[doc.kind]} · {Math.ceil(doc.sizeBytes/1024)} KB</span></span>
          </label><SavedDocumentPreview doc={doc}/></div>)}
          <PageNav page={page} change={setPage} busy={docs.pending||Boolean(docs.error)} pagination={docs.value?.pagination}/>
        </div>
        {supporting.length>0&&<section className="rounded-lg border p-3"><h3 className="text-sm font-semibold">Selected supporting files ({supporting.length}/9)</h3><ul className="mt-2 space-y-2">{supporting.map(doc=><li key={doc.id} className="flex flex-wrap items-center justify-between gap-2 break-all text-sm"><span>{doc.fileName} · {documentLabels[doc.kind]}</span><SavedDocumentPreview doc={doc}/><button type="button" className={link} onClick={()=>setSupporting(current=>current.filter(d=>d.id!==doc.id))}>Remove from selection</button></li>)}</ul></section>}
        <div className="flex flex-wrap gap-3"><button type="button" className={secondary} onClick={()=>go(1)}>Back</button><button type="button" className={primary} disabled={!profileReady||!docsReady} onClick={()=>go(3)}>Review application</button></div>
      </>}
      {step===3&&<form onSubmit={submit} aria-busy={busy} className="space-y-5">
        <h2 className="text-lg font-bold">Review and submit</h2><p className="text-sm text-slate-600">Review the exact profile and files you are sending to GTSInfo recruitment for {job.title}.</p>
        {p&&<ProfileSnapshot profile={p}/>}
        <section className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm"><h3 className="text-sm font-semibold">Attached files</h3><div className="mt-2 flex flex-wrap items-center justify-between gap-2"><p className="break-all">Résumé: {resume?.fileName}</p>{resume&&<SavedDocumentPreview doc={resume}/>}</div><ul className="mt-2 space-y-2">{supporting.map(doc=><li key={doc.id} className="flex flex-wrap items-center justify-between gap-2"><span className="break-all">{documentLabels[doc.kind]}: {doc.fileName}</span><SavedDocumentPreview doc={doc}/></li>)}</ul></section>
        <p className="rounded-xl bg-blue-50 p-4 text-sm leading-relaxed">Your profile and selected documents are used to assess this application. Authorized recruitment staff may access this submission. Later profile or document changes will not alter your submitted record.</p>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={ack} onChange={e=>setAck(e.target.checked)} className="mt-1"/> I acknowledge how my information and documents will be used for recruitment.</label>
        <div className="flex flex-wrap gap-3"><button type="button" className={secondary} disabled={busy} onClick={()=>go(2)}>Back to documents</button><button className={primary} disabled={busy||blocked||roleClosed||!ack||!profileReady||!docsReady}>{busy?'Submitting…':'Submit application'}</button></div>
      </form>}
      <p className="text-sm"><Link href={APPLICANT_HOME+'/applications'} className={link}>My Applications</Link> · <Link className={link} href={APPLICANT_HOME+'/documents'}>My Documents</Link></p>
    </div>
  </>;
}

export function ApplicationsView(){
  const [page,setPage]=useState(1);
  const [selected,setSelected]=useState('');
  useEffect(()=>{const id=new URLSearchParams(window.location.search).get('applicationId');if(id)setSelected(id);},[]);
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
  useLiveRefresh(async signal=>{if(!selected)return;const r=await api.application(selected,signal);if(!signal.aborted){setDetail(r.data);setDetailError('');}}, {enabled:Boolean(selected)&&!detailBusy,key:selected,pauseOnInput:true});
  return <>{title('My Applications','See your references and where your applications stand.')}
    <div className={card+' space-y-4'}><Alert message={data.error}/>
      {data.pending&&!data.value&&<p role="status">Loading applications…</p>}
      {!data.pending&&!data.error&&data.value?.data.length===0&&<p>No applications yet. <Link href={APPLICANT_HOME+'/jobs'} className={link}>Browse open jobs</Link></p>}
      {data.value?.data.map(row=><article key={row.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-brandBorder pb-4"><div><h2 className="text-sm font-semibold">{row.jobTitle}</h2><p className="text-sm text-brandText-secondary">{row.reference} · Submitted {formatDate(row.submittedAt)}</p><div className="mt-2"><StatusBadge status={row.status}/>{row.recruitmentOutcome&&<span className="ml-2 text-xs font-semibold text-blue-800">{row.recruitmentOutcome==="IN_PROGRESS"?row.interviewStage+" · "+interviewLabel(row.interviewState||"READY_TO_SCHEDULE"):interviewLabel(row.recruitmentOutcome)}</span>}{row.offerState&&<span className="ml-2 text-xs font-semibold text-emerald-800">{offerStateLabel(row.offerState)}</span>}{row.onboardingState&&<span className="ml-2 text-xs font-semibold text-blue-800">{onboardingLabel(row.onboardingState)}</span>}</div></div><button className={secondary} type="button" aria-expanded={selected===row.id} onClick={()=>setSelected(current=>current===row.id?'':row.id)}>{selected===row.id?'Hide details':'View details'}</button></article>)}
      <PageNav page={page} change={next=>{setSelected('');setPage(next);}} busy={data.pending||Boolean(data.error)} pagination={data.value?.pagination}/>
      {selected&&<section className="space-y-2 rounded-xl bg-softblue-50 p-4 text-sm" aria-busy={detailBusy}>
        {detailBusy&&<p role="status">Loading application details…</p>}<Alert message={detailError}/>
        {detail&&<><h2 className="text-sm font-semibold">{detail.jobTitle} · {detail.reference}</h2><div className="flex flex-wrap items-center gap-2"><StatusBadge status={detail.status}/><span className="text-xs text-slate-500">Last updated {formatDate(detail.updatedAt)}</span></div><RecruitmentTimeline status={detail.status} pipeline={detail.pipeline} offer={detail.offer} onboarding={detail.onboarding}/><ApplicantInterviewActions key={detail.id} detail={detail} onChange={setDetail}/><ApplicantOfferManagement key={detail.id} detail={detail} onChange={next=>{setDetail(next);data.refresh();}}/><ApplicantOnboardingManagement key={detail.id+String(detail.onboarding?.id??"none")} detail={detail} onChange={next=>{setDetail(next);data.refresh();}}/><PagedRecruitmentUpdates key={detail.id} detail={detail}/>
          {detail.profile&&<><h3 className="text-sm font-semibold">Submitted profile</h3><ProfileSnapshot profile={detail.profile}/></>}
          <section aria-label="Submitted documents" className="space-y-2"><h3 className="text-sm font-semibold">Submitted documents</h3><ul className="space-y-2">{detail.documents.map(doc=><li key={doc.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-3"><div className="min-w-0"><p className="break-all font-semibold">{doc.fileName}</p><span className="text-xs text-slate-500">{documentLabels[doc.kind]}</span></div><div className="flex flex-wrap gap-2 items-center"><SavedDocumentPreview doc={doc}/><a className={link} href={api.download(doc.id)}>Download</a></div></li>)}</ul></section></>}
      </section>}
    </div>
  </>;
}
