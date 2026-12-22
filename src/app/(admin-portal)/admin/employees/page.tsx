import { Metadata } from 'next';
import EmployeeDirectoryPage from '@/features/admin-portal/employees/EmployeeDirectoryPage';
import { constructMetadata } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'Employee Directory - GTS Admin',
  description: 'Manage workforce profiles and generate digital identification cards.',
  path: '/admin/employees',
  noIndex: true,
});

export default function Page() {
  return <EmployeeDirectoryPage />;
}
