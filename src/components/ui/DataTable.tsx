'use client';

import React, { useState, useMemo, ReactNode } from 'react';
import { 
  ArrowUpDown, 
  ArrowUp, 
  ArrowDown, 
  Search, 
  ChevronLeft, 
  ChevronRight,
  Filter
} from 'lucide-react';
import { Checkbox } from './Checkbox';
import { Skeleton } from './Spinner';
import { EmptyState } from './EmptyState';

export interface ColumnDef<T> {
  id: string;
  header: string | ReactNode;
  accessorKey?: keyof T;
  cell?: (item: T, index: number) => ReactNode;
  sortable?: boolean;
  width?: string;
  align?: 'left' | 'center' | 'right';
}

export interface PaginationConfig {
  currentPage: number;
  totalPages: number;
  pageSize: number;
  totalRecords: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
}

export interface DataTableProps<T> {
  columns: ColumnDef<T>[];
  data: T[];
  loading?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (query: string) => void;
  pagination?: PaginationConfig;
  filters?: ReactNode;
  selectable?: boolean;
  selectedIds?: (string | number)[];
  onSelectionChange?: (selectedIds: (string | number)[]) => void;
  getRowId?: (item: T) => string | number;
  bulkActions?: ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  onRowClick?: (item: T) => void;
  className?: string;
}

export function DataTable<T extends Record<string, any>>({
  columns,
  data,
  loading = false,
  searchable = false,
  searchPlaceholder = 'Search records...',
  searchValue,
  onSearchChange,
  pagination,
  filters,
  selectable = false,
  selectedIds = [],
  onSelectionChange,
  getRowId = (item: T) => item.id,
  bulkActions,
  emptyTitle = 'No records found',
  emptyDescription = 'There are currently no items matching your criteria.',
  onRowClick,
  className = '',
}: DataTableProps<T>) {
  const [internalSearch, setInternalSearch] = useState('');
  const [sortColumn, setSortColumn] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  const currentSearch = searchValue !== undefined ? searchValue : internalSearch;

  const handleSearchChange = (val: string) => {
    if (searchValue === undefined) {
      setInternalSearch(val);
    }
    if (onSearchChange) {
      onSearchChange(val);
    }
  };

  const handleSort = (columnId: string) => {
    if (sortColumn === columnId) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortColumn(columnId);
      setSortDirection('asc');
    }
  };

  const isAllSelected = useMemo(() => {
    if (!data.length) return false;
    return data.every((item) => selectedIds.includes(getRowId(item)));
  }, [data, selectedIds, getRowId]);

  const handleSelectAll = () => {
    if (!onSelectionChange) return;
    if (isAllSelected) {
      const currentIds = data.map(getRowId);
      onSelectionChange(selectedIds.filter((id) => !currentIds.includes(id)));
    } else {
      const newIds = Array.from(new Set([...selectedIds, ...data.map(getRowId)]));
      onSelectionChange(newIds);
    }
  };

  const handleSelectRow = (id: string | number) => {
    if (!onSelectionChange) return;
    if (selectedIds.includes(id)) {
      onSelectionChange(selectedIds.filter((item) => item !== id));
    } else {
      onSelectionChange([...selectedIds, id]);
    }
  };

  return (
    <div className={`w-full bg-white rounded-3xl border border-brandBorder shadow-subtle overflow-hidden flex flex-col ${className}`}>
      {/* Top Toolbar: Search, Filters, and Bulk Actions */}
      {(searchable || filters || (selectable && selectedIds.length > 0)) && (
        <div className="p-4 sm:p-5 border-b border-brandBorder/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            {searchable && (
              <div className="relative min-w-[240px] max-w-sm w-full">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={currentSearch}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full pl-10 pr-4 py-2 bg-white border border-brandBorder rounded-xl text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            )}
            {filters}
          </div>

          {selectable && selectedIds.length > 0 && bulkActions && (
            <div className="flex items-center gap-2.5 p-1.5 px-3 bg-softblue-50 border border-primary/20 rounded-xl shrink-0 animate-fade-in">
              <span className="text-xs font-bold text-primary">
                {selectedIds.length} selected
              </span>
              <div className="h-4 w-px bg-primary/20" />
              {bulkActions}
            </div>
          )}
        </div>
      )}

      {/* Table Surface */}
      <div className="w-full overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-brandBorder bg-slate-50/70 text-brandText-secondary text-[11px] font-bold uppercase tracking-wider select-none">
              {selectable && (
                <th className="py-3.5 px-4 w-12 text-center">
                  <Checkbox
                    checked={isAllSelected}
                    onChange={handleSelectAll}
                    aria-label="Select all rows"
                  />
                </th>
              )}
              {columns.map((col) => {
                const alignClass = 
                  col.align === 'center' ? 'text-center' : col.align === 'right' ? 'text-right' : 'text-left';

                return (
                  <th
                    key={col.id}
                    style={{ width: col.width }}
                    className={`py-3.5 px-4 font-bold ${alignClass}`}
                  >
                    {col.sortable ? (
                      <button
                        type="button"
                        onClick={() => handleSort(col.id)}
                        className="inline-flex items-center gap-1.5 hover:text-brandText-primary transition-colors focus:outline-none"
                      >
                        <span>{col.header}</span>
                        {sortColumn === col.id ? (
                          sortDirection === 'asc' ? (
                            <ArrowUp className="w-3.5 h-3.5 text-primary" />
                          ) : (
                            <ArrowDown className="w-3.5 h-3.5 text-primary" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                        )}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-brandBorder/60 text-xs sm:text-sm">
            {loading ? (
              Array.from({ length: 5 }).map((_, rIdx) => (
                <tr key={rIdx} className="animate-pulse">
                  {selectable && (
                    <td className="py-4 px-4 text-center">
                      <Skeleton className="w-4 h-4 mx-auto" rounded="sm" />
                    </td>
                  )}
                  {columns.map((col, cIdx) => (
                    <td key={cIdx} className="py-4 px-4">
                      <Skeleton className="h-4 w-3/4" />
                    </td>
                  ))}
                </tr>
              ))
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (selectable ? 1 : 0)} className="p-0">
                  <EmptyState title={emptyTitle} description={emptyDescription} />
                </td>
              </tr>
            ) : (
              data.map((item, rowIdx) => {
                const rowId = getRowId(item);
                const isSelected = selectedIds.includes(rowId);

                return (
                  <tr
                    key={rowId || rowIdx}
                    onClick={() => onRowClick && onRowClick(item)}
                    className={`
                      transition-colors duration-150
                      ${isSelected ? 'bg-softblue-50/60' : 'hover:bg-slate-50/80'}
                      ${onRowClick ? 'cursor-pointer' : ''}
                    `}
                  >
                    {selectable && (
                      <td 
                        className="py-3.5 px-4 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Checkbox
                          checked={isSelected}
                          onChange={() => handleSelectRow(rowId)}
                          aria-label={`Select row ${rowIdx + 1}`}
                        />
                      </td>
                    )}
                    {columns.map((col) => {
                      const alignClass = 
                        col.align === 'center' ? 'text-center' : col.align === 'right' ? 'text-right' : 'text-left';

                      return (
                        <td key={col.id} className={`py-3.5 px-4 font-medium text-brandText-primary ${alignClass}`}>
                          {col.cell 
                            ? col.cell(item, rowIdx)
                            : col.accessorKey 
                              ? String(item[col.accessorKey] ?? '—')
                              : null
                          }
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {pagination && (
        <div className="p-4 sm:p-5 border-t border-brandBorder/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
          <p className="text-xs text-brandText-secondary font-medium">
            Showing{' '}
            <span className="font-bold text-brandText-primary">
              {Math.min((pagination.currentPage - 1) * pagination.pageSize + 1, pagination.totalRecords)}
            </span>{' '}
            to{' '}
            <span className="font-bold text-brandText-primary">
              {Math.min(pagination.currentPage * pagination.pageSize, pagination.totalRecords)}
            </span>{' '}
            of{' '}
            <span className="font-bold text-brandText-primary">{pagination.totalRecords}</span> records
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={pagination.currentPage <= 1 || loading}
              onClick={() => pagination.onPageChange(pagination.currentPage - 1)}
              className="p-1.5 rounded-xl border border-brandBorder bg-white text-slate-600 hover:text-brandText-primary hover:border-slate-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              aria-label="Previous page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="text-xs font-bold text-brandText-primary px-2">
              Page {pagination.currentPage} of {Math.max(pagination.totalPages, 1)}
            </span>

            <button
              type="button"
              disabled={pagination.currentPage >= pagination.totalPages || loading}
              onClick={() => pagination.onPageChange(pagination.currentPage + 1)}
              className="p-1.5 rounded-xl border border-brandBorder bg-white text-slate-600 hover:text-brandText-primary hover:border-slate-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              aria-label="Next page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
