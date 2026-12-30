import AdminJobsPage from '@/features/admin-portal/jobs/AdminJobsPage';
export const metadata = { title: 'Edit Job - GTS Admin', robots: {index:false,follow:false} };
export default async function Page({params,searchParams}:{params:Promise<{id:string}> ;searchParams:Promise<{returnStatus?:string;saved?:string}>}) {
 const {id}=await params;const query=await searchParams;
 return <AdminJobsPage key={'edit-'+id} view="edit" jobId={id} returnStatus={query.returnStatus} saved={query.saved}/>;
}
