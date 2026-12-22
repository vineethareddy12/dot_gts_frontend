import React, { ButtonHTMLAttributes, ReactNode, forwardRef } from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 
  | 'primary' 
  | 'secondary' 
  | 'outline' 
  | 'ghost' 
  | 'danger' 
  | 'success' 
  | 'navy';

export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children?: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
  className?: string;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  className = '',
  type = 'button',
  ...props
}, ref) => {
  const base = 'inline-flex items-center justify-center font-bold rounded-xl transition-all duration-200 select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-[0.98]';

  const variants: Record<ButtonVariant, string> = {
    primary: 'bg-primary hover:bg-primary-hover text-white shadow-sm hover:shadow-glow focus-visible:ring-primary',
    navy: 'bg-navy-900 hover:bg-navy-800 text-white shadow-subtle focus-visible:ring-navy-900',
    secondary: 'bg-white hover:bg-softblue-50 text-brandText-primary border border-brandBorder shadow-sm focus-visible:ring-primary',
    outline: 'bg-transparent hover:bg-softblue-100 text-primary border border-primary/40 hover:border-primary focus-visible:ring-primary',
    ghost: 'bg-transparent hover:bg-softblue-100 text-brandText-primary focus-visible:ring-primary',
    danger: 'bg-rose-600 hover:bg-rose-700 text-white shadow-sm hover:shadow-red-500/20 focus-visible:ring-rose-500',
    success: 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm hover:shadow-emerald-500/20 focus-visible:ring-emerald-500',
  };

  const sizes: Record<ButtonSize, string> = {
    sm: 'px-3 py-1.5 text-xs gap-1.5',
    md: 'px-4 py-2 text-xs sm:text-sm gap-2',
    lg: 'px-6 py-3 text-sm sm:text-base gap-2.5',
  };

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={`
        ${base}
        ${variants[variant]}
        ${sizes[size]}
        ${fullWidth ? 'w-full' : ''}
        ${className}
      `}
      {...props}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
      ) : (
        leftIcon && <span className="shrink-0">{leftIcon}</span>
      )}
      {children && <span>{children}</span>}
      {!loading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
    </button>
  );
});

Button.displayName = 'Button';

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  tooltip?: string;
  ariaLabel: string;
  className?: string;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(({
  icon,
  variant = 'ghost',
  size = 'md',
  loading = false,
  disabled = false,
  tooltip,
  ariaLabel,
  className = '',
  type = 'button',
  ...props
}, ref) => {
  const base = 'inline-flex items-center justify-center rounded-xl transition-all duration-200 select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-[0.95]';

  const variants: Record<ButtonVariant, string> = {
    primary: 'bg-primary hover:bg-primary-hover text-white shadow-sm hover:shadow-glow',
    navy: 'bg-navy-900 hover:bg-navy-800 text-white',
    secondary: 'bg-white hover:bg-softblue-50 text-brandText-primary border border-brandBorder shadow-sm',
    outline: 'bg-transparent hover:bg-softblue-100 text-primary border border-primary/40',
    ghost: 'bg-transparent hover:bg-softblue-100/80 text-brandText-secondary hover:text-brandText-primary',
    danger: 'bg-rose-50 hover:bg-rose-100 text-rose-600 hover:text-rose-700',
    success: 'bg-emerald-50 hover:bg-emerald-100 text-emerald-600 hover:text-emerald-700',
  };

  const sizes: Record<ButtonSize, string> = {
    sm: 'p-1.5 text-xs',
    md: 'p-2 text-sm',
    lg: 'p-2.5 text-base',
  };

  return (
    <button
      ref={ref}
      type={type}
      aria-label={ariaLabel}
      title={tooltip || ariaLabel}
      disabled={disabled || loading}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : icon}
    </button>
  );
});

IconButton.displayName = 'IconButton';
