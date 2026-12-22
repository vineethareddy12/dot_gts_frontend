import type { Job } from '@/types';

export type PublicJob = Omit<Job, 'status' | 'deadline' | 'salaryRange' | 'isSampleNotice'> & {
  slug: string;
  deadline: string | null;
  salaryRange: string | null;
  status: 'open';
};

const fromApi = (job: Omit<PublicJob, 'status'>): PublicJob => ({ ...job, status: 'open' });
const base = () => {
  const internal = typeof window === 'undefined' ? process.env.CAREERS_API_INTERNAL_URL : undefined;
  const api = internal || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
  const value = api.replace(/\/+$/, '');
  return value + '/public/jobs';
};

export async function listPublicJobs(options?: { featured?: boolean }): Promise<PublicJob[]> {
  const url = base() + (options?.featured ? '?featured=true' : '');
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error('Could not load job listings.');
  const body: { data: Array<Omit<PublicJob, 'status'>> } = await res.json();
  return body.data.map(fromApi);
}

export async function getPublicJob(id: string): Promise<PublicJob | null> {
  const res = await fetch(`${base()}/${encodeURIComponent(id)}`, { cache: 'no-store' });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('Could not load job details.');
  const body: { data: Omit<PublicJob, 'status'> } = await res.json();
  return fromApi(body.data);
}
