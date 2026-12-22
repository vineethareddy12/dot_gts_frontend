'use client';

import { useEffect, useId, useState } from 'react';
import { AdminPager, emptyPage } from '../../components/AdminPager';
import { adminEmployeeService, type Department } from '../services/employee.service';

export function DepartmentSelect({ value, onChange, label, className, allowAll = false, disabled = false }: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  className?: string;
  allowAll?: boolean;
  disabled?: boolean;
}) {
  const id = useId();
  const [items, setItems] = useState<Department[]>([]);
  const [meta, setMeta] = useState(emptyPage);
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  useEffect(() => {
    let current = true;
    setStatus('loading');
    adminEmployeeService.getDepartments(page).then((result) => {
      if (!current) return;
      setItems(result.data);
      setMeta(result.pagination);
      setStatus('ready');
    }, () => { if (current) { setItems([]); setStatus('error'); } });
    return () => { current = false; };
  }, [page, retry]);

  return <div className="min-w-0 space-y-1">
    <label className="block" htmlFor={id}>{label}</label>
    <select id={id} className={className} value={value} required={!allowAll} disabled={disabled}
      aria-busy={status === 'loading'} onChange={(event) => onChange(event.target.value)}>
      {allowAll ? <option value="ALL">All Departments</option> : <option value="" disabled>
        {status === 'loading' ? 'Loading departments…' : 'Select a department'}
      </option>}
      {!!value && value !== 'ALL' && !items.some((item) => item.name === value) && <option value={value}>{value}</option>}
      {items.map(({ id: key, name }) => <option key={key} value={name}>{name}</option>)}
    </select>
    {status === 'error' && <p role="alert" className="text-xs text-red-700">Couldn’t load departments. <button type="button" className="underline" onClick={() => setRetry((n) => n + 1)}>Try again</button></p>}
    {status === 'ready' && !items.length && <p className="text-xs text-slate-500">No departments on this page.</p>}
    {meta.totalPages > 1 && <AdminPager data={meta} loading={status === 'loading'} label="departments" onPage={setPage} />}
  </div>;
}
