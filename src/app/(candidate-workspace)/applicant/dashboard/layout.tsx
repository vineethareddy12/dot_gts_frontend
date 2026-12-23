import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import ApplicantShell from '@/features/applicant-portal/applications/ApplicantShell';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Applicant Dashboard', robots: { index: false, follow: false } };
export default function ApplicantLayout({ children }: { children: ReactNode }) {
  return <ApplicantShell>{children}</ApplicantShell>;
}
