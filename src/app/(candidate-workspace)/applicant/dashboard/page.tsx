import { requireApplicant } from '@/features/applicant-portal/applications/applicantWorkspace.server';
import { ApplicantOverview } from '@/features/applicant-portal/applications/ApplicantWorkspaceView';

export default async function ApplicantDashboard() {
  const access = await requireApplicant();
  if (access.status === 'unavailable') return <h1 role="alert">Applicant dashboard is temporarily unavailable. Refresh to try again.</h1>;
  return <ApplicantOverview fullName={access.account.fullName}/>;
}
