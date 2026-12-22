import { Metadata } from 'next';
import AddEmployeePage from '@/features/admin-portal/employees/AddEmployeePage';
import { constructMetadata } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'Onboard Employee - GTS Admin',
  description: 'Register a new employee into the workforce directory.',
  path: '/admin/employees/create',
  noIndex: true,
});

export default function Page() {
  return <AddEmployeePage />;
}
