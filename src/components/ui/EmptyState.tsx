import React, { ReactNode } from 'react';
import { FolderOpen } from 'lucide-react';

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon = <FolderOpen className="w-12 h-12 text-slate-300" />,
  title,
  description,
  action,
  className = '',
}: EmptyStateProps) {
  return (
    <div className={`flex flex-col items-center justify-center text-center p-8 sm:p-12 ${className}`}>
      <div className="w-16 h-16 rounded-2xl bg-softblue-50 flex items-center justify-center mb-4 text-primary">
        {icon}
      </div>
      <h3 className="text-base sm:text-lg font-bold text-brandText-primary">
        {title}
      </h3>
      {description && (
        <p className="text-xs sm:text-sm text-brandText-secondary max-w-sm mt-1 leading-relaxed">
          {description}
        </p>
      )}
      {action && (
        <div className="mt-5">
          {action}
        </div>
      )}
    </div>
  );
}
