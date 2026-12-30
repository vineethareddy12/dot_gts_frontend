import React, { HTMLAttributes, ReactNode } from 'react';

export type CardPadding = 'none' | 'sm' | 'md' | 'lg';
export type CardVariant = 'default' | 'elevated' | 'glass' | 'flat';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  variant?: CardVariant;
  padding?: CardPadding;
  hover?: boolean;
  header?: ReactNode;
  footer?: ReactNode;
  className?: string;
}

export function Card({
  children,
  variant = 'default',
  padding = 'md',
  hover = false,
  header,
  footer,
  className = '',
  ...props
}: CardProps) {
  const paddingClasses: Record<CardPadding, string> = {
    none: 'p-0',
    sm: 'p-4',
    md: 'p-6',
    lg: 'p-8',
  };

  const variantClasses: Record<CardVariant, string> = {
    default: 'bg-white border border-brandBorder shadow-subtle',
    elevated: 'bg-white border border-brandBorder shadow-card',
    glass: 'bg-white/80 backdrop-blur-md border border-white/40 shadow-card',
    flat: 'bg-softblue-50/50 border border-brandBorder/60',
  };

  return (
    <div
      className={`
        portal-card rounded-2xl transition-all duration-200 overflow-hidden
        ${variantClasses[variant]}
        ${hover ? 'hover:border-primary/50 hover:shadow-card hover:-translate-y-0.5' : ''}
        ${className}
      `}
      {...props}
    >
      {header && (
        <div className="border-b border-brandBorder/80 px-6 py-4 bg-slate-50/50">
          {header}
        </div>
      )}

      <div className={paddingClasses[padding]+' portal-card-body'} data-padding={padding}>
        {children}
      </div>

      {footer && (
        <div className="border-t border-brandBorder/80 px-6 py-4 bg-slate-50/50">
          {footer}
        </div>
      )}
    </div>
  );
}
