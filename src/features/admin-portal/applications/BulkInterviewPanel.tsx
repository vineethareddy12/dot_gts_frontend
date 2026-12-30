'use client';
import {useState} from 'react';
import {adminApplications,type ApplicationSummary} from './adminApplications.service';
import {emptySchedule,ScheduleFields,schedulePayload} from './InterviewManagement';
export default function BulkInterviewPanel({jobId,rows,onDone}:{jobId:string;rows:Array<Pick<ApplicationSummary,'id'|'fullName'|'interviewStage'|'interviewPosition'>&{replacesId?:string|null}>;onDone:()=>void}){
 const [form,setForm]=useState(emptySchedule),[gap,setGap]=useState('5'),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const start=new Date(form.date+'+05:30').getTime(),duration=Number(form.duration),interval=duration+Number(gap);
 async function submit(e:React.FormEvent){
  e.preventDefault();if(busy)return;setBusy(true);setError('');
  try{const items=rows.map((row,i)=>({applicationId:row.id,schedule:schedulePayload(form,row.interviewPosition!,row.replacesId??null,i*interval)}));await adminApplications.scheduleBulk(jobId,items);onDone();}
  catch(e){setError(e instanceof Error?e.message:'Could not schedule these candidates.');}finally{setBusy(false);}
 }
 return <form className="space-y-3 border-b bg-blue-50 p-4" onSubmit={submit}><h3 className="text-sm font-bold">Schedule {rows.length} individual interview{rows.length===1?'':'s'}</h3><p className="text-sm text-slate-600">All candidates belong to this job. Slots run one after another; portal invitations are saved atomically. Each candidate’s new invitation is automatically queued for email after saving.</p>{error&&<p role="alert" className="text-sm text-red-700">{error}</p>}<ScheduleFields value={form} onChange={setForm}/><label className="block text-sm font-semibold">Gap between interviews (minutes)<input className="ml-2 w-24 rounded-lg border p-2" type="number" min={0} max={60} required value={gap} onChange={e=>setGap(e.target.value)}/></label>
 <ol className="space-y-1 text-sm">{rows.map((r,i)=><li key={r.id} className="rounded-lg border bg-white p-2">{r.fullName} · {r.interviewStage} · {Number.isFinite(start)&&interval>0?new Date(start+i*interval*60000).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'}):'Choose start time'}</li>)}</ol><button type="submit" disabled={busy} className="rounded-lg bg-blue-800 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy?'Scheduling…':'Confirm selected interviews'}</button>
 </form>;
}
