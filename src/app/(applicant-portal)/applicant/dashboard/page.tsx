import Link from 'next/link';
import { requireApplicant } from '@/features/applicant-portal/applications/applicantWorkspace.server';
import { APPLICANT_HOME as dashboard } from '@/features/applicant-portal/applications/apply-path';

export default async function ApplicantDashboard() {
  const access=await requireApplicant();
  if(access.status==='unavailable')return <h1 role="alert">Applicant dashboard is temporarily unavailable. Refresh to try again.</h1>;
  return <div className="rounded-2xl border border-brandBorder bg-white p-6 shadow-sm">
    <h1 className="break-words text-2xl font-extrabold text-brandText-primary">Welcome, {access.account.fullName}</h1>
    <p className="mt-2 break-all text-sm text-brandText-secondary">{access.account.email}</p>
    <p className="mt-4 text-sm">Complete your required details, save your résumé, then choose a job and apply.</p>
    <div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold text-primary"><Link prefetch={false} href={dashboard+'/profile'}>My Profile</Link><Link prefetch={false} href={dashboard+'/documents'}>My Documents</Link><Link prefetch={false} href={dashboard+'/jobs'}>Browse jobs</Link></div>
  </div>;
}
