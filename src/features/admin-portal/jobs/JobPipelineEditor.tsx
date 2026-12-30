'use client';
import {useLiveRefresh} from '@/lib/liveData';
import { offerStateLabel } from '@/features/applicant-portal/applications/OfferSummary';
import {onboardingLabel} from '@/features/applicant-portal/applications/OnboardingSummary';
import {useEffect,useState} from 'react';
import {adminApplications,type JobPipeline} from '../applications/adminApplications.service';
import {ApplicationBadge} from '../applications/applicationPresentation';
import Link from 'next/link';

const secondary='rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50';
const primary='rounded-lg bg-blue-800 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50';
export default function JobPipelineEditor({jobId}:{jobId:string}){
  const [data,setData]=useState<JobPipeline>();
  const [rounds,setRounds]=useState<string[]>([]);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [info,setInfo]=useState('');
  const [reload,setReload]=useState(0);
  useEffect(()=>{const ctrl=new AbortController();setError('');setData(undefined);adminApplications.pipeline(jobId,ctrl.signal).then(({data})=>{if(!ctrl.signal.aborted){setData(data);setRounds(data.rounds.map(r=>r.name));}},()=>{if(!ctrl.signal.aborted)setError('Could not load recruitment pipeline.');});return()=>ctrl.abort();},[jobId,reload]);
  const dirty=!!data&&JSON.stringify(rounds)!==JSON.stringify(data.rounds.map(r=>r.name));
  useLiveRefresh(async signal=>{const r=await adminApplications.pipeline(jobId,signal);if(!signal.aborted){setData(r.data);setRounds(r.data.rounds.map(x=>x.name));setError('');}},{enabled:!!data&&!busy&&!dirty,key:jobId+':'+reload,pauseOnInput:true});
  const edit=(i:number,value:string)=>setRounds(old=>old.map((r,n)=>n===i?value:r));
  function move(i:number,step:number){setRounds(old=>{const next=[...old];[next[i],next[i+step]]=[next[i+step],next[i]];return next;});}
  async function save(){
    if(!data||busy)return;
    const names=rounds.map(r=>r.trim());
    if(!names.length||names.some(r=>!r)||new Set(names.map(r=>r.toLowerCase())).size!==names.length){setError('Add 1 to 12 distinct, non-empty round names.');return;}
    setBusy(true);setError('');setInfo('');
    try{const result=await adminApplications.savePipeline(jobId,data.version,names.map(name=>({name})));setData(result.data);setRounds(result.data.rounds.map(r=>r.name));setInfo('Recruitment pipeline saved. Existing assigned candidates keep their original version.');}
    catch(e){setError(e instanceof Error?e.message:'Could not save the pipeline.');}finally{setBusy(false);}
  }
  return <section className="mt-5 space-y-4 rounded-xl border border-brandBorder bg-slate-50 p-4" aria-label="Recruitment process" data-live-dirty={dirty||busy?'true':undefined}>
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-lg font-bold">Recruitment process</h3><p className="mt-1 text-sm text-slate-600">Configure interview rounds for this vacancy. Review, selection and offers remain standard stages.</p></div>{data&&<span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-900">{data.version?'Version '+data.version:'Not configured'}</span>}</div>
    {error&&<div className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800" role="alert">{error} <button type="button" disabled={busy} onClick={()=>setReload(n=>n+1)} className="underline">Reload</button></div>}
    {info&&<p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">{info}</p>}
    {!data&&!error&&<p role="status" className="text-sm">Loading interview rounds…</p>}
    {data&&<>
      <div className="grid gap-2 sm:grid-cols-3">{(['SUBMITTED','UNDER_REVIEW','SHORTLISTED','REJECTED'] as const).map(status=><div key={status} className="rounded-lg bg-white p-3"><ApplicationBadge status={status}/><p className="mt-2 text-xl font-bold">{data.counts[status]??0}</p></div>)}<div className="rounded-lg bg-white p-3"><p className="text-xs font-semibold text-slate-600">Interview processes started</p><p className="mt-2 text-xl font-bold">{data.interviewProcesses}</p></div></div>
      <div className="grid gap-2 sm:grid-cols-3">{(["IN_PROGRESS","AWAITING_FINAL_SELECTION","SELECTED","NOT_SELECTED"] as const).map(key=><div key={key} className="rounded-lg border bg-white p-3"><p className="text-xs font-semibold text-slate-600">{key==="IN_PROGRESS"?"Interviews in progress":key==="AWAITING_FINAL_SELECTION"?"Final decision pending":key==="SELECTED"?"Selected":"Not selected"}</p><p className="mt-1 text-xl font-bold">{data.recruitmentCounts?.[key]??0}</p></div>)}</div><div className="grid gap-2 sm:grid-cols-3">{['DRAFT','RELEASED','ACCEPTED','DECLINED','WITHDRAWN','EXPIRED'].map(key=><div key={key} className="rounded-lg border bg-white p-3"><p className="text-xs font-semibold text-slate-600">{offerStateLabel(key)}</p><p className="mt-1 text-xl font-bold">{data.offerCounts?.[key]??0}</p></div>)}</div>
      <div className="grid gap-2 sm:grid-cols-3">{["INVITED","PENDING","ACTIVE","REJECTED","CANCELLED","SUSPENDED","EXITED","EMPLOYEE_UNAVAILABLE"].map(key=><div key={key} className="rounded-lg border bg-white p-3"><p className="text-xs font-semibold text-slate-600">{onboardingLabel(key)}</p><p className="mt-1 text-xl font-bold">{data.onboardingCounts?.[key]??0}</p></div>)}</div>
      <ol className="space-y-2"><li className="rounded-lg border bg-white p-3 text-sm font-semibold">Application review → Shortlisted</li>
        {rounds.map((name,i)=><li key={i} className="grid gap-2 rounded-lg border bg-white p-3"><label className="text-xs font-semibold text-slate-600">Round {i+1}<input className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" value={name} disabled={busy} maxLength={80} onChange={e=>edit(i,e.target.value)} placeholder="e.g. Technical interview"/></label><div className="flex flex-wrap gap-2"><button type="button" className={secondary} disabled={busy||i===0} onClick={()=>move(i,-1)}>Move up</button><button type="button" className={secondary} disabled={busy||i===rounds.length-1} onClick={()=>move(i,1)}>Move down</button><button type="button" className={secondary} disabled={busy} onClick={()=>setRounds(old=>old.filter((_,n)=>n!==i))}>Remove</button></div></li>)}
        {!rounds.length&&<li className="text-sm text-slate-600">Add at least one interview round before starting candidate interviews.</li>}
        <li className="rounded-lg border bg-white p-3 text-sm font-semibold">Final selection → Offer letter → Offer response → Onboarding</li>
      </ol>
      <div className="flex flex-wrap gap-2"><button type="button" className={secondary} disabled={busy||rounds.length>=12} onClick={()=>setRounds(old=>[...old,''])}>+ Add round</button><button type="button" className={primary} disabled={busy||!rounds.length} onClick={()=>void save()}>{busy?'Saving…':'Save recruitment pipeline'}</button><Link className={secondary} href={'/admin/applications?jobId='+encodeURIComponent(jobId)}>View job applications</Link></div>
      <p className="text-xs text-slate-600">New versions apply to candidates starting afterward. Applicants already assigned retain the previous rounds.</p>
    </>}
  </section>
}
