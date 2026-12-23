import { requireApplicant } from '@/features/applicant-portal/applications/applicantWorkspace.server';
import { applicantReturnPath } from '@/features/applicant-portal/applications/apply-path';
import { getPublicJob } from '@/features/public-website/jobs/services/publicJobs.service';
import { ProfileView } from '@/features/applicant-portal/applications/ApplicantWorkspaceView';

export default async function Page({searchParams}:{searchParams:Promise<{returnTo?:string}>}) {
  const access=await requireApplicant();
  if(access.status==='unavailable')return <h1 role="alert">Applicant dashboard is temporarily unavailable. Refresh to try again.</h1>;
  const returnTo=applicantReturnPath((await searchParams).returnTo);
  const job=returnTo?await getPublicJob(returnTo.split('/').at(-1)!).catch(()=>null):null;
  return <ProfileView returnTo={returnTo} requiredForJob={job?.applicationRequirements?.profileFields}/>;
}
