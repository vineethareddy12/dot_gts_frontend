'use client';

import React, { SelectHTMLAttributes, forwardRef, ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string | number;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  label?: string;
  options: SelectOption[];
  error?: string;
  helperText?: string;
  placeholder?: string;
  required?: boolean;
  containerClassName?: string;
  leftElement?: ReactNode;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(({
  label,
  options,
  error,
  helperText,
  placeholder = 'Select an option',
  required = false,
  className = '',
  containerClassName = '',
  disabled = false,
  id,
  leftElement,
  value,
  ...props
}, ref) => {
  const selectId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className={`w-full ${containerClassName}`}>
      {label && (
        <label 
          htmlFor={selectId}
          className="block text-xs font-bold uppercase tracking-wider text-brandText-secondary mb-1.5"
        >
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}

      <div className="relative flex items-center">
        {leftElement && (
          <div className="absolute left-3.5 flex items-center pointer-events-none text-slate-400">
            {leftElement}
          </div>
        )}

        <select
          ref={ref}
          id={selectId}
          disabled={disabled}
          value={value}
          className={`
            w-full rounded-xl bg-softblue-50/70 border text-xs sm:text-sm font-medium text-brandText-primary
            transition-all duration-200 appearance-none py-2.5
            focus:outline-none focus:ring-2 focus:ring-primary focus:bg-white
            disabled:bg-slate-100 disabled:cursor-not-allowed disabled:text-slate-400
            ${leftElement ? 'pl-10' : 'pl-3.5'}
            pr-10
            ${error ? 'border-rose-400 focus:ring-rose-400 bg-rose-50/20' : 'border-brandBorder hover:border-slate-300'}
            ${!value && value !== 0 ? 'text-slate-400' : 'text-brandText-primary'}
            ${className}
          `}
          {...props}
        >
          {placeholder && (
            <option value="" disabled className="text-slate-400">
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled} className="text-brandText-primary">
              {opt.label}
            </option>
          ))}
        </select>

        <div className="absolute right-3.5 flex items-center pointer-events-none text-slate-400">
          <ChevronDown className="w-4 h-4" />
        </div>
      </div>

      {error ? (
        <p className="text-[11px] text-rose-500 mt-1 font-medium animate-fade-in">{error}</p>
      ) : helperText ? (
        <p className="text-[11px] text-slate-400 mt-1">{helperText}</p>
      ) : null}
    </div>
  );
});

Select.displayName = 'Select';
