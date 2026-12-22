import { Badge } from '@/components/ui';
import { statusLabels, type ApplicationStatus } from './adminApplications.service';

export function formatApplicationDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata',
  }).format(date) + ' IST';
}

export function ApplicationBadge({ status }: { status: ApplicationStatus }) {
  const variant = { SUBMITTED: 'info', UNDER_REVIEW: 'warning', SHORTLISTED: 'success', REJECTED: 'danger' } as const;
  return <Badge variant={variant[status]} dot>{statusLabels[status]}</Badge>;
}
