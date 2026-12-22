import React, { HTMLAttributes, ReactNode } from 'react';

export type BadgeVariant = 
  | 'primary' 
  | 'success' 
  | 'warning' 
  | 'danger' 
  | 'info' 
  | 'navy' 
  | 'neutral';

export type BadgeSize = 'sm' | 'md' | 'lg';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  children: ReactNode;
  variant?: BadgeVariant;
  size?: BadgeSize;
  dot?: boolean;
  className?: string;
}

export function Badge({ 
  children, 
  variant = 'primary', 
  size = 'md',
  dot = false,
  className = '', 
  ...props 
}: BadgeProps) {
  const variantStyles: Record<BadgeVariant, { badge: string; dot: string }> = {
    primary: {
      badge: 'bg-softblue-100 text-primary border-softblue-200',
      dot: 'bg-primary',
    },
    success: {
      badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dot: 'bg-emerald-500',
    },
    warning: {
      badge: 'bg-amber-50 text-amber-700 border-amber-200',
      dot: 'bg-amber-500',
    },
    danger: {
      badge: 'bg-rose-50 text-rose-700 border-rose-200',
      dot: 'bg-rose-500',
    },
    info: {
      badge: 'bg-sky-50 text-sky-700 border-sky-200',
      dot: 'bg-sky-500',
    },
    navy: {
      badge: 'bg-navy-900 text-cyan-accent border-cyan-accent/20',
      dot: 'bg-cyan-accent',
    },
    neutral: {
      badge: 'bg-slate-100 text-slate-700 border-slate-200',
      dot: 'bg-slate-400',
    },
  };

  const sizes: Record<BadgeSize, string> = {
    sm: 'px-2 py-0.5 text-[10px] gap-1',
    md: 'px-2.5 py-0.5 text-xs gap-1.5',
    lg: 'px-3 py-1 text-xs sm:text-sm gap-2',
  };

  const style = variantStyles[variant] || variantStyles.primary;

  return (
    <span 
      className={`
        inline-flex items-center font-semibold rounded-full border select-none
        ${style.badge}
        ${sizes[size]}
        ${className}
      `} 
      {...props}
    >
      {dot && (
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${style.dot}`} />
      )}
      {children}
    </span>
  );
}
