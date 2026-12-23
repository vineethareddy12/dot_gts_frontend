import ApplicantUnavailable from '@/features/applicant-portal/applications/ApplicantUnavailable';
import { requireApplicant } from '@/features/applicant-portal/applications/applicantWorkspace.server';
import { applicantReturnPath } from '@/features/applicant-portal/applications/apply-path';
import { ProfileView } from '@/features/applicant-portal/applications/ApplicantWorkspaceView';

export default async function Page({searchParams}:{searchParams:Promise<{returnTo?:string}>}) {
  const access=await requireApplicant();
  if(access.status==='unavailable')return <ApplicantUnavailable/>;
  const returnTo=applicantReturnPath((await searchParams).returnTo);
  return <ProfileView returnTo={returnTo}/>;
}
