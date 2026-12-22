import type { Metadata } from 'next';
import AdminApplicationsPage from '@/features/admin-portal/applications/AdminApplicationsPage';
import { constructMetadata } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'Applications - GTS Admin',
  description: 'Review submitted applications in the GTSInfo admin portal.',
  path: '/admin/applications',
  noIndex: true,
});

export default function Page() {
  return <AdminApplicationsPage />;
}
