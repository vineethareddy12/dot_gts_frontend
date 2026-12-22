import { cache } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import JobDetailsPage from '@/features/public-website/jobs/JobDetailsPage';
import { getPublicJob } from '@/features/public-website/jobs/services/publicJobs.service';
import { constructMetadata } from '@/lib/seo';

const loadJob = cache(async (id: string) => {
  try { return { job: await getPublicJob(id) }; }
  catch { return { unavailable: true as const }; }
});
type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const result = await loadJob(id);
  if (!result.job) {
    return constructMetadata({
      title: result.unavailable ? 'Career opening temporarily unavailable' : 'Job Opening Not Found',
      description: 'Browse available roles on GTSInfo Careers.',
      path: `/jobs/${encodeURIComponent(id)}`,
      noIndex: true,
    });
  }
  return constructMetadata({
    title: `${result.job.title} | GTSInfo Careers`,
    description: result.job.summary,
    path: `/jobs/${encodeURIComponent(result.job.id)}`,
  });
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  const result = await loadJob(id);
  if (result.unavailable) {
    return <main className="mx-auto max-w-xl px-6 py-36">
      <h1 role="alert" className="text-xl font-bold">Job details are temporarily unavailable.</h1>
      <a href={`/jobs/${encodeURIComponent(id)}`} className="underline">Try again</a>
      <Link href="/jobs" className="ml-4 underline">Back to vacancies</Link>
    </main>;
  }
  if (!result.job) notFound();
  return <JobDetailsPage job={result.job} />;
}
