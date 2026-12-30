/**
 * Contact Service — Direct Background Email Dispatch (Option 1)
 * 
 * Sends contact enquiries directly over HTTPS in the background
 * to the configured recipient email address without opening any local email client.
 * In Phase 2, this function can easily be pointed to an internal Node.js backend.
 */

import { ContactFormData } from '@/types';

export const CONTACT_RECIPIENT_EMAIL: string =
  (typeof process !== 'undefined' &&
    (process.env?.NEXT_CONTACT_RECIPIENT_EMAIL || process.env?.NEXT_PUBLIC_CONTACT_RECIPIENT_EMAIL)) ||
  'hr@gtsinfo.in';

export interface ContactValidationErrors {
  name?: string;
  email?: string;
  phone?: string;
  subject?: string;
  message?: string;
  form?: string;
}

/**
 * Validates contact form data
 */
export function validateContactForm(data: ContactFormData): ContactValidationErrors {
  const errors: ContactValidationErrors = {};

  if (!data.name || !data.name.trim()) {
    errors.name = 'Full Name is required.';
  }

  if (!data.email || !data.email.trim()) {
    errors.email = 'Email Address is required.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
    errors.email = 'Please provide a valid email address.';
  }

  if (!data.subject || !data.subject.trim()) {
    errors.subject = 'Enquiry Subject is required.';
  }

  if (!data.message || !data.message.trim()) {
    errors.message = 'Message content is required.';
  } else if (data.message.trim().length < 10) {
    errors.message = 'Message must be at least 10 characters long.';
  }

  if (data.phone && data.phone.trim() && !/^[+0-9\s\-()]{7,20}$/.test(data.phone.trim())) {
    errors.phone = 'Please provide a valid phone number or leave blank.';
  }

  return errors;
}

/**
 * Sends enquiry directly to recipient email in the background via direct HTTP API
 */
export async function submitContactEnquiry(data: ContactFormData,requestId:string,website:string=""): Promise<{success:boolean;reference:string}> {
  const api=(process.env.NEXT_PUBLIC_API_URL||'/api/v1').replace(/\/+$/,'');
  const response=await fetch(api+'/public/contact',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({...data,phone:data.phone??'',requestId,website})});
  const result=await response.json().catch(()=>null);
  if(!response.ok||result?.success!==true||typeof result.reference!=='string')throw new Error(result?.message||'Could not save enquiry.');
  return result;
}
