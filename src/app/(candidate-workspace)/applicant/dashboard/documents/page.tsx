import ApplicantUnavailable from '@/features/applicant-portal/applications/ApplicantUnavailable';
import { requireApplicant } from '@/features/applicant-portal/applications/applicantWorkspace.server';
import { DocumentsView } from '@/features/applicant-portal/applications/ApplicantWorkspaceView';

export default async function Page() {
  const access=await requireApplicant();
  if(access.status==='unavailable')return <ApplicantUnavailable/>;
  return <DocumentsView/>;
}
