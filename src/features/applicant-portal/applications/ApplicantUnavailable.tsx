'use client';

import { RefreshCw } from 'lucide-react';

export default function ApplicantUnavailable() {
  return (
    <section role="alert" className="mx-auto mt-8 max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
      <RefreshCw aria-hidden="true" className="mx-auto mb-4 h-8 w-8 text-slate-500"/>
      <h1 className="text-xl font-semibold text-slate-900">Your workspace is temporarily unavailable</h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">The service may still be starting. Try again to reconnect to your existing session.</p>
      <button type="button" onClick={() => window.location.reload()} className="mt-6 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
        <RefreshCw aria-hidden="true" className="h-4 w-4"/> Try again
      </button>
    </section>
  );
}
