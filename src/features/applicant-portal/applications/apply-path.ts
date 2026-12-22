export const APPLICANT_HOME = '/applicant/dashboard';
export const APPLICANT_JOBS = APPLICANT_HOME + '/jobs';
export const isApplySlug = (value: string) =>
  value.length <= 120 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);

export function applyPath(slug: string) {
  return isApplySlug(slug) ? APPLICANT_JOBS + '/' + slug : '/jobs';
}

export function applicantReturnPath(value: unknown) {
  if (typeof value !== 'string' || !value.startsWith(APPLICANT_JOBS + '/')) return undefined;
  const slug = value.slice(APPLICANT_JOBS.length + 1);
  return isApplySlug(slug) ? applyPath(slug) : undefined;
}

export function applicantAuthLink(path: '/login' | '/register', next?: string) {
  const safe = applicantReturnPath(next);
  return safe ? path + '?next=' + encodeURIComponent(safe) : path;
}
