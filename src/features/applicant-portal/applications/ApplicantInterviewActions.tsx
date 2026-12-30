'use client';
import {useState} from 'react';
import {applicantWorkspace as api, type ApplicationDetail} from './workspace-api';
const button='rounded-lg border px-3 py-2 text-sm font-semibold text-blue-800 disabled:opacity-50';
export default function ApplicantInterviewActions({detail,onChange}:{detail:ApplicationDetail;onChange:(d:ApplicationDetail)=>void}){
 const [note,setNote]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[show,setShow]=useState(false);
 const a=detail.pipeline?.rounds.find(r=>r.position===detail.pipeline?.currentRound)?.appointment;
 if(detail.pipeline?.outcome!=='IN_PROGRESS'||!a||!['SCHEDULED','ACCEPTED'].includes(a.state))return null;
 async function respond(action:'ACCEPT'|'REQUEST_RESCHEDULE'){
  if(!a||busy)return;
  setBusy(true);setError('');
  try{const r=await api.respondInterview(detail.id,a.id,action,note.trim());onChange(r.data);setShow(false);setNote('');}
  catch(e){setError('Could not update the invitation. Refresh the application and try again.');}finally{setBusy(false);}
 }
 return <section data-live-dirty={show||busy?'true':undefined} className="space-y-3 rounded-xl border border-blue-200 bg-blue-50 p-4"><h3 className="text-sm font-semibold">Respond to your interview invitation</h3>{error&&<p role="alert" className="text-sm text-red-700">{error}</p>}<div className="flex flex-wrap gap-2">{a.state==='SCHEDULED'&&<button type="button" className={button+' bg-white'} disabled={busy} onClick={()=>void respond('ACCEPT')}>Accept interview</button>}<button type="button" className={button} disabled={busy} onClick={()=>setShow(v=>!v)}>Request rescheduling</button></div>{show&&<form className="space-y-2" onSubmit={e=>{e.preventDefault();void respond('REQUEST_RESCHEDULE')}}><label className="block text-sm font-semibold">Reason / preferred alternative<textarea className="mt-1 w-full rounded-lg border p-2" required maxLength={1000} value={note} onChange={e=>setNote(e.target.value)}/></label><button className={button+' bg-white'} disabled={busy||!note.trim()}>Submit request</button></form>}</section>
}
