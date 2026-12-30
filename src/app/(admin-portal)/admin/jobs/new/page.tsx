import AdminJobsPage from '@/features/admin-portal/jobs/AdminJobsPage';
export const metadata = { title: 'Create Job - GTS Admin', robots: {index:false,follow:false} };
export default async function Page({searchParams}:{searchParams:Promise<{returnStatus?:string}>}) {
 const query=await searchParams;
 return <AdminJobsPage key="new" view="new" returnStatus={query.returnStatus}/>;
}
