import type {OnboardingRecord} from '@/features/applicant-portal/applications/OnboardingSummary';
import type { OfferRecord } from '@/features/applicant-portal/applications/OfferSummary';
import type { ApplicationPipeline, InterviewAppointment, RecruitmentEvent } from '@/features/applicant-portal/applications/RecruitmentTimeline';
import type { EmploymentEntry } from '@/features/applicant-portal/applications/workspace-api';
import type { ApplicationRequirements, DocumentKind } from '@/features/applicant-portal/applications/applicationRequirements';
import type { PageMeta } from '../components/AdminPager';
import { apiClient } from '@/services/api/apiClient';

export const applicationStatuses = ['SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED', 'REJECTED'] as const;
export type ApplicationStatus = typeof applicationStatuses[number];
export const statusLabels: Record<ApplicationStatus, string> = {
  SUBMITTED: 'Submitted',
  UNDER_REVIEW: 'Under Review',
  SHORTLISTED: 'Shortlisted',
  REJECTED: 'Rejected',
};

export interface ApplicationSummary {
  id: string;
  reference: string;
  status: ApplicationStatus;
  jobId: string;
  jobTitle: string;
  fullName: string;
  email: string;
  interviewStage?: string | null;
  interviewPosition?:number|null; interviewState?:string|null; recruitmentOutcome?:string|null;offerState?:string|null;onboardingState?:string|null;
  submittedAt: string;
  updatedAt: string;
}

export interface SubmittedProfile {
  fullName: string;
  email: string;
  phone?: string | null;
  education?: string | null;
  skills?: string[] | null;
  experienceYears?: number | null;
  location?: string | null;
  college?: string | null; graduationYear?: number | null; employer?: string | null;
  linkedinUrl?: string | null; githubUrl?: string | null; portfolioUrl?: string | null;
  noticePeriodDays?: number | null; expectedSalaryAnnual?: number | null; employmentHistory?: EmploymentEntry[];
}

export interface SubmittedDocument {
  id: string;
  kind: DocumentKind;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}
export interface InternalNote {
  id: string;
  text: string;
  actorName?: string | null;
  createdAt: string;
}
export interface ReviewHistory {
  id: string;
  fromStatus: ApplicationStatus | null;
  toStatus: ApplicationStatus;
  actorName?: string | null;
  createdAt: string;
}
export interface ApplicationDetail extends ApplicationSummary {
  profile: SubmittedProfile;
  pipeline?: ApplicationPipeline | null; offer?:OfferRecord|null;onboarding?:OnboardingRecord|null;
  recruitmentEvents?:RecruitmentEvent[]; interviewHistory?:Array<InterviewAppointment & {feedback?:string|null}>;
  requirements?: ApplicationRequirements;
  documents: SubmittedDocument[];
  notes: InternalNote[];
  history: ReviewHistory[];
  nextStatuses: ApplicationStatus[];
}
export const recruitmentStages = {IN_PROCESS:'Shortlisted in process',SELECTED:'Selected',OFFER_ISSUED:'Offer issued',OFFER_ACCEPTED:'Offer accepted',ONBOARDING_PENDING:'HR approval pending',ONBOARDED:'Onboarded'} as const;
export type RecruitmentStage = keyof typeof recruitmentStages;
export interface ApplicationsFilter {
  stage?: RecruitmentStage | '';
  status?: ApplicationStatus | '';
  jobId?: string;
  search?: string;
  page: number;
}
type Payload<T> = { success: boolean; data: T };
export type ApplicationsPage<T> = Payload<T[]> & { pagination: PageMeta };

const base = '/admin/applications';
const path = (id: string) => base + '/' + encodeURIComponent(id);
const pageQuery = (page: number) => new URLSearchParams({ page: String(page), pageSize: '10' });
const reads = (signal?: AbortSignal): RequestInit => ({ cache: 'no-store', signal });
export type JobPipeline={id:string;title:string;version:number;createdAt:string|null;rounds:{name:string}[];counts:Partial<Record<ApplicationStatus,number>>;interviewProcesses:number;recruitmentCounts?:Record<string,number>;offerCounts?:Record<string,number>;onboardingCounts?:Record<string,number>};
export type InterviewSchedule={requestId:string;roundPosition:number;replacesId:string|null;scheduledAt:string;durationMinutes:number;timezone:string;mode:'ONLINE'|'IN_PERSON'|'TELEPHONE';location:string;interviewer:string;instructions:string};
export const adminApplications = {
 onboardingDepartments:(page:number)=>apiClient.get<ApplicationsPage<{id:string;name:string}>>('/admin/employees/departments?'+pageQuery(page)),
 inviteOnboarding:(id:string,input:{department:string;designation:string;location:string;employmentType:'Full-Time'|'Part-Time'|'Contract'|'Intern';reportingManager:string})=>apiClient.post<Payload<ApplicationDetail>>(path(id)+'/onboarding/invite',input),
 cancelOnboarding:(id:string)=>apiClient.post<Payload<ApplicationDetail>>(path(id)+'/onboarding/cancel',{}),

 offers:(id:string,page:number,signal?:AbortSignal)=>apiClient.get<ApplicationsPage<OfferRecord>>(path(id)+'/offers?'+pageQuery(page),reads(signal)),
 createOffer:(id:string,input:{requestId:string;designation:string;joiningDate:string;respondBy:string;annualCtc:number|null;fileName:string;contentBase64:string;revisionReason?:string})=>apiClient.post<Payload<ApplicationDetail>>(path(id)+'/offers',input),
 generateOffer:(id:string,input:{requestId:string;designation:string;joiningDate:string;respondBy:string;revisionReason?:string;terms:{department:string;employmentType:string;compensationBasis:string;compensationAmount:number;location:string;workMode:string;probation:string;terms:string;signatoryName:string;signatoryDesignation:string;applicantAddress:string}})=>apiClient.post<Payload<ApplicationDetail>>(path(id)+'/offers/generate',input),
 releaseOffer:(id:string,offerId:string)=>apiClient.post<Payload<ApplicationDetail>>(path(id)+'/offers/'+encodeURIComponent(offerId)+'/release',{}),
 withdrawOffer:(id:string,offerId:string)=>apiClient.post<Payload<ApplicationDetail>>(path(id)+'/offers/'+encodeURIComponent(offerId)+'/withdraw',{}),
 downloadOffer:(id:string,offerId:string,signal?:AbortSignal)=>apiClient.getBlob(path(id)+'/offers/'+encodeURIComponent(offerId)+'/download',reads(signal)),

 recruitmentEvents:(id:string,page:number,signal?:AbortSignal)=>apiClient.get<ApplicationsPage<RecruitmentEvent>>(path(id)+'/recruitment-events?'+pageQuery(page),reads(signal)),
 interviewHistory:(id:string,page:number,signal?:AbortSignal)=>apiClient.get<ApplicationsPage<InterviewAppointment & {feedback?:string|null}>>(path(id)+'/interview-history?'+pageQuery(page),reads(signal)),
 scheduleInterview:(id:string,schedule:InterviewSchedule)=>apiClient.post<Payload<ApplicationDetail>>(path(id)+'/interviews',schedule),
 scheduleBulk:(jobId:string,items:{applicationId:string;schedule:InterviewSchedule}[])=>apiClient.post<Payload<InterviewAppointment[]>>(base+'/jobs/'+encodeURIComponent(jobId)+'/interviews/bulk',{items}),
 cancelInterview:(id:string,interviewId:string)=>apiClient.post<Payload<ApplicationDetail>>(path(id)+'/interviews/'+encodeURIComponent(interviewId)+'/cancel',{}),
 result:(id:string,interviewId:string,result:string,feedback:string)=>apiClient.post<Payload<ApplicationDetail>>(path(id)+'/interviews/'+encodeURIComponent(interviewId)+'/result',{result,feedback}),
 finalSelection:(id:string,outcome:'SELECTED'|'NOT_SELECTED')=>apiClient.post<Payload<ApplicationDetail>>(path(id)+'/final-selection',{outcome}),
 emailEvent:(id:string,eventId:string)=>apiClient.post<Payload<ApplicationDetail>>(path(id)+'/recruitment-events/'+encodeURIComponent(eventId)+'/email',{}),
  pipeline:(jobId:string,signal?:AbortSignal)=>apiClient.get<Payload<JobPipeline>>(base+'/jobs/'+encodeURIComponent(jobId)+'/pipeline',reads(signal)),
  savePipeline:(jobId:string,expectedVersion:number,rounds:{name:string}[])=>apiClient.put<Payload<JobPipeline>>(base+'/jobs/'+encodeURIComponent(jobId)+'/pipeline',{expectedVersion,rounds}),
  startPipeline:(id:string)=>apiClient.post<Payload<ApplicationDetail>>(path(id)+'/pipeline/start',{}),
  list: ({ status, stage, jobId, search, page }: ApplicationsFilter, signal?: AbortSignal) => {
    const params = pageQuery(page);
    if (status) params.set('status', status);
    if (stage) params.set('stage', stage);
    if (jobId) params.set('jobId', jobId);
    if (search?.trim()) params.set('search', search.trim());
    return apiClient.get<ApplicationsPage<ApplicationSummary>>(base + '?' + params, reads(signal));
  },
  get: (id: string, signal?: AbortSignal) => apiClient.get<Payload<ApplicationDetail>>(path(id), reads(signal)),
  updateStatus: (id: string, status: ApplicationStatus) =>
    apiClient.patch<Payload<ApplicationDetail>>(path(id) + '/status', { status }),
  addNote: (id: string, text: string) => apiClient.post<Payload<InternalNote>>(path(id) + '/notes', { text }),
  notes: (id: string, page: number, signal?: AbortSignal) =>
    apiClient.get<ApplicationsPage<InternalNote>>(path(id) + '/notes?' + pageQuery(page), reads(signal)),
  history: (id: string, page: number, signal?: AbortSignal) =>
    apiClient.get<ApplicationsPage<ReviewHistory>>(path(id) + '/history?' + pageQuery(page), reads(signal)),
  download: (id: string, documentId: string, signal?: AbortSignal) => apiClient.getBlob(
    path(id) + '/documents/' + encodeURIComponent(documentId) + '/download', reads(signal),
  ),
};
