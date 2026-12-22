'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle, Upload, Camera } from 'lucide-react';
import { PageHeader, Card, Button, Input, useToast } from '@/components/ui';
import { adminEmployeeService, Department } from './services/employee.service';

export default function AddEmployeePage() {
  const router = useRouter();
  const toast = useToast();

  const [departments, setDepartments] = useState<Department[]>([]);
  const [loadingDepts, setLoadingDepts] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    department: '',
    designation: '',
    employmentType: 'Full-Time' as 'Full-Time' | 'Part-Time' | 'Contract' | 'Intern',
    joiningDate: new Date().toISOString().split('T')[0],
    bloodGroup: 'O+',
    emergencyContact: '',
    location: 'Bengaluru Corporate Office',
    avatarUrl: '',
  });

  useEffect(() => {
    adminEmployeeService.getDepartments().then((d) => {
      setDepartments(d);
      if (d.length > 0) {
        setFormData((prev) => ({ ...prev, department: d[0].name }));
      }
      setLoadingDepts(false);
    });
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
      toast.error('Validation Error', 'Please complete all mandatory fields including the employee photograph.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await adminEmployeeService.createEmployee(formData);
      toast.success('Employee Onboarded', `Created employee ${created.fullName} (${created.employeeCode || 'PENDING'})`);
      router.push('/admin/employees');
    } catch (err: any) {
      toast.error('Registration Failed', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl mx-auto">
      <PageHeader
        title="Onboard New Employee"
        subtitle="Register a new employee into the workforce directory."
        breadcrumbs={[
          { label: 'Admin' },
          { label: 'Employees', href: '/admin/employees' },
          { label: 'Add Employee' },
        ]}
        actions={
          <Link href="/admin/employees">
            <Button size="sm" variant="outline" leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}>
              Back to Directory
            </Button>
          </Link>
        }
      />

      <Card padding="lg">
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
                id="admin-photo-upload"
                className="hidden"
                onChange={handlePhotoUpload}
              />
              <label
                htmlFor="admin-photo-upload"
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

          <div className="pt-4 border-t border-brandBorder flex items-center justify-end gap-3">
            <Link href="/admin/employees">
              <Button type="button" variant="outline" size="sm">
                Cancel
              </Button>
            </Link>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={submitting}
              leftIcon={<CheckCircle className="w-4 h-4" />}
            >
              Complete Onboarding
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
