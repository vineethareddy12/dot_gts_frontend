'use client';

import React, { InputHTMLAttributes, forwardRef, ReactNode } from 'react';
import { Check } from 'lucide-react';

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: ReactNode;
  description?: string;
  error?: string;
  containerClassName?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(({
  label,
  description,
  error,
  className = '',
  containerClassName = '',
  disabled = false,
  checked,
  id,
  ...props
}, ref) => {
  const checkboxId = id || (typeof label === 'string' ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className={`flex flex-col ${containerClassName}`}>
      <label 
        htmlFor={checkboxId}
        className={`flex items-start gap-2.5 select-none ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
      >
        <div className="relative flex items-center justify-center mt-0.5">
          <input
            ref={ref}
            id={checkboxId}
            type="checkbox"
            disabled={disabled}
            checked={checked}
            className="sr-only peer"
            {...props}
          />
          <div className={`
            w-4 h-4 rounded-md border transition-all duration-150 flex items-center justify-center
            peer-focus-visible:ring-2 peer-focus-visible:ring-primary peer-focus-visible:ring-offset-1
            ${checked 
              ? 'bg-primary border-primary text-white' 
              : 'bg-white border-slate-300 hover:border-slate-400'
            }
            ${error ? 'border-rose-400' : ''}
            ${className}
          `}>
            {checked && <Check className="w-3 h-3 stroke-[3]" />}
          </div>
        </div>

        {(label || description) && (
          <div className="flex flex-col">
            {label && (
              <span className="text-xs sm:text-sm font-medium text-brandText-primary leading-tight">
                {label}
              </span>
            )}
            {description && (
              <span className="text-[11px] text-slate-400 mt-0.5 leading-normal">
                {description}
              </span>
            )}
          </div>
        )}
      </label>

      {error && <p className="text-[11px] text-rose-500 mt-1 font-medium">{error}</p>}
    </div>
  );
});

Checkbox.displayName = 'Checkbox';

export interface SwitchProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: ReactNode;
  description?: string;
  containerClassName?: string;
}

export const Switch = forwardRef<HTMLInputElement, SwitchProps>(({
  label,
  description,
  className = '',
  containerClassName = '',
  disabled = false,
  checked,
  id,
  ...props
}, ref) => {
  const switchId = id || (typeof label === 'string' ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className={`flex flex-col ${containerClassName}`}>
      <label 
        htmlFor={switchId}
        className={`flex items-center justify-between gap-3 select-none ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
      >
        {(label || description) && (
          <div className="flex flex-col pr-2">
            {label && (
              <span className="text-xs sm:text-sm font-semibold text-brandText-primary">
                {label}
              </span>
            )}
            {description && (
              <span className="text-[11px] text-slate-400 leading-normal">
                {description}
              </span>
            )}
          </div>
        )}

        <div className="relative inline-flex items-center shrink-0">
          <input
            ref={ref}
            id={switchId}
            type="checkbox"
            disabled={disabled}
            checked={checked}
            className="sr-only peer"
            {...props}
          />
          <div className={`
            w-10 h-5 bg-slate-200 peer-focus-visible:ring-2 peer-focus-visible:ring-primary rounded-full peer 
            peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] 
            after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border 
            after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary transition-colors
            ${className}
          `} />
        </div>
      </label>
    </div>
  );
});

Switch.displayName = 'Switch';
