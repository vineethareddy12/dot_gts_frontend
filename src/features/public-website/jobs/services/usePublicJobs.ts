'use client';

import { useEffect, useState } from 'react';
import { listPublicJobs, type PublicJob } from './publicJobs.service';

export function usePublicJobs(featured = false) {
  const [jobs, setJobs] = useState<PublicJob[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    setStatus('loading');
    listPublicJobs({ featured }).then(
      (data) => { if (current) { setJobs(data); setStatus('ready'); } },
      () => { if (current) { setJobs([]); setStatus('error'); } },
    );
    return () => { current = false; };
  }, [attempt, featured]);
  return { jobs, status, retry: () => setAttempt((n) => n + 1) };
}
