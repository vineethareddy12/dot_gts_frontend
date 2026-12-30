import ApplicantUnavailable from '@/features/applicant-portal/applications/ApplicantUnavailable';
import {requireApplicant} from '@/features/applicant-portal/applications/applicantWorkspace.server';
import MyOffersView from '@/features/applicant-portal/applications/MyOffersView';
export default async function Page(){const a=await requireApplicant();if(a.status==='unavailable')return <ApplicantUnavailable/>;return <MyOffersView/>;}
