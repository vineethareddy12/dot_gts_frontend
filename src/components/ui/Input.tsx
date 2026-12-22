'use client';

import React, { 
  InputHTMLAttributes, 
  TextareaHTMLAttributes, 
  ReactNode, 
  forwardRef, 
  useState 
} from 'react';
import { Eye, EyeOff } from 'lucide-react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftElement?: ReactNode;
  rightElement?: ReactNode;
  required?: boolean;
  containerClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(({
  label,
  error,
  helperText,
  leftElement,
  rightElement,
  required = false,
  className = '',
  containerClassName = '',
  disabled = false,
  id,
  ...props
}, ref) => {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className={`w-full ${containerClassName}`}>
      {label && (
        <label 
          htmlFor={inputId}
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

        <input
          ref={ref}
          id={inputId}
          disabled={disabled}
          className={`
            w-full rounded-xl bg-softblue-50/70 border text-xs sm:text-sm font-medium text-brandText-primary
            transition-all duration-200 placeholder:text-slate-400
            focus:outline-none focus:ring-2 focus:ring-primary focus:bg-white
            disabled:bg-slate-100 disabled:cursor-not-allowed disabled:text-slate-400
            ${leftElement ? 'pl-10' : 'pl-3.5'}
            ${rightElement ? 'pr-10' : 'pr-3.5'}
            py-2.5
            ${error ? 'border-rose-400 focus:ring-rose-400 bg-rose-50/20' : 'border-brandBorder hover:border-slate-300'}
            ${className}
          `}
          {...props}
        />

        {rightElement && (
          <div className="absolute right-3.5 flex items-center text-slate-400">
            {rightElement}
          </div>
        )}
      </div>

      {error ? (
        <p className="text-[11px] text-rose-500 mt-1 font-medium animate-fade-in">{error}</p>
      ) : helperText ? (
        <p className="text-[11px] text-slate-400 mt-1">{helperText}</p>
      ) : null}
    </div>
  );
});

Input.displayName = 'Input';

export interface PasswordInputProps extends Omit<InputProps, 'type' | 'rightElement'> {}

export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(({
  ...props
}, ref) => {
  const [show, setShow] = useState(false);

  return (
    <Input
      ref={ref}
      type={show ? 'text' : 'password'}
      rightElement={
        <button
          type="button"
          onClick={() => setShow(!show)}
          aria-label={show ? 'Hide password' : 'Show password'}
          className="p-1 text-slate-400 hover:text-brandText-primary transition-colors focus:outline-none"
        >
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      }
      {...props}
    />
  );
});

PasswordInput.displayName = 'PasswordInput';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
  required?: boolean;
  containerClassName?: string;
  showCount?: boolean;
  maxLength?: number;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(({
  label,
  error,
  helperText,
  required = false,
  className = '',
  containerClassName = '',
  disabled = false,
  id,
  showCount = false,
  maxLength,
  value,
  ...props
}, ref) => {
  const textareaId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
  const currentLength = typeof value === 'string' ? value.length : 0;

  return (
    <div className={`w-full ${containerClassName}`}>
      <div className="flex items-center justify-between mb-1.5">
        {label && (
          <label 
            htmlFor={textareaId}
            className="block text-xs font-bold uppercase tracking-wider text-brandText-secondary"
          >
            {label} {required && <span className="text-rose-500">*</span>}
          </label>
        )}
        {showCount && maxLength && (
          <span className="text-[10px] text-slate-400">
            {currentLength} / {maxLength}
          </span>
        )}
      </div>

      <textarea
        ref={ref}
        id={textareaId}
        disabled={disabled}
        maxLength={maxLength}
        value={value}
        className={`
          w-full rounded-xl bg-softblue-50/70 border text-xs sm:text-sm font-medium text-brandText-primary
          transition-all duration-200 placeholder:text-slate-400 p-3.5
          focus:outline-none focus:ring-2 focus:ring-primary focus:bg-white
          disabled:bg-slate-100 disabled:cursor-not-allowed disabled:text-slate-400
          ${error ? 'border-rose-400 focus:ring-rose-400 bg-rose-50/20' : 'border-brandBorder hover:border-slate-300'}
          ${className}
        `}
        {...props}
      />

      {error ? (
        <p className="text-[11px] text-rose-500 mt-1 font-medium animate-fade-in">{error}</p>
      ) : helperText ? (
        <p className="text-[11px] text-slate-400 mt-1">{helperText}</p>
      ) : null}
    </div>
  );
});

Textarea.displayName = 'Textarea';
