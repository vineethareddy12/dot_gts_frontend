import { readUpstream } from '../../../lib/upstream-read';
import { isApplicantAccount } from './applicantAuth.shared';

export const APPLICANT_COOKIE = 'applicant_session';
const COOKIE_VALUE = /^[A-Za-z0-9_-]{43}$/;
// The staging API can need more than a minute to wake after inactivity.
// Keep the upstream deadline below the hosting function's 300-second limit.
const UPSTREAM_TIMEOUT_MS = 90_000;

function backendBase() {
  const base = process.env.APPLICANT_API_URL || process.env.NEXT_PUBLIC_API_URL ||
    (process.env.NODE_ENV !== 'production' ? 'http://localhost:5000/api/v1' : undefined);
  if (!base) throw new Error('Applicant API is not configured');
  const url = new URL(base);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.username || url.password || url.search || url.hash ||
    (url.protocol !== 'https:' && !(local && process.env.NODE_ENV !== 'production' && url.protocol === 'http:'))) {
    throw new Error('Applicant API is not configured');
  }
  return url.href.replace(/\/+$/, '');
}

export function applicantTrustedOrigin() {
  const site = process.env.APPLICANT_SITE_ORIGIN || process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_SITE_URL || (process.env.NODE_ENV !== 'production' ? 'http://localhost:3000' : '');
  try {
    return new URL(site).origin;
  } catch {
    return '';
  }
}

export function selectApplicantCookie(rawCookie: string | null) {
  const candidates = (rawCookie || '').split(';').map((part) => part.trim())
    .filter((part) => part.startsWith(APPLICANT_COOKIE + '='));
  if (candidates.length !== 1) return undefined;
  const value = candidates[0].slice(APPLICANT_COOKIE.length + 1);
  return COOKIE_VALUE.test(value) ? value : undefined;
}

export function getApplicantSetCookie(response: Response) {
  const candidates = response.headers.getSetCookie().filter((value) =>
    value.startsWith(APPLICANT_COOKIE + '='));
  if (candidates.length !== 1) return undefined;
  const cookie = candidates[0];
  if (/(?:^|;)\s*Domain\s*=/i.test(cookie) || !/;\s*HttpOnly(?:\s*;|\s*$)/i.test(cookie) ||
    !/;\s*SameSite=Lax(?:\s*;|\s*$)/i.test(cookie) ||
    !/;\s*Path=\/(?:\s*;|\s*$)/i.test(cookie) ||
    (process.env.NODE_ENV === 'production' && !/;\s*Secure(?:\s*;|\s*$)/i.test(cookie))) return undefined;
  return cookie;
}

type Action = 'register' | 'login' | 'me' | 'logout' | 'forgot-password' | 'reset-password' | 'change-password';
export async function applicantUpstream(action: Action, opts: { cookie?: string; origin?: string; body?: string } = {}) {
  const headers = new Headers({ Accept: 'application/json' });
  if (opts.cookie && COOKIE_VALUE.test(opts.cookie)) headers.set('Cookie', APPLICANT_COOKIE + '=' + opts.cookie);
  if (opts.origin) headers.set('Origin', opts.origin);
  if (opts.body !== undefined) headers.set('Content-Type', 'application/json');
  const url = backendBase() + '/applicant/auth/' + action;
  if (action === 'me') return readUpstream(url, { cache: 'no-store', redirect: 'error', headers });
  return fetch(url, {
    method: 'POST',
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    headers,
    body: opts.body,
  });
}

export async function getApplicantForDashboard(cookie?: string) {
  if (!cookie || !COOKIE_VALUE.test(cookie)) return { status: 'unauthenticated' } as const;
  try {
    const response = await applicantUpstream('me', { cookie });
    if (response.status === 401 || response.status === 403) return { status: 'unauthenticated' } as const;
    if (!response.ok) {
      console.warn('Applicant dashboard session check unavailable', { status: response.status });
      return { status: 'unavailable' } as const;
    }
    const payload = await response.json();
    if (!payload?.success || !isApplicantAccount(payload.data)) return { status: 'unavailable' } as const;
    return { status: 'authenticated', account: payload.data } as const;
  } catch (error) {
    console.warn('Applicant dashboard session check failed', { kind: error instanceof Error ? error.name : 'UnknownError' });
    return { status: 'unavailable' } as const;
  }
}

export async function applicantResourceUpstream(path: string, opts: { method: string; cookie: string; origin?: string; body?: string }) {
  if (!COOKIE_VALUE.test(opts.cookie) || !/^\/(?:profile|documents|applications|offers)(?:[/?]|$)/.test(path)) {
    throw new Error('Invalid applicant resource');
  }
  const headers = new Headers({ Accept: 'application/json' });
  headers.set('Cookie', APPLICANT_COOKIE + '=' + opts.cookie);
  if (opts.origin) headers.set('Origin', opts.origin);
  if (opts.body !== undefined) headers.set('Content-Type', 'application/json');
  const url = backendBase() + '/applicant' + path;
  if (opts.method === 'GET') return readUpstream(url, { headers, cache: 'no-store', redirect: 'error' });
  return fetch(url, {
    method: opts.method, headers, body: opts.body, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  });
}
