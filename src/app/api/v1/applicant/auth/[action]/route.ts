import {
  applicantTrustedOrigin,
  applicantUpstream,
  getApplicantSetCookie,
  selectApplicantCookie,
} from '@/features/applicant-portal/auth/applicantAuth.server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BODY = 4096;
const POST_ACTIONS = ['register', 'login', 'logout', 'forgot-password', 'reset-password', 'change-password'] as const;
type Context = { params: Promise<{ action: string }> };
type PostAction = (typeof POST_ACTIONS)[number];

function response(status: number, message: string) {
  return Response.json({ success: false, message }, { status, headers: { 'Cache-Control': 'no-store' } });
}

async function boundedBody(request: Request) {
  if (!request.body) return '{}';
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let count = 0;
  let body = '';
  try {
    while (true) {
      const piece = await reader.read();
      if (piece.done) return body + decoder.decode();
      count += piece.value.byteLength;
      if (count > MAX_BODY) {
        await reader.cancel().catch(() => {});
        return null;
      }
      body += decoder.decode(piece.value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
}

function locationIndependentHeaders() {
  return new Headers({
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
  });
}

export async function GET(request: Request, context: Context) {
  if ((await context.params).action !== 'me') return response(404, 'Not found.');
  const cookie = selectApplicantCookie(request.headers.get('cookie'));
  if (!cookie) return response(401, 'Sign in to continue.');
  try {
    const upstream = await applicantUpstream('me', { cookie });
    return new Response(upstream.body, { status: upstream.status, headers: locationIndependentHeaders() });
  } catch {
    return response(503, 'Applicant service unavailable.');
  }
}

export async function POST(request: Request, context: Context) {
  const { action } = await context.params;
  if (!(POST_ACTIONS as readonly string[]).includes(action)) return response(404, 'Not found.');
  const origin = request.headers.get('origin');
  const trusted = applicantTrustedOrigin();
  if (!trusted) return response(503, 'Applicant service unavailable.');
  if (origin !== trusted) return response(403, 'Request origin not permitted.');
  if (!/^application\/json(?:\s*;|\s*$)/i.test(request.headers.get('content-type') || '')) {
    return response(415, 'JSON is required.');
  }
  try {
    const body = await boundedBody(request);
    if (body === null) return response(413, 'Request body is too large.');
    const cookie = action === 'login' || action === 'logout' || action === 'change-password'
      ? selectApplicantCookie(request.headers.get('cookie')) : undefined;
    const upstream = await applicantUpstream(action as PostAction, { body, cookie, origin });
    const headers = locationIndependentHeaders();
    if (upstream.ok && (action === 'login' || action === 'logout' || action === 'change-password')) {
      const setCookie = getApplicantSetCookie(upstream);
      if (!setCookie) return response(503, 'Applicant session could not be updated.');
      headers.set('Set-Cookie', setCookie);
    }
    const retryAfter = upstream.headers.get('retry-after');
    if (retryAfter && /^\d{1,9}$/.test(retryAfter)) headers.set('Retry-After', retryAfter);
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch {
    return response(503, 'Applicant service unavailable.');
  }
}
