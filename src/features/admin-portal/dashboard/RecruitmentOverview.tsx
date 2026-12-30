'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {apiClient} from '@/services/api/apiClient';
const metrics=[['totalApplicants','Registered applicants','/admin/applicants'],['activeApplicants','Active applicants','/admin/applicants'],['totalJobs','Total jobs','/admin/jobs'],['openJobs','Open jobs','/admin/jobs'],['closedJobs','Closed / expired jobs','/admin/jobs'],['draftJobs','Draft jobs','/admin/jobs'],['submitted','New applications','/admin/applications'],['underReview','Under review','/admin/applications'],['shortlisted','Shortlisted in process','/admin/applications'],['selected','Selected','/admin/applications'],['issuedOfferVersions','Offer versions issued','/admin/applications'],['acceptedOffers','Accepted offers','/admin/applications'],['onboardingPending','HR approval pending','/admin/employees'],['employeesOnboarded','Active recruited employees','/admin/employees']];
export default function RecruitmentOverview({revision}:{revision:number}){
 const [data,setData]=useState<Record<string,number>>(),[error,setError]=useState(false);
 useEffect(()=>{let active=true;setError(false);apiClient.get<{data:Record<string,number>}>('/admin/applications/overview').then(r=>{if(active)setData(r.data);},()=>{if(active)setError(true);});return()=>{active=false;};},[revision]);
 return <section className="space-y-3"><h2 className="text-lg font-bold">Recruitment overview</h2>{error&&<p role="alert" className="text-sm text-red-700">Could not load recruitment statistics. Use Refresh to try again.</p>}<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{metrics.map(([key,label,url])=><Link href={url} className="rounded-xl border bg-white p-4 hover:border-blue-400" key={key}><p className="text-sm font-medium text-slate-600">{label}</p><p className="mt-2 text-2xl font-bold">{data?.[key]??'—'}</p></Link>)}</div></section>;
}
