// =====================================================================
// Employee Management – Domain Service Layer (Phase 03)
// =====================================================================

import type { PageMeta } from '../../components/AdminPager';
import { apiClient } from '@/services/api/apiClient';

export interface Employee {
  id: string;
  employeeCode: string | null;
  fullName: string;
  email: string;
  phone?: string;
  department: string;
  designation: string;
  employmentType: 'Full-Time' | 'Part-Time' | 'Contract' | 'Intern';
  joiningDate: string;
  location: string;
  reportingManager?: string;
  bloodGroup?: string;
  emergencyContact?: string;
  avatarUrl?: string;
  status: 'ACTIVE' | 'PENDING' | 'SUSPENDED' | 'EXITED' | 'REJECTED';
  idCardStatus: 'GENERATED' | 'NOT_GENERATED' | 'SUPERSEDED' | 'REVOKED';
  emailStatus: 'SENT' | 'QUEUED' | 'FAILED' | 'NOT_SENT';
  verificationToken?: string;
  createdAt: string;
}

export interface EmployeeListResponse {
  employees: Employee[];
  pagination: PageMeta;
}

export interface CreateEmployeeInput {
  fullName: string;
  email: string;
  phone?: string;
  department: string;
  designation: string;
  employmentType: 'Full-Time' | 'Part-Time' | 'Contract' | 'Intern';
  joiningDate: string;
  location: string;
  reportingManager?: string;
  bloodGroup?: string;
  emergencyContact?: string;
  avatarUrl?: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  description: string;
}

export interface IdCardGenerationResult {
  cardId: string;
  employeeId: string;
  employeeCode: string;
  verificationToken: string;
  verificationUrl: string;
  status: string;
}

class AdminEmployeeService {
  async getEmployees(params: {
    search?: string;
    department?: string;
    status?: string;
    idCardStatus?: string;
    page?: number;
    pageSize?: number;
  }): Promise<EmployeeListResponse> {
    const q = new URLSearchParams();
    if (params.search) q.append('search', params.search);
    if (params.department && params.department !== 'ALL') q.append('department', params.department);
    if (params.status && params.status !== 'ALL') q.append('status', params.status);
    if (params.idCardStatus && params.idCardStatus !== 'ALL') q.append('idCardStatus', params.idCardStatus);
    if (params.page) q.append('page', String(params.page));
    q.append('pageSize', String(params.pageSize ?? 10));

    const res = await apiClient.get<{ success: boolean; data: EmployeeListResponse }>(
      `/admin/employees?${q.toString()}`
    );
    return res.data;
  }

  async getDepartments(page = 1): Promise<{ data: Department[]; pagination: PageMeta }> {
    const query = new URLSearchParams({ page: String(page), pageSize: '10' });
    return apiClient.get<{ success: boolean; data: Department[]; pagination: PageMeta }>(
      '/admin/employees/departments?' + query.toString(), { cache: 'no-store' }
    );
  }

  async getEmployeeById(id: string): Promise<Employee> {
    const res = await apiClient.get<{ success: boolean; data: Employee }>(`/admin/employees/${id}`);
    return res.data;
  }

  async createEmployee(input: CreateEmployeeInput): Promise<Employee> {
    const res = await apiClient.post<{ success: boolean; data: Employee }>(
      '/admin/employees',
      input
    );
    return res.data;
  }

  async updateEmployee(id: string, updates: Partial<CreateEmployeeInput>): Promise<Employee> {
    const res = await apiClient.put<{ success: boolean; data: Employee }>(
      `/admin/employees/${id}`,
      updates
    );
    return res.data;
  }

  async approveEmployee(id: string, customCode?: string): Promise<Employee> {
    const res = await apiClient.post<{ success: boolean; data: Employee }>(
      `/admin/employees/${id}/approve`,
      { customCode }
    );
    return res.data;
  }

  async rejectEmployee(id: string, reason?: string): Promise<Employee> {
    const res = await apiClient.post<{ success: boolean; data: Employee }>(
      `/admin/employees/${id}/reject`,
      { reason }
    );
    return res.data;
  }

  async deleteEmployee(id: string): Promise<void> {
    await apiClient.delete<{ success: boolean; message: string }>(
      `/admin/employees/${id}`
    );
  }

  async assignOrUpdateCode(
    id: string, 
    options: { customCode?: string; autoGenerate?: boolean }
  ): Promise<Employee> {
    const res = await apiClient.post<{ success: boolean; data: Employee }>(
      `/admin/employees/${id}/assign-code`,
      options
    );
    return res.data;
  }

  async resequenceCodes(year?: number): Promise<{ updatedCount: number; message: string }> {
    const res = await apiClient.post<{ success: boolean; data: { updatedCount: number; message: string } }>(
      '/admin/employees/resequence',
      { year }
    );
    return res.data;
  }

  async generateIdCard(id: string): Promise<IdCardGenerationResult> {
    const res = await apiClient.post<{ success: boolean; data: IdCardGenerationResult }>(
      `/admin/employees/${id}/generate-card`,
      {}
    );
    return res.data;
  }

  async sendCardEmail(id: string): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.post<{ success: boolean; message: string }>(
      `/admin/employees/${id}/send-email`,
      {}
    );
    return res;
  }
}

export const adminEmployeeService = new AdminEmployeeService();
