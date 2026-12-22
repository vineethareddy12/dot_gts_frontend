'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  UserCheck, 
  Upload, 
  Camera, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight, 
  Building, 
  ShieldCheck,
  Heart,
  PhoneCall
} from 'lucide-react';
import Logo from '@/components/common/Logo';
import { Card, Button, Input, useToast } from '@/components/ui';

export default function EmployeeOnboardingPage() {
  const toast = useToast();

  const [departments, setDepartments] = useState<{ id: string; name: string }[]>([]);
  const [loadingDepts, setLoadingDepts] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    department: '',
    designation: '',
    employmentType: 'Full-Time',
    joiningDate: new Date().toISOString().split('T')[0],
    bloodGroup: 'O+',
    emergencyContact: '',
    location: 'Bengaluru Corporate Office',
    avatarUrl: '',
  });

  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  useEffect(() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
    fetch(`${apiUrl}/public/departments`)
      .then((res) => res.json())
      .then((json) => {
        if (json.success && Array.isArray(json.data)) {
          setDepartments(json.data);
          if (json.data.length > 0) {
            setFormData((prev) => ({ ...prev, department: json.data[0].name }));
          }
        }
      })
      .catch(() => {})
      .finally(() => setLoadingDepts(false));
  }, []);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('File too large', 'Please upload a photo under 5MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (evt) => {
      const base64 = evt.target?.result as string;
      setPhotoPreview(base64);
      setFormData((prev) => ({ ...prev, avatarUrl: base64 }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !formData.avatarUrl ||
      !formData.fullName.trim() ||
      !formData.email.trim() ||
      !formData.phone.trim() ||
      !formData.department ||
      !formData.designation.trim() ||
      !formData.joiningDate ||
      !formData.bloodGroup ||
      !formData.emergencyContact.trim()
    ) {
      toast.error('Missing details', 'Please complete all mandatory fields including your photograph.');
      return;
    }

    setSubmitting(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
      const res = await fetch(`${apiUrl}/onboarding/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Submission failed.');
      }

      setSubmitted(true);
      toast.success('Details Submitted', 'Your ID card request has been received.');
    } catch (err: any) {
      toast.error('Submission Error', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="max-w-xl w-full space-y-6 animate-fade-in">
        {/* Header Branding */}
        <div className="text-center space-y-2">
          <div className="inline-block bg-white p-3 rounded-2xl shadow-sm border border-brandBorder">
            <Logo asLink={false} size="md" />
          </div>
          <h1 className="text-2xl font-bold text-brandText-primary">
            Employee ID Card Registration
          </h1>
          <p className="text-xs text-brandText-secondary max-w-sm mx-auto">
            Submit your official employee details and photo to generate your official double-sided digital pass.
          </p>
        </div>

        {submitted ? (
          <Card padding="lg" className="text-center space-y-5 border-emerald-200 bg-white shadow-xl">
            <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-brandText-primary">
                Details Submitted Successfully!
              </h2>
              <p className="text-xs text-brandText-secondary max-w-md mx-auto leading-relaxed">
                Thank you, <strong>{formData.fullName}</strong>. Your profile has been sent to Human Resources. Once verified, your permanent Employee ID and double-sided digital card will be issued.
              </p>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-brandBorder text-left text-xs space-y-1.5">
              <p className="font-semibold text-brandText-primary">Submission Summary:</p>
              <p className="text-slate-500">• Official Email: {formData.email}</p>
              <p className="text-slate-500">• Department: {formData.department}</p>
              <p className="text-slate-500">• Role: {formData.designation}</p>
            </div>

            <div className="pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSubmitted(false);
                  setPhotoPreview(null);
                  setFormData((prev) => ({
                    ...prev,
                    fullName: '',
                    email: '',
                    phone: '',
                    avatarUrl: '',
                  }));
                }}
              >
                Submit Another Response
              </Button>
            </div>
          </Card>
        ) : (
          <Card padding="lg" className="shadow-xl bg-white border-brandBorder">
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Photo Upload Section */}
              <div className="text-center pb-4 border-b border-brandBorder">
                <label className="block text-xs font-bold text-brandText-primary mb-3">
                  Employee Pass Photograph *
                </label>
                <div className="relative inline-block">
                  <div className="w-24 h-24 rounded-2xl overflow-hidden border-2 border-dashed border-primary/40 bg-softblue-50/50 flex items-center justify-center mx-auto shadow-sm">
                    {photoPreview ? (
                      <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <Camera className="w-8 h-8 text-slate-400" />
                    )}
                  </div>
                  <input
                    type="file"
                    accept="image/png, image/jpeg, image/jpg"
                    id="photo-upload"
                    className="hidden"
                    onChange={handlePhotoUpload}
                  />
                  <label
                    htmlFor="photo-upload"
                    className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-softblue-100 text-primary hover:bg-softblue-200 text-xs font-semibold cursor-pointer transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{photoPreview ? 'Change Photo' : 'Upload Headshot'}</span>
                  </label>
                </div>
                <p className="text-[11px] text-slate-400 mt-2">
                  Square, forward-facing photo against a clean background (max 5MB)
                </p>
              </div>

              {/* Form Input Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Full Legal Name *"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  placeholder="e.g. Rahul Sharma"
                  required
                />

                <Input
                  label="Official Email Address *"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="name@gtsinfo.in"
                  required
                />

                <Input
                  label="Phone Number *"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  required
                />

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Department *
                  </label>
                  <select
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="w-full py-2.5 px-3.5 text-xs sm:text-sm rounded-xl border border-brandBorder bg-white focus:outline-none focus:border-primary"
                    required
                  >
                    {loadingDepts ? (
                      <option>Loading departments...</option>
                    ) : (
                      departments.map((d) => (
                        <option key={d.id} value={d.name}>{d.name}</option>
                      ))
                    )}
                  </select>
                </div>

                <Input
                  label="Job Title / Designation *"
                  value={formData.designation}
                  onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                  placeholder="e.g. Software Engineer"
                  required
                />

                <Input
                  label="Joining Date *"
                  type="date"
                  value={formData.joiningDate}
                  onChange={(e) => setFormData({ ...formData, joiningDate: e.target.value })}
                  required
                />

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Blood Group (Printed on back) *
                  </label>
                  <select
                    value={formData.bloodGroup}
                    onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                    className="w-full py-2.5 px-3.5 text-xs sm:text-sm rounded-xl border border-brandBorder bg-white focus:outline-none focus:border-primary"
                    required
                  >
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                  </select>
                </div>

                <Input
                  label="Emergency Contact Number *"
                  value={formData.emergencyContact}
                  onChange={(e) => setFormData({ ...formData, emergencyContact: e.target.value })}
                  placeholder="+91 98765 00000"
                  required
                />
              </div>

              <div className="pt-3">
                <Button
                  type="submit"
                  variant="primary"
                  fullWidth
                  size="lg"
                  loading={submitting}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  Submit Details for ID Card
                </Button>
              </div>

              <div className="text-center text-[11px] text-slate-400 flex items-center justify-center gap-1.5 pt-2">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Protected by GTS Technologies Data Privacy Policy</span>
              </div>
            </form>
          </Card>
        )}
      </div>
    </div>
  );
}
