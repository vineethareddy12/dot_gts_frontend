import ApplicantUnavailable from '@/features/applicant-portal/applications/ApplicantUnavailable';
import Link from 'next/link';
import { requireApplicant } from '@/features/applicant-portal/applications/applicantWorkspace.server';
import { APPLICANT_JOBS, applyPath, isApplySlug } from '@/features/applicant-portal/applications/apply-path';
import { ApplyView } from '@/features/applicant-portal/applications/ApplicantWorkspaceView';
import { getPublicJob } from '@/features/public-website/jobs/services/publicJobs.service';

export default async function ApplicantApplyPage({params}:{params:Promise<{slug:string}>}) {
  const {slug}=await params;
  const valid=isApplySlug(slug);
  const access=await requireApplicant(valid ? applyPath(slug) : undefined);
  if(access.status==='unavailable')return <ApplicantUnavailable/>;
  let job;
  try { job=valid ? await getPublicJob(slug) : null; }
  catch { return <><h1 role="alert">We couldn’t check this job right now. Refresh to try again.</h1><Link href={APPLICANT_JOBS}>Back to open jobs</Link></>; }
  if(!job)return <><h1 className="text-2xl font-bold">This role is no longer accepting applications.</h1><Link href={APPLICANT_JOBS} className="font-semibold text-primary">Back to open jobs</Link></>;
  return <ApplyView job={job}/>;
}
