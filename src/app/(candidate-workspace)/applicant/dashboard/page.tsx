import ApplicantUnavailable from '@/features/applicant-portal/applications/ApplicantUnavailable';
import { requireApplicant } from '@/features/applicant-portal/applications/applicantWorkspace.server';
import { ApplicantOverview } from '@/features/applicant-portal/applications/ApplicantWorkspaceView';

export default async function ApplicantDashboard() {
  const access = await requireApplicant();
  if (access.status === 'unavailable') return <ApplicantUnavailable/>;
  return <ApplicantOverview fullName={access.account.fullName}/>;
}
