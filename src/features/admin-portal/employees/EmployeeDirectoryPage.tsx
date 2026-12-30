'use client';
import {useLiveRefresh} from '@/lib/liveData';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import {
  Users,
  UserPlus,
  Search,
  Filter,
  CreditCard,
  CheckCircle,
  MoreVertical,
  RefreshCw,
  Eye,
  Edit,
  Edit3,
  ExternalLink,
  Mail,
  Send,
  X,
  Trash2,
  UserX,
  UserCheck,
  ListOrdered,
  AlertTriangle,
  Sparkles,
  KeyRound
} from 'lucide-react';
import { PageHeader, Card, Badge, Button, Input, Modal, useToast } from '@/components/ui';
import { DepartmentSelect } from './components/DepartmentSelect';
import { AdminPager, emptyPage } from '../components/AdminPager';
import { adminEmployeeService, Employee } from './services/employee.service';
import { IdCardModal } from './components/IdCardModal';

export default function EmployeeDirectoryPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [refreshError, setRefreshError] = useState(false);
  const requestGeneration = useRef(0);
  
  // Filters
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(emptyPage);
  const [revision, setRevision] = useState(0);

  const [actionLoading, setActionLoading] = useState<Record<string, 'generate' | 'mail'>>({});

  // ID Management Modal (Auto-generate vs Manual)
  const [idModalTarget, setIdModalTarget] = useState<Employee | null>(null);
  const [idMode, setIdMode] = useState<'auto' | 'manual'>('auto');
  const [manualCode, setManualCode] = useState('');
  const [isSavingId, setIsSavingId] = useState(false);

  // Delete Confirmation Modal
  const [deleteTarget, setDeleteTarget] = useState<Employee | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Reject Application Modal
  const [rejectTarget, setRejectTarget] = useState<Employee | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [isRejecting, setIsRejecting] = useState(false);

  // Resequence / Arrange IDs Modal
  const [resequenceOpen, setResequenceOpen] = useState(false);
  const [isResequencing, setIsResequencing] = useState(false);

  // ── NEW: ID Card Preview Modal ──
  const [cardPreviewTarget, setCardPreviewTarget] = useState<Employee | null>(null);

  const toast = useToast();

  const loadData = useCallback(() => {
    requestGeneration.current++;
    setRevision((value) => value + 1);
  }, []);
  const syncRow = (employee: Employee) => {
    loadData();
    setEmployees((rows) => rows.map((row) => row.id === employee.id ? { ...row, ...employee } : row));
  };
  const finishRowAction = (id: string) => setActionLoading((current) => {
    const next = { ...current };
    delete next[id];
    return next;
  });

  useEffect(() => {
    let active = true;
    const requestId = ++requestGeneration.current;
    setLoading(true);
    setRefreshError(false);
    const timer = window.setTimeout(async () => {
      try {
        const result = await adminEmployeeService.getEmployees({
          search, department: selectedDept, status: selectedStatus, page, pageSize: 10,
        });
        if (!active || requestId !== requestGeneration.current) return;
        const lastPage = Math.max(1, result.pagination.totalPages);
        if (page > lastPage) {
          setPage(lastPage);
          return;
        }
        setEmployees(result.employees);
        setPagination(result.pagination);
        setLoaded(true);
        setLoading(false);
      } catch (error) {
        if (!active || requestId !== requestGeneration.current) return;
        setRefreshError(true);
        setLoading(false);
        toast.error('Failed to load employees', error instanceof Error ? error.message : 'Please try again.');
      }
    }, 200);
    return () => { active = false; window.clearTimeout(timer); };
  }, [search, selectedDept, selectedStatus, page, revision]);

  useLiveRefresh(async signal=>{const r=await adminEmployeeService.getEmployees({search,department:selectedDept,status:selectedStatus,page,pageSize:10});if(signal.aborted)return;if(page>Math.max(1,r.pagination.totalPages)){setPage(Math.max(1,r.pagination.totalPages));return;}setEmployees(r.employees);setPagination(r.pagination);setLoaded(true);setRefreshError(false);},{enabled:!loading&&!idModalTarget&&!deleteTarget&&!rejectTarget&&!resequenceOpen&&!cardPreviewTarget&&!Object.keys(actionLoading).length,key:JSON.stringify([search,selectedDept,selectedStatus,page,revision])});
  // Open ID Modal for Approval or Code Edit
  const handleOpenIdModal = (emp: Employee) => {
    setIdModalTarget(emp);
    setIdMode('auto');
    setManualCode(emp.employeeCode || '');
  };

  // Submit ID Modal (Approve or Update Code)
  const handleSaveIdCode = async () => {
    if (!idModalTarget) return;
    setIsSavingId(true);
    try {
      if (idModalTarget.status === 'PENDING' || idModalTarget.status === 'REJECTED') {
        const updated = await adminEmployeeService.approveEmployee(
          idModalTarget.id,
          idMode === 'manual' ? manualCode.trim().toUpperCase() : undefined
        );
        syncRow(updated);
        toast.success(idModalTarget.status === 'REJECTED' ? 'Employee Re-approved' : 'Employee Approved', `Assigned permanent ID: ${updated.employeeCode}`);
      } else {
        const updated = await adminEmployeeService.assignOrUpdateCode(idModalTarget.id, {
          autoGenerate: idMode === 'auto',
          customCode: idMode === 'manual' ? manualCode.trim().toUpperCase() : undefined,
        });
        syncRow(updated);
        toast.success('ID Updated', `Employee ID set to: ${updated.employeeCode}`);
      }
      setIdModalTarget(null);
    } catch (err: any) {
      toast.error('Operation Failed', err.message);
    } finally {
      setIsSavingId(false);
    }
  };

  // Confirm Reject
  const handleConfirmReject = async () => {
    if (!rejectTarget) return;
    setIsRejecting(true);
    try {
      const updated = await adminEmployeeService.rejectEmployee(rejectTarget.id, rejectReason.trim() || undefined);
      syncRow(updated);
      toast.success('Application Rejected', `Employee ${rejectTarget.fullName} has been rejected.`);
      setRejectTarget(null);
      setRejectReason('');
    } catch (err: any) {
      toast.error('Rejection Failed', err.message);
    } finally {
      setIsRejecting(false);
    }
  };

  // Confirm Delete Permanently
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await adminEmployeeService.deleteEmployee(deleteTarget.id);
      toast.success('Employee Deleted', `Permanently removed ${deleteTarget.fullName} from database.`);
      setDeleteTarget(null);
      loadData();
      setEmployees((rows) => rows.filter((row) => row.id !== deleteTarget.id));
    } catch (err: any) {
      toast.error('Deletion Failed', err.message);
    } finally {
      setIsDeleting(false);
    }
  };

  // Resequence All IDs
  const handleConfirmResequence = async () => {
    setIsResequencing(true);
    try {
      const res = await adminEmployeeService.resequenceCodes();
      toast.success('IDs Rearranged', res.message || `Rearranged ${res.updatedCount} employee IDs sequentially.`);
      setResequenceOpen(false);
      loadData();
    } catch (err: any) {
      toast.error('Rearrange Failed', err.message);
    } finally {
      setIsResequencing(false);
    }
  };

  const handleGenerateCard = async (emp: Employee) => {
    setActionLoading((current) => ({ ...current, [emp.id]: 'generate' }));
    try {
      const card = await adminEmployeeService.generateIdCard(emp.id);
      loadData();
      setEmployees((rows) => rows.map((row) => row.id === emp.id ? {
        ...row, idCardStatus: 'GENERATED', verificationToken: card.verificationToken,
      } : row));
      toast.success('ID Card Generated', `Active digital ID card generated for ${emp.fullName}`);
    } catch (err: any) {
      toast.error('Card generation failed', err.message);
    } finally {
      finishRowAction(emp.id);
    }
  };

  const handleSendEmail = async (emp: Employee) => {
    setActionLoading((current) => ({ ...current, [emp.id]: 'mail' }));
    try {
      const res = await adminEmployeeService.sendCardEmail(emp.id);
      if(!res.success)throw new Error(res.message||'Email was not accepted.');
      toast.success('Email accepted', res.message || 'The provider accepted the email. Inbox delivery is not confirmed.');
      loadData();
      return true;
    } catch (err: any) {
      toast.error('Email failed', err.message);
      return false;
    } finally {
      finishRowAction(emp.id);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Employee Directory"
        subtitle="Manage the complete workforce directory, approve staff, and issue digital ID cards."
        breadcrumbs={[
          { label: 'Admin' },
          { label: 'Employees' },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              leftIcon={<ListOrdered className="w-4 h-4 text-primary" />}
              onClick={() => setResequenceOpen(true)}
              title="Rearrange all active employee IDs in sequential order, filling any gaps"
            >
              Arrange IDs
            </Button>
            <Link href="/admin/employees/create">
              <Button size="sm" variant="primary" leftIcon={<UserPlus className="w-4 h-4" />}>
                Add Employee
              </Button>
            </Link>
          </div>
        }
      />

      {/* Filter and Search Controls */}
      <Card padding="md" className="space-y-4">
        <div className="flex flex-wrap justify-between items-center gap-2 mb-3"><h2 className="text-sm font-bold">Find employees</h2><span className="text-xs text-slate-500">Filter by department or employment status.</span></div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by name, ID or email..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-9 pr-8 py-2 text-xs rounded-xl border border-brandBorder bg-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-colors"
            />
            {search && (
              <button
                onClick={() => { setSearch(''); setPage(1); }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <DepartmentSelect
            label="Department"
            value={selectedDept}
            allowAll
            onChange={(department) => { setSelectedDept(department); setPage(1); }}
            className="w-full py-2 px-3 text-xs rounded-xl border border-brandBorder bg-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-colors"
          />

          <div>
            <select
              aria-label="Employee status"
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setPage(1);
              }}
              className="w-full py-2 px-3 text-xs rounded-xl border border-brandBorder bg-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-colors"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="PENDING">Pending Approval</option>
              <option value="REJECTED">Rejected</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="EXITED">Exited</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Employee Data Table */}
      {refreshError && <p role="alert" className="text-xs text-red-700">
        {loaded ? 'Couldn’t refresh employees. Showing the last loaded results.' : 'Couldn’t load employees.'}
        {' '}<button type="button" onClick={loadData} className="underline">Try again</button>
      </p>}
      <Card padding="none" className="overflow-hidden">
        <div className="flex flex-wrap justify-between items-center gap-2 border-b border-slate-200 px-4 py-3"><h2 className="text-sm font-bold">Employee records</h2><span className="text-xs text-slate-500">{loading?'Loading…':pagination.total+' matching employees'}</span></div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs" aria-busy={loading}>
            <thead className="bg-slate-50 border-b border-brandBorder text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">ID Code</th>
                <th className="py-3 px-4">Department &amp; Role</th>
                <th className="py-3 px-4">Joined</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">ID Card</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brandBorder">
              {!loaded && loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    Loading employees...
                  </td>
                </tr>
              ) : employees.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    {refreshError ? 'No results available.' : 'No employees found matching the selected filters.'}
                  </td>
                </tr>
              ) : (
                employees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-50/60 transition-colors">
                    {/* Employee Profile */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-softblue-100 text-primary flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
                          {emp.avatarUrl ? (
                            <img src={emp.avatarUrl} alt="" className="w-full h-full object-cover" />
                          ) : (
                            emp.fullName.charAt(0).toUpperCase()
                          )}
                        </div>
                        <div>
                          <p className="font-bold text-brandText-primary">{emp.fullName}</p>
                          <p className="text-[11px] text-brandText-secondary">{emp.email}</p>
                        </div>
                      </div>
                    </td>

                    {/* Employee Code */}
                    <td className="py-3 px-4 font-mono font-semibold">
                      {emp.employeeCode ? (
                        <div className="flex items-center gap-1.5">
                          <span className="text-brandText-primary">{emp.employeeCode}</span>
                          <button
                            onClick={() => handleOpenIdModal(emp)}
                            title="Edit or reassign ID code"
                            className="text-slate-300 hover:text-primary transition-colors p-0.5"
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                        </div>
                      ) : emp.status === 'REJECTED' ? (
                        <span className="text-rose-600 text-[11px] bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200">
                          Rejected
                        </span>
                      ) : (
                        <span className="text-amber-600 text-[11px] bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                          Pending Approval
                        </span>
                      )}
                    </td>

                    {/* Department & Designation */}
                    <td className="py-3 px-4">
                      <p className="font-medium text-brandText-primary">{emp.designation}</p>
                      <p className="text-[11px] text-brandText-secondary">{emp.department}</p>
                    </td>

                    {/* Joining Date */}
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                      {emp.joiningDate}
                    </td>

                    {/* Status */}
                    <td className="py-3 px-4">
                      <Badge
                        variant={
                          emp.status === 'ACTIVE'
                            ? 'success'
                            : emp.status === 'PENDING'
                            ? 'warning'
                            : emp.status === 'REJECTED'
                            ? 'danger'
                            : 'neutral'
                        }
                        size="sm"
                      >
                        {emp.status}
                      </Badge>
                    </td>

                    {/* ID Card Status */}
                    <td className="py-3 px-4">
                      {emp.idCardStatus === 'GENERATED' ? (
                        <button
                          onClick={() => setCardPreviewTarget(emp)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold hover:bg-emerald-100 hover:border-emerald-300 transition-all shadow-xs group"
                          title="Click to view & download official digital ID pass"
                        >
                          <CreditCard className="w-3.5 h-3.5 text-emerald-600 group-hover:scale-110 transition-transform" />
                          <span>Issued</span>
                        </button>
                      ) : emp.status === 'REJECTED' ? (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200">
                          Revoked
                        </span>
                      ) : (
                        <button
                          onClick={() => handleGenerateCard(emp)}
                          disabled={Boolean(actionLoading[emp.id]) || !emp.employeeCode}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 hover:bg-primary/10 hover:text-primary border border-slate-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          title={emp.employeeCode ? "Generate digital ID card" : "Approve employee to issue ID code first"}
                        >
                          <Sparkles className="w-3 h-3 text-slate-400" />
                          <span>Not Issued</span>
                        </button>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Pending Status Actions */}
                        {emp.status === 'PENDING' && (
                          <>
                            <Button
                              size="sm"
                              variant="primary"
                              leftIcon={<UserCheck className="w-3.5 h-3.5" />}
                              onClick={() => handleOpenIdModal(emp)}
                              disabled={Boolean(actionLoading[emp.id])}
                            >
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              leftIcon={<UserX className="w-3.5 h-3.5 text-rose-500" />}
                              onClick={() => {
                                setRejectTarget(emp);
                                setRejectReason('');
                              }}
                              className="text-rose-600 hover:bg-rose-50 hover:border-rose-300"
                            >
                              Reject
                            </Button>
                          </>
                        )}

                        {/* Rejected Status Actions */}
                        {emp.status === 'REJECTED' && (
                          <Button
                            size="sm"
                            variant="outline"
                            leftIcon={<UserCheck className="w-3.5 h-3.5 text-emerald-600" />}
                            onClick={() => handleOpenIdModal(emp)}
                          >
                            Re-approve
                          </Button>
                        )}

                        {/* Active / Has ID Code Actions */}
                        {emp.employeeCode && emp.status !== 'REJECTED' && (
                          <div className="flex items-center gap-1.5">
                            {/* View ID Card */}
                            <button
                              onClick={() => setCardPreviewTarget(emp)}
                              title="Preview & download digital ID card"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-primary hover:bg-primary/10 transition-colors"
                            >
                              <CreditCard className="w-4 h-4" />
                            </button>
                            <Button
                              size="sm"
                              variant="ghost"
                              title={`Send official digital ID card email to ${emp.email}`}
                              leftIcon={<Mail className="w-3.5 h-3.5 text-sky-600" />}
                              onClick={() => handleSendEmail(emp)}
                              disabled={Boolean(actionLoading[emp.id])}
                            >
                              {actionLoading[emp.id] === 'mail' ? 'Sending...' : emp.emailStatus === 'SENT' ? 'Resend' : 'Email'}
                            </Button>
                          </div>
                        )}

                        {/* Universal Delete Action */}
                        <button
                          onClick={() => setDeleteTarget(emp)}
                          title="Permanently remove employee from database"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <AdminPager data={pagination} loading={loading} label="employees" onPage={setPage} />
      </Card>

      {/* Employee ID Management Modal (Auto vs Manual Assignment) */}
      <Modal
        open={!!idModalTarget}
        onClose={() => setIdModalTarget(null)}
        title={idModalTarget?.status === 'REJECTED' ? 'Re-approve Employee & Issue ID'
          : idModalTarget?.status === 'PENDING' ? 'Approve Employee & Assign ID' : 'Manage Employee ID'}
        description={
          idModalTarget?.status === 'REJECTED'
            ? `Restore ${idModalTarget.fullName} to Active and issue their digital ID card.`
            : idModalTarget ? `Configure the official corporate ID code for ${idModalTarget.fullName}` : undefined
        }
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button variant="ghost" size="sm" onClick={() => setIdModalTarget(null)} disabled={isSavingId}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleSaveIdCode}
              disabled={isSavingId || (idMode === 'manual' && !manualCode.trim())}
            >
              {isSavingId
                ? 'Saving...'
                : idModalTarget?.status === 'REJECTED'
                ? 'Re-approve & Issue ID'
                : idModalTarget?.status === 'PENDING'
                ? 'Approve & Issue ID'
                : 'Update ID Code'}
            </Button>
          </div>
        }
      >
        {idModalTarget && (
          <div className="space-y-4 py-2">
            <div className="p-3 bg-slate-50 rounded-xl border border-brandBorder flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-softblue-100 text-primary flex items-center justify-center font-bold text-sm shrink-0">
                {idModalTarget.fullName.charAt(0).toUpperCase()}
              </div>
              <div className="text-xs">
                <p className="font-bold text-brandText-primary">{idModalTarget.fullName}</p>
                <p className="text-slate-500">{idModalTarget.designation} &bull; {idModalTarget.department}</p>
                <p className="text-slate-400 text-[11px]">{idModalTarget.email}</p>
              </div>
            </div>

            {/* Selection between Auto and Manual */}
            <div className="space-y-3">
              <label className="text-xs font-semibold text-brandText-primary block">
                Choose ID Assignment Mode
              </label>

              {/* Option A: Auto-generate */}
              <div
                onClick={() => setIdMode('auto')}
                className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                  idMode === 'auto'
                    ? 'border-primary bg-primary/5 ring-1 ring-primary/20 shadow-sm'
                    : 'border-brandBorder bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="idMode"
                    checked={idMode === 'auto'}
                    onChange={() => setIdMode('auto')}
                    className="mt-0.5 text-primary focus:ring-primary"
                  />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-brandText-primary">
                        {idModalTarget.status === 'REJECTED' && idModalTarget.employeeCode
                          ? 'Keep Existing Employee ID'
                          : 'Auto-generate Next Sequential ID'}
                      </span>
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.5 rounded">
                        Recommended
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      {idModalTarget.status === 'REJECTED' && idModalTarget.employeeCode
                        ? <>Reissue the card with existing code <span className="font-mono font-semibold text-primary">{idModalTarget.employeeCode}</span>.</>
                        : <>Automatically allocates the next available employee code.</>}
                    </p>
                  </div>
                </div>
              </div>

              {/* Option B: Manual Input */}
              <div
                onClick={() => setIdMode('manual')}
                className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                  idMode === 'manual'
                    ? 'border-primary bg-primary/5 ring-1 ring-primary/20 shadow-sm'
                    : 'border-brandBorder bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="idMode"
                    checked={idMode === 'manual'}
                    onChange={() => setIdMode('manual')}
                    className="mt-0.5 text-primary focus:ring-primary"
                  />
                  <div className="flex-1">
                    <span className="text-xs font-bold text-brandText-primary">
                      Assign Custom ID Manually
                    </span>
                    <p className="text-[11px] text-slate-500 mt-0.5 mb-2">
                      Enter a custom code. The system verifies uniqueness across all records.
                    </p>
                    {idMode === 'manual' && (
                      <div className="mt-2">
                        <input
                          type="text"
                          value={manualCode}
                          onChange={(e) => setManualCode(e.target.value)}
                          placeholder="e.g. GTS-2026-0005"
                          className="w-full px-3 py-1.5 text-xs font-mono rounded-lg border border-brandBorder bg-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                          autoFocus
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* 3. Reject Confirmation Modal */}
      <Modal
        open={!!rejectTarget}
        onClose={() => setRejectTarget(null)}
        title="Reject Employee Application"
        description={
          rejectTarget
            ? `Reject onboarding request for ${rejectTarget.fullName}`
            : undefined
        }
        size="sm"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button variant="ghost" size="sm" onClick={() => setRejectTarget(null)} disabled={isRejecting}>
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={handleConfirmReject}
              disabled={isRejecting}
            >
              {isRejecting ? 'Rejecting...' : 'Confirm Rejection'}
            </Button>
          </div>
        }
      >
        {rejectTarget && (
          <div className="space-y-3 py-2 text-xs">
            <p className="text-slate-600">
              Are you sure you want to reject the application for <strong className="text-brandText-primary">{rejectTarget.fullName}</strong> ({rejectTarget.email})?
            </p>
            <p className="text-slate-500 text-[11px]">
              This sets their status to <span className="font-semibold text-rose-600">REJECTED</span> and revokes any digital badge issuance. You can provide an optional rejection reason below:
            </p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Incomplete onboarding documents, position filled, etc."
              rows={3}
              className="w-full p-2.5 rounded-xl border border-brandBorder text-xs focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
            />
          </div>
        )}
      </Modal>

      {/* 4. Delete Permanently Confirmation Modal */}
      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete Employee Permanently"
        description="Irreversible database deletion"
        size="sm"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(null)} disabled={isDeleting}>
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
            >
              {isDeleting ? 'Deleting...' : 'Delete Permanently'}
            </Button>
          </div>
        }
      >
        {deleteTarget && (
          <div className="space-y-3 py-2 text-xs">
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-rose-800">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-rose-900">Warning: Permanent Action</p>
                <p className="text-[11px] mt-0.5">
                  This action will completely delete <strong className="font-semibold">{deleteTarget.fullName}</strong> ({deleteTarget.employeeCode || 'Pending'}) from the database.
                </p>
              </div>
            </div>
            <p className="text-slate-600">
              All employee records, digital credentials, and verification QR links associated with this record will be destroyed immediately.
            </p>
            <p className="text-slate-500 text-[11px]">
              Tip: After deletion, you can use the <span className="font-semibold text-primary">Arrange IDs</span> tool to re-compact the employee numbering sequence.
            </p>
          </div>
        )}
      </Modal>

      {/* 5. Arrange IDs (Resequence) Confirmation Modal */}
      <Modal
        open={resequenceOpen}
        onClose={() => setResequenceOpen(false)}
        title="Rearrange Employee IDs"
        description="Clean sequential rearrangement of employee IDs"
        size="sm"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button variant="ghost" size="sm" onClick={() => setResequenceOpen(false)} disabled={isResequencing}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleConfirmResequence}
              disabled={isResequencing}
            >
              {isResequencing ? 'Rearranging...' : 'Confirm & Rearrange'}
            </Button>
          </div>
        }
      >
        <div className="space-y-3 py-2 text-xs">
          <div className="p-3 bg-sky-50 border border-sky-200 rounded-xl flex items-start gap-2.5 text-sky-800">
            <ListOrdered className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-sky-900">Sequential Gap Elimination</p>
              <p className="text-[11px] mt-0.5">
                Rearranges all employee IDs in sequential order (starting from <span className="font-mono font-semibold">GTS-2026-0001</span>) sorted by creation date.
              </p>
            </div>
          </div>
          <p className="text-slate-600">
            If any employee above or below was deleted, this operation eliminates gaps and ensures a consistent, contiguous ID series.
          </p>
        </div>
      </Modal>

      {/* ── 6. Digital ID Card Preview / Export Modal ───────────── */}
      {cardPreviewTarget && (
        <IdCardModal
          employee={cardPreviewTarget}
          onClose={() => setCardPreviewTarget(null)}
          onSendEmail={async (emp) => {
            if(!(await handleSendEmail(emp)))throw new Error("Email was not accepted.");
            setCardPreviewTarget((prev) => (prev ? { ...prev, emailStatus: 'SENT' } : null));
          }}
          onGenerateCard={async (emp) => {
            await handleGenerateCard(emp);
            try {
              const updated = await adminEmployeeService.getEmployeeById(emp.id);
              setCardPreviewTarget(updated);
            } catch {
              setCardPreviewTarget((prev) => (prev ? { ...prev, idCardStatus: 'GENERATED' } : null));
            }
          }}
        />
      )}
    </div>
  );
}
