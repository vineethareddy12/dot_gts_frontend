import type { ApplicantStatus } from './workspace-api';
import {offerStatus,type OfferRecord} from './OfferSummary';
import {onboardingLabel,type OnboardingRecord} from './OnboardingSummary';
export type InterviewAppointment={id:string;roundPosition:number;attempt:number;scheduledAt:string;durationMinutes:number;timezone:string;mode:string;location:string;interviewer:string;instructions:string;state:string;result:string|null;responseNote:string|null};
export type InterviewRound = {name:string;position:number;status:string;appointment?:InterviewAppointment|null};
export type ApplicationPipeline = {version:number;startedAt:string;currentRound?:number;outcome?:string;rounds:InterviewRound[]};
export type RecruitmentEvent={id:string;kind:string;message:string;createdAt:string;emailStatus?:string;autoQueued?:boolean;emailAttempts?:number;emailedAt?:string|null};
export const interviewLabel=(status:string)=>({READY_TO_SCHEDULE:'Awaiting scheduling',UPCOMING:'Upcoming',SKIPPED:'Not applicable',SCHEDULED:'Scheduled · Awaiting response',ACCEPTED:'Accepted',RESCHEDULE_REQUESTED:'Reschedule requested',CANCELLED:'Cancelled',SUPERSEDED:'Replaced',COMPLETED:'Completed',PASSED:'Passed',FAILED:'Not selected',ON_HOLD:'On hold',NO_SHOW:'No show',AWAITING_FINAL_SELECTION:'Awaiting final selection',SELECTED:'Selected',NOT_SELECTED:'Not selected',IN_PROGRESS:'Interview process'} as Record<string,string>)[status]??status;
export function appointmentDate(a:InterviewAppointment){try{return new Date(a.scheduledAt).toLocaleString('en-IN',{timeZone:a.timezone,dateStyle:'medium',timeStyle:'short'})+' ('+a.timezone+')';}catch{return new Date(a.scheduledAt).toLocaleString('en-IN');}}
export function AppointmentDetails({appointment:a}:{appointment:InterviewAppointment}){
 return <div className="mt-2 space-y-1 break-words text-sm text-slate-700"><p>{appointmentDate(a)} · {a.durationMinutes} minutes</p><p>{a.mode==='ONLINE'?'Online':a.mode==='IN_PERSON'?'In person':'Telephone'} · {a.mode==='ONLINE'&&/^https:\/\//i.test(a.location)?<a className="text-blue-800 underline break-all" href={a.location} target="_blank" rel="noopener noreferrer">Open meeting link</a>:a.location}</p><p>Interviewer: {a.interviewer}</p>{a.instructions&&<p className="whitespace-pre-wrap">{a.instructions}</p>}{a.responseNote&&<p>Response: {a.responseNote}</p>}</div>
}
export function RecruitmentTimeline({status,pipeline,offer,onboarding}:{status:ApplicantStatus;pipeline?:ApplicationPipeline|null;offer?:OfferRecord|null;onboarding?:OnboardingRecord|null}){
  const accepted=status==='SHORTLISTED',rejected=status==='REJECTED';
  const outcome=pipeline?.outcome;
  const issued=Boolean(offer?.releasedAt);
  const responded=offer?.state==='ACCEPTED'||offer?.state==='DECLINED';
  const employeeState=onboarding?.status==='SUBMITTED'?(onboarding.employeeStatus??'EMPLOYEE_UNAVAILABLE'):onboarding?.status;
  const step=(label:string,description:string,tone:'done'|'current'|'waiting'|'stopped')=><li className="flex flex-wrap items-center gap-2">
    <span aria-hidden="true" className={'rounded-full px-2 py-1 '+({done:'bg-emerald-100 text-emerald-800',current:'bg-blue-100 text-blue-800',waiting:'bg-slate-100 text-slate-600',stopped:'bg-rose-100 text-rose-800'}[tone])}>{tone==='done'?'✓':tone==='stopped'?'–':'○'}</span>
    <span className="font-medium">{label}</span><span className="text-xs text-slate-600">· {description}</span></li>;

  return <section aria-label="Recruitment timeline" className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-bold text-slate-900">Recruitment timeline</h3>{pipeline&&<span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800">Pipeline v{pipeline.version}</span>}</div>
    <ol className="space-y-2 text-sm">
      <li className="flex items-center gap-2"><span className="rounded-full bg-emerald-100 px-2 py-1 text-emerald-800">✓</span> Application submitted</li>
      <li className="flex items-center gap-2"><span className={status!=='SUBMITTED'?'rounded-full bg-emerald-100 px-2 py-1 text-emerald-800':'rounded-full bg-slate-100 px-2 py-1 text-slate-600'}>{status==='SUBMITTED'?'○':'✓'}</span> Application review{status==='UNDER_REVIEW'?' — Under review':''}</li>
      {rejected?<li className="rounded-lg bg-rose-50 p-2 text-rose-800">Application not selected</li>:<li className="flex items-center gap-2"><span className={accepted?'rounded-full bg-emerald-100 px-2 py-1 text-emerald-800':'rounded-full bg-slate-100 px-2 py-1 text-slate-600'}>{accepted?'✓':'○'}</span> Shortlisted</li>}
      {accepted&&pipeline?.rounds.map(round=><li key={round.position} className={round.position===pipeline.currentRound&&outcome==='IN_PROGRESS'?'rounded-lg border border-blue-200 bg-blue-50 p-3':'rounded-lg border border-slate-200 p-3'}>
        <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-semibold break-words">Round {round.position} · {round.name}</span><span className="text-xs font-semibold text-slate-600">{round.appointment?.state==='CANCELLED'?'Cancelled · Awaiting new schedule':interviewLabel(round.status)}</span></div>
        {round.appointment&&<AppointmentDetails appointment={round.appointment}/>}
      </li>)}
      {accepted&&!pipeline&&<li className="rounded-lg bg-blue-50 p-3 text-blue-900">Shortlisted. The recruitment team will confirm your interview process.</li>}
      {accepted&&pipeline&&<><li className={outcome==='SELECTED'?'font-semibold text-emerald-700':outcome==='NOT_SELECTED'?'font-semibold text-rose-700':'text-slate-500'}>{outcome==='SELECTED'?'✓ Selected':outcome==='NOT_SELECTED'?'Not selected':outcome==='AWAITING_FINAL_SELECTION'?'Final selection pending':'○ Final selection'}</li>{outcome!=='NOT_SELECTED'&&<>{step('Offer letter',offer?.state==='DRAFT'?'Draft (not issued)':offer?.state==='WITHDRAWN'?'Withdrawn':offer?.state==='DECLINED'?'Issued · declined':offer?.state==='ACCEPTED'?'Issued · accepted':issued?'Issued':outcome==='SELECTED'?'Awaiting offer':'Not started',issued?'done':outcome==='SELECTED'?'current':'waiting')}
      {step('Offer response',offer?.state==='DRAFT'||!offer?'Not started':offerStatus(offer),responded?(offer?.state==='ACCEPTED'?'done':'stopped'):offer?.state==='WITHDRAWN'||offer?.expired?'stopped':issued?'current':'waiting')}
      {step('Onboarding',employeeState?onboardingLabel(employeeState):offer?.state==='DECLINED'?'Not applicable — offer declined':offer?.state==='ACCEPTED'?'Awaiting invitation':'Not started',employeeState==='ACTIVE'?'done':employeeState==='CANCELLED'||employeeState==='REJECTED'||offer?.state==='DECLINED'?'stopped':employeeState||offer?.state==='ACCEPTED'?'current':'waiting')}</>}</>}
    </ol>
  </section>
}
export function RecruitmentEvents({events=[]}:{events?:RecruitmentEvent[]}){return <section className="space-y-2"><h3 className="text-sm font-semibold">Recruitment updates</h3>{events.length?events.map(e=><div key={e.id} className="rounded-lg border bg-white p-3 text-sm"><p className="break-words">{e.message}</p><p className="mt-1 text-xs text-slate-500">{new Date(e.createdAt).toLocaleString('en-IN')}</p></div>):<p className="text-sm text-slate-500">No interview updates yet.</p>}</section>}
