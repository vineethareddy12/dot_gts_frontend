import { isApplicantAccount } from './applicantAuth.shared';

function message(action: string, status: number) {
  if (status === 429) return 'Too many attempts. Wait a moment and try again.';
  if (action === 'register' && status === 409) return 'This email is already registered. Sign in or reset your password.';
  if (action === 'login' && (status === 401 || status === 403)) return 'Email or password is incorrect.';
  if (action === 'reset-password' && [400, 401, 404, 410, 422].includes(status)) {
    return 'This reset link is invalid, expired, or already used. Request a new link.';
  }
  if (status === 400 || status === 422) return 'Check the information you entered and try again.';
  return 'The applicant service is unavailable right now. Please try again.';
}

async function post(action: string, body: Record<string, string>) {
  let response: Response;
  try {
    response = await fetch('/api/v1/applicant/auth/' + action, {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('Unable to connect. Check your internet connection and try again.');
  }
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    if (action === 'change-password') {
      if (result?.code === 'INCORRECT_CURRENT_PASSWORD') throw new Error('Current password is incorrect.');
      if (result?.code === 'PASSWORD_REUSED') throw new Error('Choose a different new password.');
      if (response.status === 401) throw new Error('Your session ended. Sign in to continue.');
    }
    throw new Error(message(action, response.status));
  }
  if (!result?.success) throw new Error(message(action, 503));
  return result;
}

export const applicantAuth = {
  async register(fullName: string, email: string, password: string, phone: string) {
    const result = await post('register', { fullName: fullName.trim(), email: email.trim(), password, phone: phone.trim() });
    if (!isApplicantAccount(result.data)) throw new Error(message('register', 503));
    return result.data;
  },
  async login(email: string, password: string) {
    const result = await post('login', { email: email.trim(), password });
    if (!isApplicantAccount(result.data)) throw new Error(message('login', 503));
    return result.data;
  },
  async changePassword(currentPassword: string, newPassword: string) { await post('change-password', { currentPassword, newPassword }); },
  async logout() { await post('logout', {}); },
  async forgotPassword(email: string) { await post('forgot-password', { email: email.trim() }); },
  async resetPassword(token: string, password: string) { await post('reset-password', { token, password }); },
};

export const applicantAuthError = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong. Please try again.';
