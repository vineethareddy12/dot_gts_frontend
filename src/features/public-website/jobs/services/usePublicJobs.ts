'use client';
import {useLiveRefresh} from '@/lib/liveData';

import { useEffect, useState } from 'react';
import {
  getPublicJobFacets, listPublicJobs, publicJobsQuery,
  type PublicJobFacets, type PublicJobListOptions, type PublicJobPage,
} from './publicJobs.service';

export function usePublicJobs(options: PublicJobListOptions = {}) {
  const query = publicJobsQuery(options);
  const [attempt, setAttempt] = useState(0);
  const key = `${attempt}:${query}`;
  const [state, setState] = useState<{ key: string; result: PublicJobPage | null }>();

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      listPublicJobs(query, controller.signal).then(
        (result) => { if (!controller.signal.aborted) setState({ key, result }); },
        () => { if (!controller.signal.aborted) setState({ key, result: null }); },
      );
    }, 180);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [key, query]);

  const current = state?.key === key ? state : undefined;
  const status = !current ? 'loading' : current.result ? 'ready' : 'error';
  useLiveRefresh(async signal=>{const result=await listPublicJobs(query,signal);if(!signal.aborted)setState({key,result});},{enabled:!!current,key});
  return {
    jobs: current?.result?.jobs ?? [],
    pagination: current?.result?.pagination,
    status,
    retry: () => setAttempt((n) => n + 1),
  } as const;
}

export function usePublicJobFacets() {
  const [facets, setFacets] = useState<PublicJobFacets>();
  useEffect(() => {
    const controller = new AbortController();
    // These are suggestions; exact filtering still works if the options request fails.
    getPublicJobFacets(controller.signal).then(
      (data) => { if (!controller.signal.aborted) setFacets(data); },
      () => {},
    );
    return () => controller.abort();
  }, []);
  useLiveRefresh(async signal=>{const result=await getPublicJobFacets(signal);if(!signal.aborted)setFacets(result);},{intervalMs:30000});
  return facets;
}
