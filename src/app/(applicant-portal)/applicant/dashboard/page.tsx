import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import ApplicantLogoutButton from '@/features/applicant-portal/auth/ApplicantLogoutButton';
import { APPLICANT_COOKIE, getApplicantForDashboard } from '@/features/applicant-portal/auth/applicantAuth.server';
import { constructMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = constructMetadata({
  title: 'Applicant Dashboard',
  description: 'View your GTSInfo applicant account.',
  path: '/applicant/dashboard',
  noIndex: true,
});

export default async function ApplicantDashboardPage() {
  const jar = await cookies();
  const access = await getApplicantForDashboard(jar.get(APPLICANT_COOKIE)?.value);
  if (access.status === 'unauthenticated') redirect('/login');

  return (
    <main className="min-h-screen bg-softblue-50/70 px-4 py-28 sm:px-6">
      <div className="mx-auto max-w-3xl rounded-3xl border border-brandBorder bg-white p-8 shadow-subtle sm:p-12">
        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-primary">Candidate Portal</p>
        {access.status === 'unavailable' ? (
          <>
            <h1 className="text-2xl font-extrabold text-brandText-primary">Applicant Dashboard</h1>
            <p role="alert" className="mt-3 text-sm text-brandText-secondary">
              We couldn’t check your account right now. Refresh the page to try again.
            </p>
          </>
        ) : (
          <>
            <h1 className="break-words text-2xl font-extrabold text-brandText-primary sm:text-3xl">
              Welcome, {access.account.fullName}
            </h1>
            <p className="mt-3 break-all text-sm text-brandText-secondary">{access.account.email}</p>
            <p className="mt-2 text-sm text-brandText-secondary">You are signed in to your GTSInfo applicant account.</p>
            <div className="mt-6 flex flex-wrap items-start gap-5 border-t border-brandBorder pt-6">
              <ApplicantLogoutButton />
              <Link prefetch={false} href="/jobs" className="px-1 py-2.5 text-sm font-semibold text-primary hover:underline">
                Browse open jobs
              </Link>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
