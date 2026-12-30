'use client';
import {useLiveRefresh} from '@/lib/liveData';
import {useState} from 'react';
import {applicantWorkspace as api,type ApplicationDetail,type Pager} from './workspace-api';
import {RecruitmentEvents,type RecruitmentEvent} from './RecruitmentTimeline';
export default function PagedRecruitmentUpdates({detail}:{detail:ApplicationDetail}){
 const [state,setState]=useState<{data:RecruitmentEvent[];pagination:Pager}|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const page=state?.pagination.page??1,events=state?.data??detail.recruitmentEvents??[];
 async function load(next:number){setBusy(true);setError('');try{setState(await api.recruitmentEvents(detail.id,next));}catch{setError('Could not load updates.');}finally{setBusy(false);}}
 useLiveRefresh(async signal=>{const r=await api.recruitmentEvents(detail.id,page,signal);if(!signal.aborted){setState(r);setError('');}},{enabled:!!state&&!busy,key:detail.id+':'+page,pauseOnInput:true});
 return <><RecruitmentEvents events={events}/>{error&&<p role="alert" className="text-sm text-red-700">{error}</p>}{(state||events.length===10)&&<div className="flex flex-wrap gap-2 text-sm"><button type="button" className="rounded border px-3 py-2" disabled={busy||page<=1} onClick={()=>void load(page-1)}>Previous</button><span className="p-2">Page {page}</span><button className="rounded border px-3 py-2" type="button" disabled={busy||(state?page>=state.pagination.totalPages:events.length<10)} onClick={()=>void load(page+1)}>Next</button></div>}</>
}
