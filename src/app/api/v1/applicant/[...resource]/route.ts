import {
  applicantTrustedOrigin, applicantResourceUpstream, selectApplicantCookie,
} from '@/features/applicant-portal/auth/applicantAuth.server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BODY_LIMIT = 4096;
const PROFILE_BODY_LIMIT=65536;
const FILE_REQUEST_LIMIT = 4 * 1024 * 1024 + 4096;
const routeHeaders = () => new Headers({
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
  'Content-Type': 'application/json; charset=utf-8',
});
const answer = (status: number, message: string) => Response.json({ success: false, message }, { status, headers: routeHeaders() });
type Context = { params: Promise<{ resource: string[] }> };

function candidateResource(method: string, segments: string[]) {
  const [page,id,action] = segments;
  if (segments.length === 1) {
    if(page==='offers'&&method==='GET')return {path:'/offers',paged:true};
    if (page === 'profile' && ['GET','PATCH'].includes(method)) return { path: '/profile' };
    if (['documents','applications'].includes(page) && ['GET','POST'].includes(method)) {
      return { path: '/' + page, paged: method === 'GET', upload: page === 'documents' && method === 'POST' };
    }
  }
  if (!id || !ID.test(id)) return undefined;
  if(segments.length===4 && page==='applications' && action==='onboarding' && segments[3]==='submit' && method==='POST')return {path:'/applications/'+id+'/onboarding/submit',upload:true};
  if(segments.length===3 && page==='applications' && action==='offers' && method==='GET')return {path:'/applications/'+id+'/offers',paged:true};
  if(segments.length===5 && page==='applications' && action==='offers' && ID.test(segments[3])){
    if(segments[4]==='download' && method==='GET') return {path:'/applications/'+id+'/offers/'+segments[3]+'/download',download:true};
    if(segments[4]==='respond' && method==='POST') return {path:'/applications/'+id+'/offers/'+segments[3]+'/respond'};
  }
  if(segments.length===3 && page==='applications' && action==='recruitment-events' && method==='GET')return {path:'/applications/'+id+'/recruitment-events',paged:true};
  if (segments.length===5 && page==='applications' && action==='interviews' && ID.test(segments[3]) && segments[4]==='respond' && method==='POST') return {path:'/applications/'+id+'/interviews/'+segments[3]+'/respond'};
  if (segments.length === 2 && page === 'documents' && method === 'DELETE') return { path: '/documents/' + id };
  if (segments.length === 2 && page === 'applications' && method === 'GET') return { path: '/applications/' + id };
  if (segments.length === 3 && page === 'documents' && action === 'download' && method === 'GET') {
    return { path: '/documents/' + id + '/download', download: true };
  }
}

function pageQuery(q: URLSearchParams) {
  const page = q.get('page') ?? '1';
  const pageSize = q.get('pageSize') ?? '10';
  if (!/^[1-9]\d{0,5}$/.test(page) || !/^(?:[1-9]|10)$/.test(pageSize)) return undefined;
  return '?' + new URLSearchParams({ page, pageSize }).toString();
}

async function readBody(request: Request, max: number) {
  if (!request.body) return '';
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let result = '';
  let size = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) return result + decoder.decode();
      size += chunk.value.byteLength;
      if (size > max) {
        void reader.cancel().catch(() => {});
        return null;
      }
      result += decoder.decode(chunk.value, { stream: true });
    }
  } finally { reader.releaseLock(); }
}

async function handle(request: Request, context: Context) {
  const method = request.method;
  const resource = candidateResource(method, (await context.params).resource);
  if (!resource) return answer(404, 'Not found.');
  const cookie = selectApplicantCookie(request.headers.get('cookie'));
  if (!cookie) return answer(401, 'Sign in first.');
  const trusted = applicantTrustedOrigin();
  const origin = request.headers.get('origin');
  if (method !== 'GET' && (!trusted || origin !== trusted)) return answer(403, 'Request origin not permitted.');
  const query = resource.paged ? pageQuery(new URL(request.url).searchParams) : '';
  if (query === undefined) return answer(400, 'Invalid page.');
  try {
    let body: string | undefined;
    if (['PATCH','POST'].includes(method)) {
      if (!/^application\/json(?:\s*;|\s*$)/i.test(request.headers.get('content-type') || '')) return answer(415, 'JSON is required.');
      const raw = await readBody(request, resource.upload ? FILE_REQUEST_LIMIT : resource.path==='/profile' ? PROFILE_BODY_LIMIT : BODY_LIMIT);
      if (raw === null) return answer(413, 'The document is too large.');
      body = raw;
    }
    const upstream = await applicantResourceUpstream(resource.path + query, { method, cookie, origin: method === 'GET' ? undefined : origin ?? undefined, body });
    const headers = routeHeaders();
    if (resource.download && upstream.ok) {
      const mime = upstream.headers.get('content-type')?.split(';')[0] || 'application/octet-stream';
      headers.set('Content-Type', ['application/pdf','image/jpeg','image/png'].includes(mime) ? mime : 'application/octet-stream');
      const disposition = upstream.headers.get('content-disposition');
      headers.set('Content-Disposition', disposition?.startsWith('attachment;') ? disposition : 'attachment');
    }
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch { return answer(503, 'Applicant service unavailable.'); }
}

export const GET = handle;
export const PATCH = handle;
export const POST = handle;
export const DELETE = handle;
