import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { APPLICANT_COOKIE, getApplicantForDashboard, selectApplicantCookie } from '../auth/applicantAuth.server';
import { applicantAuthLink } from './apply-path';

export async function requireApplicant(next?: string) {
  const jar = await cookies();
  const raw = await headers();
  const value = raw.has('cookie') ? selectApplicantCookie(raw.get('cookie')) : jar.get(APPLICANT_COOKIE)?.value;
  const access = await getApplicantForDashboard(value);
  if (access.status === 'unauthenticated') redirect(applicantAuthLink('/login', next));
  return access;
}
