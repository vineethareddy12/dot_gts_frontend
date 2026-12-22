export interface ApplicantAccount {
  id: string;
  fullName: string;
  email: string;
}

export function isApplicantAccount(value: unknown): value is ApplicantAccount {
  if (typeof value !== 'object' || value === null) return false;
  const data = value as Record<string, unknown>;
  return typeof data.id === 'string' && typeof data.fullName === 'string' && typeof data.email === 'string';
}

export const isApplicantEmail = (value: string) =>
  value.trim().length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

export function validateNewApplicantPassword(value: string) {
  if (value.length < 8) return 'Enter at least 8 characters.';
  if (new TextEncoder().encode(value).length > 72) return 'This password is too long. Try a shorter password.';
  return '';
}
