import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import ApplicantLogoutButton from '@/features/applicant-portal/auth/ApplicantLogoutButton';
import { APPLICANT_HOME as dashboard } from '@/features/applicant-portal/applications/apply-path';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Applicant Dashboard', robots: { index: false, follow: false } };
const navigation = [
  ['Dashboard',''], ['My Profile','/profile'], ['My Documents','/documents'], ['Jobs / Apply','/jobs'], ['My Applications','/applications'],
];

export default function ApplicantLayout({children}:{children:ReactNode}) {
  return <main className="min-h-screen bg-softblue-50/70 px-4 py-28 sm:px-6">
    <div className="mx-auto max-w-5xl">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-brandBorder bg-white p-4">
        <nav aria-label="Applicant dashboard" className="flex flex-wrap gap-2">
          {navigation.map(([label,path])=><Link prefetch={false} key={path} href={dashboard+path} className="rounded-xl bg-softblue-50 px-3 py-2 text-sm font-semibold text-primary hover:underline">{label}</Link>)}
        </nav>
        <ApplicantLogoutButton/>
      </div>
      {children}
    </div>
  </main>;
}
