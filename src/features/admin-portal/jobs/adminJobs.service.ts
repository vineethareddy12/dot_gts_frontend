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
};

export type AdminJob = JobFields & {
  id: string;
  slug: string;
  status: 'draft' | 'open' | 'closed';
  isExpired: boolean;
  createdAt: string;
  updatedAt: string;
};

type Payload<T> = { data: T };
const path = '/admin/jobs';
const jobPath = (id: string) => path + '/' + encodeURIComponent(id);

export const adminJobs = {
  list: async () => (await apiClient.get<Payload<AdminJob[]>>(path, { cache: 'no-store' })).data,
  get: async (id: string) => (await apiClient.get<Payload<AdminJob>>(jobPath(id), { cache: 'no-store' })).data,
  create: async (fields: JobFields) => (await apiClient.post<Payload<AdminJob>>(path, fields)).data,
  update: async (id: string, fields: JobFields) => (await apiClient.patch<Payload<AdminJob>>(jobPath(id), fields)).data,
  publish: async (id: string) => (await apiClient.post<Payload<AdminJob>>(jobPath(id) + '/publish')).data,
  close: async (id: string) => (await apiClient.post<Payload<AdminJob>>(jobPath(id) + '/close')).data,
};
