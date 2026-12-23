import type { ApplicationRequirements } from '@/features/applicant-portal/applications/applicationRequirements';
import type { PageMeta } from '../components/AdminPager';
import { apiClient } from '@/services/api/apiClient';

export type JobFields = {
  title: string;
  department: string;
  employmentType: 'Full-time' | 'Internship' | 'Part-time' | 'Contract';
  location: string;
  workMode: 'Hybrid' | 'On-site' | 'Remote';
  experience: string;
  openings: number;
  salaryRange: string | null;
  deadline: string | null;
  isFeatured: boolean;
  summary: string;
  responsibilities: string[];
  qualifications: string[];
  technicalSkills: string[];
  applicationRequirements: ApplicationRequirements;
};

export type AdminJob = JobFields & {
  id: string;
  slug: string;
  status: 'draft' | 'open' | 'closed';
  isExpired: boolean;
  createdAt: string;
  updatedAt: string;
};

export type AdminJobSummary = Pick<AdminJob, 'id' | 'title' | 'department' | 'employmentType' |
  'location' | 'workMode' | 'status' | 'isExpired' | 'isFeatured' | 'deadline'>;
export type JobStatusCounts = Record<'all' | 'draft' | 'published' | 'expired' | 'closed', number>;
export type JobsPage = {
  data: AdminJobSummary[];
  pagination: PageMeta;
  statusCounts: JobStatusCounts;
  facets: { departments: string[]; locations: string[] };
};

type Payload<T> = { data: T };
const path = '/admin/jobs';
const jobPath = (id: string) => path + '/' + encodeURIComponent(id);

export const adminJobs = {
  list: (page: number, filters: Record<string, string>) => {
    const params = new URLSearchParams({ page: String(page), pageSize: '10' });
    for (const [name, value] of Object.entries(filters)) if (value.trim()) params.set(name, value.trim());
    return apiClient.get<JobsPage>(path + '?' + params.toString(), { cache: 'no-store' });
  },
  get: async (id: string) => (await apiClient.get<Payload<AdminJob>>(jobPath(id), { cache: 'no-store' })).data,
  create: async (fields: JobFields) => (await apiClient.post<Payload<AdminJob>>(path, fields)).data,
  update: async (id: string, fields: JobFields) => (await apiClient.patch<Payload<AdminJob>>(jobPath(id), fields)).data,
  publish: async (id: string) => (await apiClient.post<Payload<AdminJob>>(jobPath(id) + '/publish')).data,
  close: async (id: string) => (await apiClient.post<Payload<AdminJob>>(jobPath(id) + '/close')).data,
};
