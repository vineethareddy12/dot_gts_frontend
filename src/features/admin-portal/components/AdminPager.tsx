'use client';

import {ChevronLeft,ChevronRight} from 'lucide-react';
import { Button } from '@/components/ui/Button';

export type PageMeta = { page: number; pageSize: number; total: number; totalPages: number };
export const emptyPage: PageMeta = { page: 1, pageSize: 10, total: 0, totalPages: 0 };

export function AdminPager({ data, loading, label, onPage }: {
  data: PageMeta;
  loading: boolean;
  label: string;
  onPage: (page: number) => void;
}) {
  const start = data.total && data.page <= data.totalPages ? (data.page - 1) * data.pageSize + 1 : 0;
  const end = start ? Math.min(data.page * data.pageSize, data.total) : 0;
  return (
    <nav aria-label={label + ' pagination'} className="flex flex-wrap items-center justify-between gap-2 border-t border-brandBorder bg-slate-50/60 px-4 py-2.5 text-xs text-slate-600">
      <span aria-live="polite">{loading?'Updating '+label+'…':start?'Showing '+start+'–'+end+' of '+data.total+' '+label:'0 '+label}</span>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" variant="secondary" leftIcon={<ChevronLeft size={14}/>} disabled={loading || data.page <= 1} onClick={() => onPage(data.page - 1)}>Previous</Button>
        <span>Page {data.page} of {data.totalPages || 1}</span>
        <Button type="button" size="sm" variant="secondary" rightIcon={<ChevronRight size={14}/>} disabled={loading || data.page >= data.totalPages} onClick={() => onPage(data.page + 1)}>Next</Button>
      </div>
    </nav>
  );
}
