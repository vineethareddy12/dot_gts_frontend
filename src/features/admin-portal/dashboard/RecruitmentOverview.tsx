'use client';
import {useLiveRefresh} from '@/lib/liveData';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {ArrowUpRight,Users,Briefcase,Inbox,ClipboardCheck,UserCheck,CheckCircle2,FileText,Handshake,Clock3,IdCard} from 'lucide-react';
import {apiClient} from '@/services/api/apiClient';
const groups=[
 {title:'Recruitment pipeline',subtitle:'Review current vacancies and candidate progress.',items:[
 {key:'totalApplicants',label:'Registered applicants',href:'/admin/applicants',icon:Users,tone:'bg-blue-50 text-blue-700'},
 {key:'openJobs',label:'Open vacancies',href:'/admin/jobs?status=published',icon:Briefcase,tone:'bg-indigo-50 text-indigo-700'},
 {key:'submitted',label:'New applications',href:'/admin/applications?status=SUBMITTED',icon:Inbox,tone:'bg-cyan-50 text-cyan-700'},
 {key:'underReview',label:'Under review',href:'/admin/applications?status=UNDER_REVIEW',icon:ClipboardCheck,tone:'bg-amber-50 text-amber-700'},
 {key:'shortlisted',label:'Shortlisted in process',href:'/admin/applications?stage=IN_PROCESS',icon:UserCheck,tone:'bg-blue-50 text-blue-700'}
 ]},
 {title:'Hiring outcomes',subtitle:'Track selection, offers and employee onboarding.',items:[
 {key:'selected',label:'Selected',href:'/admin/applications?stage=SELECTED',icon:CheckCircle2,tone:'bg-emerald-50 text-emerald-700'},
 {key:'issuedApplications',label:'Applications with issued offers',href:'/admin/applications?stage=OFFER_ISSUED',icon:FileText,tone:'bg-indigo-50 text-indigo-700'},
 {key:'acceptedOffers',label:'Accepted offers',href:'/admin/applications?stage=OFFER_ACCEPTED',icon:Handshake,tone:'bg-emerald-50 text-emerald-700'},
 {key:'onboardingPending',label:'HR approval pending',href:'/admin/applications?stage=ONBOARDING_PENDING',icon:Clock3,tone:'bg-amber-50 text-amber-700'},
 {key:'employeesOnboarded',label:'Onboarded applicants',href:'/admin/applications?stage=ONBOARDED',icon:IdCard,tone:'bg-teal-50 text-teal-700'}
 ]}
];
export default function RecruitmentOverview({revision}:{revision:number}){
 const [data,setData]=useState<Record<string,number>>(),[error,setError]=useState(false),[loading,setLoading]=useState(true);
 useEffect(()=>{let active=true;setError(false);setLoading(true);apiClient.get<{data:Record<string,number>}>('/admin/applications/overview',{cache:'no-store'}).then(r=>{if(active){setData(r.data);setLoading(false);}},()=>{if(active){setData(undefined);setError(true);setLoading(false);}});return()=>{active=false;};},[revision]);
 useLiveRefresh(async signal=>{const r=await apiClient.get<{data:Record<string,number>}>('/admin/applications/overview',{cache:'no-store',signal});if(!signal.aborted){setData(r.data);setError(false);}},{enabled:!loading,key:String(revision)});
 return <section className="space-y-4" aria-label="Recruitment overview" aria-busy={loading}>
 {error&&<p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">Could not load recruitment statistics. Use Refresh to try again.</p>}
 {groups.map(group=><section key={group.title} className="space-y-2.5">
 <div><h2 className="text-[17px] font-bold text-slate-900">{group.title}</h2><p className="text-xs text-slate-500 mt-0.5">{group.subtitle}</p></div>
 <div className="portal-kpi-grid">{group.items.map(({key,label,href,icon:Icon,tone})=><Link href={href} className="portal-kpi group" key={key}>
 <div className="flex justify-between items-center gap-2"><span className={'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg '+tone}><Icon size={18} aria-hidden="true"/></span><ArrowUpRight size={15} className="text-slate-400 group-hover:text-blue-700" aria-hidden="true"/></div>
 <p className="portal-kpi-label">{label}</p><p className="portal-kpi-number">{loading?'…':data?.[key]??'—'}</p><span className="portal-kpi-link">View records</span>
 </Link>)}</div></section>)}
 </section>;
}
