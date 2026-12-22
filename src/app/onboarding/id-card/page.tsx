import { Metadata } from 'next';
import EmployeeOnboardingPage from '@/features/public-website/onboarding/EmployeeOnboardingPage';
import { constructMetadata } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'Employee ID Card Registration - GTS Technologies',
  description: 'Self-service registration portal for GTS employee digital pass generation.',
  path: '/onboarding/id-card',
});

export default function Page() {
  return <EmployeeOnboardingPage />;
}
