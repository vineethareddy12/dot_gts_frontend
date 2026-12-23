'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { applicantAuthLink } from '../applications/apply-path';
import { 
  Eye, 
  EyeOff, 
  UserPlus, 
  Lock, 
  Mail, 
  User,
  Phone,
  CheckCircle2, 
} from 'lucide-react';
import Logo from '../../../components/common/Logo';
import { applicantAuth, applicantAuthError } from './applicantAuth.client';
import { isApplicantEmail, isApplicantPhone, validateNewApplicantPassword } from './applicantAuth.shared';

export default function RegisterPage({ nextPath }: { nextPath?: string }) {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    agreeTerms: false
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const validate = () => {
    const errs: Record<string, string> = {};
    const name = formData.fullName.trim();
    if (name.length < 2 || name.length > 100) errs.fullName = 'Enter a name between 2 and 100 characters.';
    if (!formData.email.trim()) {
      errs.email = 'Email Address is required.';
    } else if (!isApplicantEmail(formData.email)) {
      errs.email = 'Please provide a valid email format.';
    }
    if (!isApplicantPhone(formData.phone)) errs.phone = 'Enter a valid phone number with 7 to 15 digits, including country code if needed.';
    const passwordError = validateNewApplicantPassword(formData.password);
    if (passwordError) errs.password = passwordError;
    if (formData.password !== formData.confirmPassword) {
      errs.confirmPassword = 'Passwords do not match.';
    }
    if (!formData.agreeTerms) {
      errs.agreeTerms = 'Please acknowledge how your account details will be used.';
    }
    return errs;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setSubmitError('');
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      await applicantAuth.register(formData.fullName, formData.email, formData.password, formData.phone);
      setFormData((data) => ({ ...data, password: '', confirmPassword: '' }));
      setIsSuccess(true);
    } catch (error) {
      setSubmitError(applicantAuthError(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-navy-950 flex items-center justify-center py-28 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background ambient lighting */}
      <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-primary/20 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-0 left-10 w-[400px] h-[400px] bg-cyan-accent/15 rounded-full blur-[120px] pointer-events-none" />
      
      {/* Technical grid */}
      <div 
        className="absolute inset-0 opacity-[0.04] pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, #FFFFFF 1px, transparent 0)`,
          backgroundSize: '36px 36px'
        }}
      />

      <div className="max-w-xl w-full relative z-10 animate-fade-in">
        
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-block bg-white px-4 py-2 rounded-2xl shadow-subtle mb-4">
            <Logo asLink={true} size="md" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            Create Candidate Account
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            Create a secure account for the GTSInfo applicant portal.
          </p>
        </div>

        {/* Clean Form Surface with subtle glassmorphic elements */}
        <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-2xl border border-white/20">
          
          {isSuccess ? (
            <div className="text-center py-8 space-y-4 animate-fade-in">
              <CheckCircle2 className="w-14 h-14 text-emerald-500 mx-auto" />
              <h2 className="text-xl font-bold text-brandText-primary">Account created</h2>
              <p className="text-xs text-brandText-secondary leading-relaxed max-w-sm mx-auto">
                Your applicant account is ready. Sign in with the email and password you just entered.
              </p>
              <div className="pt-4">
                <Link
                  href={applicantAuthLink("/login", nextPath)}
                  className="inline-flex items-center justify-center px-6 py-2.5 rounded-xl bg-primary text-white text-xs font-bold uppercase tracking-wider"
                >
                  Proceed to Sign In
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} aria-busy={isSubmitting} noValidate className="space-y-4">
              {submitError && <p role="alert" className="rounded-xl bg-red-50 p-3 text-xs text-red-700">{submitError}</p>}
              
              {/* Full Name */}
              <div>
                <label htmlFor="applicant-full-name" className="block text-xs font-bold uppercase tracking-wider text-brandText-secondary mb-1">
                  Full Name *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    id="applicant-full-name"
                    type="text"
                    autoComplete="name"
                    maxLength={100}
                    required
                    aria-invalid={Boolean(errors.fullName)}
                    aria-describedby={errors.fullName ? "applicant-full-name-error" : undefined}
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    placeholder="Enter your full name"
                    className={`w-full pl-11 pr-4 py-2.5 bg-softblue-50/70 border rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary focus:bg-white transition-all text-brandText-primary ${
                      errors.fullName ? 'border-red-400' : 'border-brandBorder'
                    }`}
                  />
                </div>
                {errors.fullName && <p id="applicant-full-name-error" className="text-[11px] text-red-600 mt-1">{errors.fullName}</p>}
              </div>

              {/* Email Address */}
              <div>
                <label htmlFor="applicant-register-email" className="block text-xs font-bold uppercase tracking-wider text-brandText-secondary mb-1">
                  Email Address *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    id="applicant-register-email"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    maxLength={254}
                    required
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? "applicant-register-email-error" : undefined}
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="name@example.com"
                    className={`w-full pl-11 pr-4 py-2.5 bg-softblue-50/70 border rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary focus:bg-white transition-all text-brandText-primary ${
                      errors.email ? 'border-red-400' : 'border-brandBorder'
                    }`}
                  />
                </div>
                {errors.email && <p id="applicant-register-email-error" className="text-[11px] text-red-600 mt-1">{errors.email}</p>}
              </div>

              {/* Phone Number */}
              <div>
                <label htmlFor="applicant-register-phone" className="block text-xs font-bold uppercase tracking-wider text-brandText-secondary mb-1">Phone Number *</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input id="applicant-register-phone" type="tel" autoComplete="tel" inputMode="tel" maxLength={24} required
                    aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? "applicant-register-phone-error" : undefined}
                    value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="e.g. +91 98765 43210"
                    className={`w-full pl-11 pr-4 py-2.5 bg-softblue-50/70 border rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary focus:bg-white transition-all text-brandText-primary ${errors.phone ? 'border-red-400' : 'border-brandBorder'}`}
                  />
                </div>
                {errors.phone && <p id="applicant-register-phone-error" className="text-[11px] text-red-600 mt-1">{errors.phone}</p>}
              </div>

              {/* Password */}
              <div>
                <label htmlFor="applicant-register-password" className="block text-xs font-bold uppercase tracking-wider text-brandText-secondary mb-1">
                  Password (min 8 characters) *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    id="applicant-register-password"
                    autoComplete="new-password"
                    required
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={errors.password ? "applicant-register-password-error" : undefined}
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="••••••••"
                    className={`w-full pl-11 pr-11 py-2.5 bg-softblue-50/70 border rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary focus:bg-white transition-all text-brandText-primary ${
                      errors.password ? 'border-red-400' : 'border-brandBorder'
                    }`}
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword(!showPassword)}
                    className="p-1.5 text-slate-400 hover:text-brandText-primary absolute right-3 top-1/2 -translate-y-1/2"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && <p id="applicant-register-password-error" className="text-[11px] text-red-600 mt-1">{errors.password}</p>}
              </div>

              {/* Confirm Password */}
              <div>
                <label htmlFor="applicant-register-confirm" className="block text-xs font-bold uppercase tracking-wider text-brandText-secondary mb-1">
                  Confirm Password *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    id="applicant-register-confirm"
                    autoComplete="new-password"
                    required
                    aria-invalid={Boolean(errors.confirmPassword)}
                    aria-describedby={errors.confirmPassword ? "applicant-register-confirm-error" : undefined}
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                    placeholder="••••••••"
                    className={`w-full pl-11 pr-11 py-2.5 bg-softblue-50/70 border rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary focus:bg-white transition-all text-brandText-primary ${
                      errors.confirmPassword ? 'border-red-400' : 'border-brandBorder'
                    }`}
                  />
                  <button
                    type="button"
                    aria-label={showConfirmPassword ? "Hide password confirmation" : "Show password confirmation"}
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="p-1.5 text-slate-400 hover:text-brandText-primary absolute right-3 top-1/2 -translate-y-1/2"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.confirmPassword && <p id="applicant-register-confirm-error" className="text-[11px] text-red-600 mt-1">{errors.confirmPassword}</p>}
              </div>

              {/* Agree Terms Checkbox */}
              <div className="pt-2">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.agreeTerms}
                    required
                    aria-invalid={Boolean(errors.agreeTerms)}
                    aria-describedby={errors.agreeTerms ? "applicant-register-ack-error" : undefined}
                    onChange={(e) => setFormData({ ...formData, agreeTerms: e.target.checked })}
                    className="mt-0.5 rounded border-brandBorder text-primary focus:ring-primary"
                  />
                  <span className="text-[11px] text-brandText-secondary leading-normal">
                    I understand that my name, email and phone number will be used to create and manage my applicant account.
                  </span>
                </label>
                {errors.agreeTerms && <p id="applicant-register-ack-error" className="text-[11px] text-red-600 mt-1">{errors.agreeTerms}</p>}
              </div>

              {/* Submit CTA */}
              <div className="pt-3">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold uppercase tracking-wider shadow-sm transition-all flex items-center justify-center gap-2"
                >
                  {isSubmitting ? <span>Creating account…</span> : <span>Create Candidate Account</span>}
                </button>
              </div>

            </form>
          )}

          {/* Navigation to Login */}
          <div className="mt-6 pt-6 border-t border-brandBorder text-center">
            <p className="text-xs text-brandText-secondary">
              Already registered?{' '}
              <Link href={applicantAuthLink("/login", nextPath)} className="font-bold text-primary hover:text-electric transition-colors">
                Sign in to your account
              </Link>
            </p>
          </div>

        </div>

      </div>

    </div>
  );
}
