'use client';

import { useState } from 'react';
import { applicantAuth, applicantAuthError } from './applicantAuth.client';

export default function ApplicantLogoutButton() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function logout() {
    if (isSubmitting) return;
    setError('');
    setIsSubmitting(true);
    try {
      await applicantAuth.logout();
      window.location.replace('/login');
    } catch (error) {
      setError(applicantAuthError(error));
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={logout}
        disabled={isSubmitting}
        className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
      >
        {isSubmitting ? 'Signing out…' : 'Sign out'}
      </button>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
