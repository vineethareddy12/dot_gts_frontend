'use client';

import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, LockKeyhole, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { applicantAuth, applicantAuthError } from './applicantAuth.client';
import { validateNewApplicantPassword } from './applicantAuth.shared';

function PasswordField({ label, id, value, onChange, current=false, disabled }: {
  label:string; id:string; value:string; onChange:(value:string)=>void; current?:boolean; disabled:boolean;
}) {
  const [visible,setVisible]=useState(false);
  return <div>
    <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-slate-700">{label} <span className="text-red-700">*</span></label>
    <div className="relative">
      <input id={id} type={visible?'text':'password'} autoComplete={current?'current-password':'new-password'} required maxLength={72} disabled={disabled} value={value} onChange={e=>onChange(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-3 pr-11 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"/>
      <button type="button" aria-label={(visible?'Hide ':'Show ')+label.toLowerCase()} onClick={()=>setVisible(v=>!v)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-slate-500 hover:text-slate-900 focus-visible:outline focus-visible:outline-blue-700">{visible?<EyeOff size={16}/>:<Eye size={16}/>}</button>
    </div>
  </div>;
}

export default function ApplicantPasswordForm() {
  const [old,setOld]=useState('');
  const [next,setNext]=useState('');
  const [confirm,setConfirm]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if(busy)return;
    setError('');setNotice('');
    if(!old)return setError('Enter your current password.');
    const invalid=validateNewApplicantPassword(next);
    if(invalid)return setError(invalid);
    if(next===old)return setError('Choose a different new password.');
    if(next!==confirm)return setError('New passwords do not match.');
    setBusy(true);
    try {
      await applicantAuth.changePassword(old,next);
      setOld('');setNext('');setConfirm('');
      setNotice('Password changed successfully. Other sessions have been signed out.');
    } catch(e) {
      setError(applicantAuthError(e));
    } finally {setBusy(false);}
  }
  return <section id="account-security" className="min-w-0 scroll-mt-24 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
    <div className="mb-5 flex items-start gap-3"><span className="rounded-lg bg-blue-50 p-2.5 text-blue-800"><LockKeyhole size={22}/></span><div><h2 className="text-lg font-bold text-slate-900">Account Security</h2><p className="mt-1 text-xs leading-relaxed text-slate-600">Protect your applicant account.</p></div></div>
    <form onSubmit={submit} aria-busy={busy} noValidate className="space-y-4">
      <h3 className="text-sm font-semibold">Change Password</h3>
      {error&&<p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}{error.startsWith('Your session ended')&&<> <Link href="/login" className="font-semibold underline">Sign in</Link></>}</p>}
      {notice&&<p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</p>}
      <PasswordField label="Current Password" id="applicant-current-password" value={old} onChange={setOld} current disabled={busy}/>
      <PasswordField label="New Password" id="applicant-new-password" value={next} onChange={setNext} disabled={busy}/>
      <p className="text-xs text-slate-500">Use at least 8 characters. Choose a password you don't use elsewhere.</p>
      <PasswordField label="Confirm New Password" id="applicant-confirm-new-password" value={confirm} onChange={setConfirm} disabled={busy}/>
      <button type="submit" disabled={busy} className="w-full rounded-lg bg-[#174c82] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#103d6b] disabled:opacity-50">{busy?'Changing password…':'Change Password'}</button>
      <p className="flex items-start gap-2 text-xs leading-relaxed text-slate-600"><ShieldCheck size={16} className="shrink-0 text-blue-800"/>You stay signed in on this device. Other sessions and outstanding reset links are invalidated.</p>
      <Link href="/forgot-password" className="inline-block text-sm font-semibold text-[#174c82] hover:underline">Forgot current password?</Link>
    </form>
  </section>;
}
