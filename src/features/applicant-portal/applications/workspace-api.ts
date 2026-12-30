import {notifyDataChanged} from '@/lib/liveData';
import type { OnboardingRecord } from './OnboardingSummary';
import type { OfferRecord } from './OfferSummary';
import type { ApplicationPipeline, RecruitmentEvent } from './RecruitmentTimeline';
export const MAX_DOCUMENT_SIZE = 3 * 1024 * 1024;
export const PAGE_SIZE = 10;
import type { DocumentKind, ApplicationRequirements } from './applicationRequirements';
export type { DocumentKind } from './applicationRequirements';
export type ApplicantStatus = 'SUBMITTED' | 'UNDER_REVIEW' | 'SHORTLISTED' | 'REJECTED';
export interface EmploymentEntry { company:string; designation:string; startMonth:string; endMonth:string|null; current:boolean; responsibilities:string }
export interface Profile {
  fullName: string;
  email: string;
  phone: string | null;
  education: string | null;
  skills: string[];
  experienceYears: number | null;
  location: string | null;
  college: string | null;
  graduationYear: number | null;
  employer: string | null;
  linkedinUrl: string | null;
  githubUrl: string | null;
  portfolioUrl: string | null;
  noticePeriodDays?: number | null;
  expectedSalaryAnnual?: number | null;
  employmentHistory?: EmploymentEntry[];
}
export interface ApplicantDocument {
  id: string; kind: DocumentKind; fileName: string; mimeType: string; sizeBytes: number; createdAt: string; attached: boolean;
}
export interface ApplicationRecord {
  id: string; reference: string; status: ApplicantStatus; jobId: string; jobTitle: string; submittedAt: string; updatedAt: string;
  interviewStage?:string|null;interviewPosition?:number|null;interviewState?:string|null;recruitmentOutcome?:string|null;offerState?:string|null;onboardingState?:string|null;
}
export type OfferDirectoryRow=OfferRecord & {applicationId:string;reference:string;jobTitle:string};
export interface ApplicationDetail extends ApplicationRecord {
  profile: Profile;
  pipeline?: ApplicationPipeline | null; offer?:OfferRecord|null;onboarding?:OnboardingRecord|null;
  recruitmentEvents?:RecruitmentEvent[];
  requirements?: ApplicationRequirements;
  documents: ApplicantDocument[];
}
export interface Pager { page: number; pageSize: number; total: number; totalPages: number; }
export interface ListResult<T> { data: T[]; pagination: Pager; }
export interface ProfileResult { data: Profile; phoneRequired: boolean; }

export class ApplicantWorkspaceError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) { super(message); }
}

const prefix = '/api/v1/applicant';
async function request<T>(path: string, opts: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(prefix + path, {
      ...opts,
      credentials: 'same-origin',
      cache: 'no-store',
      headers: opts.body ? { 'Content-Type': 'application/json' } : undefined,
    });
  } catch (error) {
    if (opts.signal?.aborted) throw error;
    throw new ApplicantWorkspaceError(503, '', 'Could not connect. Please try again.');
  }
  const payload = await res.json().catch(() => null);
  if (res.ok && payload?.success === true) {if(opts.method&&opts.method!=='GET')notifyDataChanged();return payload as T;}
  const code = typeof payload?.code === 'string' ? payload.code : '';
  const text = res.status === 401 ? 'Your session ended. Sign in to continue.' :
    res.status === 413 ? 'Files can be at most 3 MB.' :
    res.status === 429 ? 'Too many requests. Wait a moment and try again.' :
    res.status >= 500 ? 'The applicant service is unavailable. Please try again.' :
    res.status === 404 ? 'This item is no longer available.' :
    'The request could not be completed. Check your entries and try again.';
  throw new ApplicantWorkspaceError(res.status, code, text);
}

const paged = (page: number, extra?: Record<string, string>) =>
  new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE), ...extra }).toString();
const idPart = (value: string) => encodeURIComponent(value);
const withBody = (method: string, data: unknown): RequestInit => ({ method, body: JSON.stringify(data) });
export const applicantWorkspace = {
 myOffers:(page:number,signal?:AbortSignal)=>request<ListResult<OfferDirectoryRow>>('/offers?'+paged(page),{signal}),
 submitOnboarding:(id:string,input:{phone:string;emergencyContact:string;bloodGroup:string;fileName:string;contentBase64:string;consent:true})=>request<{data:ApplicationDetail}>('/applications/'+idPart(id)+'/onboarding/submit',withBody('POST',input)),

 offers:(id:string,page:number,signal?:AbortSignal)=>request<ListResult<OfferRecord>>('/applications/'+idPart(id)+'/offers?'+paged(page),{signal}),
 offerDownload:(id:string,offerId:string)=>prefix+'/applications/'+idPart(id)+'/offers/'+idPart(offerId)+'/download',
 respondOffer:(id:string,offerId:string,action:'ACCEPT'|'DECLINE',note:string)=>request<{data:ApplicationDetail}>('/applications/'+idPart(id)+'/offers/'+idPart(offerId)+'/respond',withBody('POST',{action,note})),

  profile: (signal?: AbortSignal) => request<ProfileResult>('/profile', { signal }),
  saveProfile: (profile: Partial<Omit<Profile, 'email'>>) => request<ProfileResult>('/profile', withBody('PATCH', profile)),
  documents: (page: number, signal?: AbortSignal) => request<ListResult<ApplicantDocument>>('/documents?' + paged(page), { signal }),
  addDocument: (kind: DocumentKind, fileName: string, contentBase64: string) =>
    request<{data:ApplicantDocument}>('/documents', withBody('POST', {kind,fileName,contentBase64})),
  removeDocument: (id: string) => request('/documents/' + idPart(id), { method: 'DELETE' }),
  download: (id: string) => prefix + '/documents/' + idPart(id) + '/download',
  applications: (page: number, signal?: AbortSignal) => request<ListResult<ApplicationRecord>>('/applications?' + paged(page), { signal }),
  application: (id: string, signal?: AbortSignal) => request<{data:ApplicationDetail}>('/applications/' + idPart(id), { signal }),
  recruitmentEvents:(id:string,page:number,signal?:AbortSignal)=>request<ListResult<RecruitmentEvent>>('/applications/'+idPart(id)+'/recruitment-events?'+paged(page),{signal}),
  respondInterview:(applicationId:string,interviewId:string,action:'ACCEPT'|'REQUEST_RESCHEDULE',note='')=>request<{data:ApplicationDetail}>('/applications/'+idPart(applicationId)+'/interviews/'+idPart(interviewId)+'/respond',withBody('POST',{action,note})),
  submit: (jobId: string, resumeId: string, certificateIds: string[]) =>
    request<{data:ApplicationRecord}>('/applications', withBody('POST', {jobId,resumeId,certificateIds,privacyAcknowledged:true})),
};

export function actionError(error: unknown, fallback: string) {
  return error instanceof ApplicantWorkspaceError && (error.status === 401 || error.status >= 500 || error.status === 429)
    ? error.message : fallback;
}
