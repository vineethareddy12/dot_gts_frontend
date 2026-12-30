'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {ArrowRight} from 'lucide-react';
import {apiClient} from '@/services/api/apiClient';
const metrics=[
 ['totalApplicants','Registered applicants','/admin/applicants'],
 ['openJobs','Open vacancies','/admin/jobs?status=published'],
 ['submitted','New applications','/admin/applications?status=SUBMITTED'],
 ['underReview','Under review','/admin/applications?status=UNDER_REVIEW'],
 ['shortlisted','Shortlisted in process','/admin/applications?stage=IN_PROCESS'],
 ['selected','Selected','/admin/applications?stage=SELECTED'],
 ['issuedApplications','Applications with issued offers','/admin/applications?stage=OFFER_ISSUED'],
 ['acceptedOffers','Accepted offers','/admin/applications?stage=OFFER_ACCEPTED'],
 ['onboardingPending','HR approval pending','/admin/applications?stage=ONBOARDING_PENDING'],
 ['employeesOnboarded','Onboarded applicants','/admin/applications?stage=ONBOARDED']
];
export default function RecruitmentOverview({revision}:{revision:number}){
 const [data,setData]=useState<Record<string,number>>(),[error,setError]=useState(false),[loading,setLoading]=useState(true);
 useEffect(()=>{let active=true;setError(false);setLoading(true);apiClient.get<{data:Record<string,number>}>('/admin/applications/overview',{cache:'no-store'}).then(r=>{if(active){setData(r.data);setLoading(false);}},()=>{if(active){setData(undefined);setError(true);setLoading(false);}});return()=>{active=false;};},[revision]);
 return <section className="space-y-3" aria-busy={loading}><h2 className="text-lg font-bold">Recruitment overview</h2><p className="text-sm text-slate-600">Select a count to open its matching records. Each card uses the current database totals.</p>{error&&<p role="alert" className="text-sm text-red-700">Could not load recruitment statistics. Use Refresh to try again.</p>}<div className="grid gap-3 grid-cols-2 lg:grid-cols-5">{metrics.map(([key,label,url])=><Link href={url} className="group min-w-0 rounded-xl border bg-white p-4 hover:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-600" key={key}><p className="text-sm font-medium text-slate-600">{label}</p><p className="mt-2 text-2xl font-bold tabular-nums">{loading?'…':data?.[key]??'—'}</p><span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-800">View records <ArrowRight size={13}/></span></Link>)}</div></section>;
}
