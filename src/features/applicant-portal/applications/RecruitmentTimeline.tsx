import type { ApplicantStatus } from './workspace-api';

export type InterviewRound = {name:string;position:number;status:'READY_TO_SCHEDULE'|'UPCOMING'};
export type ApplicationPipeline = {version:number;startedAt:string;rounds:InterviewRound[]};

export function RecruitmentTimeline({status,pipeline}:{status:ApplicantStatus;pipeline?:ApplicationPipeline|null}){
  const accepted=status==='SHORTLISTED';
  const rejected=status==='REJECTED';
  return <section aria-label="Recruitment timeline" className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold text-slate-900">Recruitment timeline</h3>{pipeline&&<span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800">Pipeline v{pipeline.version}</span>}</div>
    <ol className="space-y-2 text-sm">
      <li className="flex items-center gap-2"><span className="rounded-full bg-emerald-100 px-2 py-1 text-emerald-800">✓</span> Application submitted</li>
      <li className="flex items-center gap-2"><span className={status!=='SUBMITTED'?'rounded-full bg-emerald-100 px-2 py-1 text-emerald-800':'rounded-full bg-slate-100 px-2 py-1 text-slate-600'}>{status==='SUBMITTED'?'○':'✓'}</span> Application review{status==='UNDER_REVIEW'?' — Under review':''}</li>
      {rejected?<li className="rounded-lg bg-rose-50 p-2 text-rose-800">Application not selected</li>:<li className="flex items-center gap-2"><span className={accepted?'rounded-full bg-emerald-100 px-2 py-1 text-emerald-800':'rounded-full bg-slate-100 px-2 py-1 text-slate-600'}>{accepted?'✓':'○'}</span> Shortlisted</li>}
      {accepted&&pipeline?.rounds.map(round=><li key={round.position} className={round.status==='READY_TO_SCHEDULE'?'rounded-lg border border-blue-200 bg-blue-50 p-3':'rounded-lg border border-slate-200 p-3'}>
        <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-semibold break-words">Round {round.position} · {round.name}</span><span className="text-xs font-semibold text-slate-600">{round.status==='READY_TO_SCHEDULE'?'Awaiting scheduling':'Upcoming'}</span></div>
      </li>)}
      {accepted&&!pipeline&&<li className="rounded-lg bg-blue-50 p-3 text-blue-900">Shortlisted. The recruitment team will confirm your interview process.</li>}
      {accepted&&pipeline&&<><li className="text-slate-500">○ Final selection</li><li className="text-slate-500">○ Offer letter</li><li className="text-slate-500">○ Offer response</li><li className="text-slate-500">○ Onboarding</li></>}
    </ol>
  </section>
}
