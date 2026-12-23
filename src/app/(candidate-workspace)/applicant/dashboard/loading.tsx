export default function ApplicantDashboardLoading() {
  return (
    <section role="status" aria-live="polite" className="mx-auto mt-8 flex max-w-lg flex-col items-center rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
      <span aria-hidden="true" className="mb-4 h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-slate-800 motion-reduce:animate-none"/>
      <h1 className="text-lg font-semibold text-slate-900">Opening your applicant workspace</h1>
      <p className="mt-2 text-sm text-slate-600">If the service has been idle, connecting may take a little longer.</p>
    </section>
  );
}
