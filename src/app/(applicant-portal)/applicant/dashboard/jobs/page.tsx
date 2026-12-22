import { requireApplicant } from '@/features/applicant-portal/applications/applicantWorkspace.server';
import { DashboardJobsView } from '@/features/applicant-portal/applications/ApplicantWorkspaceView';

export default async function Page() {
  const access=await requireApplicant();
  if(access.status==='unavailable')return <h1 role="alert">Applicant dashboard is temporarily unavailable. Refresh to try again.</h1>;
  return <DashboardJobsView/>;
}
