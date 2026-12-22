import { Metadata } from 'next';
import ResetPasswordPage from '@/features/applicant-portal/auth/ResetPasswordPage';
import { constructMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { ...constructMetadata({
  title: 'Reset Password - Candidate Portal',
  description: 'Set a new secure password for your GTSInfo candidate recruitment account.',
  path: '/reset-password',
  noIndex: true,
}), referrer: 'no-referrer' };

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const { token } = await searchParams;
  const validToken = typeof token === 'string' && /^[A-Za-z0-9_-]{43}$/.test(token) ? token : null;
  return <ResetPasswordPage token={validToken} />;
}
