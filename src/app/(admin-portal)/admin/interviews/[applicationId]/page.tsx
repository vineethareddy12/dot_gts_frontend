import {InterviewDeskDetail} from '@/features/admin-portal/interviews/InterviewDesk';
export const metadata={title:'Manage Interview - GTS Admin',robots:{index:false,follow:false}};
export default async function Page({params}:{params:Promise<{applicationId:string}>}){const {applicationId}=await params;return <InterviewDeskDetail key={applicationId} applicationId={applicationId}/>}
