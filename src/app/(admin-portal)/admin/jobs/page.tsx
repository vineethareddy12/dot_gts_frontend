import type { Metadata } from 'next';
import AdminJobsPage from '@/features/admin-portal/jobs/AdminJobsPage';
import { constructMetadata } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'Job Postings - GTS Admin',
  description: 'Manage public Careers vacancies.',
  path: '/admin/jobs',
  noIndex: true,
});

export default function Page() {
  return <AdminJobsPage />;
}
