import { readUpstream } from '@/lib/upstream-read';
import type { ApplicationRequirements } from '@/features/applicant-portal/applications/applicationRequirements';
import type { Job } from '@/types';

export type PublicJob = Omit<Job, 'status' | 'deadline' | 'salaryRange' | 'isSampleNotice'> & {
  slug: string;
  deadline: string | null;
  salaryRange: string | null;
  status: 'open';
  applicationRequirements?: ApplicationRequirements;
};

const fromApi = (job: Omit<PublicJob, 'status'>): PublicJob => ({ ...job, status: 'open' });
const base = () => {
  const internal = typeof window === 'undefined' ? process.env.CAREERS_API_INTERNAL_URL : undefined;
  const api = internal || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
  const value = api.replace(/\/+$/, '');
  return value + '/public/jobs';
};

export const PUBLIC_JOB_PAGE_SIZE = 10;

export interface PublicJobListOptions {
  q?: string;
  department?: string;
  employmentType?: string;
  location?: string;
  workMode?: string;
  featured?: boolean;
  page?: number;
  pageSize?: number;
}

export interface PublicJobPage {
  jobs: PublicJob[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
}

export interface PublicJobFacets {
  departments: string[];
  employmentTypes: string[];
  locations: string[];
}

export function publicJobsQuery(options: PublicJobListOptions = {}): string {
  const query = new URLSearchParams({
    page: String(options.page ?? 1),
    pageSize: String(options.pageSize ?? PUBLIC_JOB_PAGE_SIZE),
  });
  for (const [key, value] of Object.entries(options)) {
    if (key !== 'page' && key !== 'pageSize' && value !== undefined && value !== '') {
      query.set(key, String(value));
    }
  }
  return query.toString();
}

export async function listPublicJobs(query: string, signal?: AbortSignal): Promise<PublicJobPage> {
  const res = await fetch(`${base()}?${query}`, { cache: 'no-store', signal });
  if (!res.ok) throw new Error('Could not load job listings.');
  const body: { data: Array<Omit<PublicJob, 'status'>>; pagination: PublicJobPage['pagination'] } = await res.json();
  if (!body.pagination || body.data.length > body.pagination.pageSize || body.pagination.pageSize > PUBLIC_JOB_PAGE_SIZE) {
    throw new Error('Job pagination is unavailable.');
  }
  return { jobs: body.data.map(fromApi), pagination: body.pagination };
}

export async function getPublicJobFacets(signal?: AbortSignal): Promise<PublicJobFacets> {
  const res = await fetch(`${base()}/facets/options`, { cache: 'no-store', signal });
  if (!res.ok) throw new Error('Could not load job filter suggestions.');
  const body: { data: PublicJobFacets } = await res.json();
  return body.data;
}

export async function getPublicJob(id: string, signal?: AbortSignal): Promise<PublicJob | null> {
  const res = await readUpstream(`${base()}/${encodeURIComponent(id)}`, { cache: 'no-store', signal });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('Could not load job details.');
  const body: { data: Omit<PublicJob, 'status'> } = await res.json();
  return fromApi(body.data);
}
