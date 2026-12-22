'use client';

import React, { useState, useRef, ChangeEvent, DragEvent } from 'react';
import { UploadCloud, FileText, Image as ImageIcon, X, Eye } from 'lucide-react';
import { Button } from './Button';
import { Modal } from './Modal';

export interface FileUploadProps {
  label?: string;
  helperText?: string;
  accept?: string;
  maxSizeBytes?: number;
  onFileSelect: (file: File) => void;
  selectedFile?: File | null;
  onClear?: () => void;
  error?: string;
  className?: string;
}

export function FileUpload({
  label,
  helperText = 'PDF, JPG, PNG or XLSX up to 5MB',
  accept,
  maxSizeBytes = 5 * 1024 * 1024, // 5MB
  onFileSelect,
  selectedFile,
  onClear,
  error,
  className = '',
}: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateAndHandle = (file: File) => {
    setLocalError(null);
    if (file.size > maxSizeBytes) {
      setLocalError(`File exceeds maximum size of ${(maxSizeBytes / (1024 * 1024)).toFixed(0)}MB.`);
      return;
    }
    onFileSelect(file);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndHandle(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      validateAndHandle(e.target.files[0]);
    }
  };

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label className="block text-xs font-bold uppercase tracking-wider text-brandText-secondary mb-1.5">
          {label}
        </label>
      )}

      {selectedFile ? (
        <div className="flex items-center justify-between p-3.5 bg-softblue-50/70 border border-brandBorder rounded-2xl animate-fade-in">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white border border-brandBorder flex items-center justify-center text-primary shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-brandText-primary truncate">
                {selectedFile.name}
              </p>
              <p className="text-[11px] text-slate-400">
                {(selectedFile.size / 1024).toFixed(1)} KB
              </p>
            </div>
          </div>
          {onClear && (
            <button
              type="button"
              onClick={onClear}
              className="p-1.5 text-slate-400 hover:text-rose-500 transition-colors rounded-lg"
              aria-label="Remove selected file"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      ) : (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`
            border-2 border-dashed rounded-3xl p-6 text-center cursor-pointer transition-all duration-200 select-none
            ${isDragging 
              ? 'border-primary bg-softblue-50/80 scale-[1.01]' 
              : 'border-slate-300 hover:border-primary hover:bg-slate-50/60'
            }
            ${error || localError ? 'border-rose-400 bg-rose-50/20' : ''}
          `}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept={accept}
            onChange={handleChange}
            className="hidden"
          />
          <div className="w-12 h-12 rounded-2xl bg-softblue-100 flex items-center justify-center text-primary mx-auto mb-3">
            <UploadCloud className="w-6 h-6" />
          </div>
          <p className="text-xs sm:text-sm font-bold text-brandText-primary">
            Click to upload or drag & drop
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            {helperText}
          </p>
        </div>
      )}

      {(error || localError) && (
        <p className="text-[11px] text-rose-500 mt-1.5 font-medium animate-fade-in">
          {error || localError}
        </p>
      )}
    </div>
  );
}

export interface ImageUploadProps {
  label?: string;
  previewUrl?: string | null;
  onImageSelect: (file: File) => void;
  onClear?: () => void;
  error?: string;
  className?: string;
}

export function ImageUpload({
  label,
  previewUrl,
  onImageSelect,
  onClear,
  error,
  className = '',
}: ImageUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onImageSelect(e.target.files[0]);
    }
  };

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label className="block text-xs font-bold uppercase tracking-wider text-brandText-secondary mb-1.5">
          {label}
        </label>
      )}

      <div className="flex items-center gap-4">
        <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border-2 border-brandBorder overflow-hidden bg-slate-100 shrink-0 shadow-subtle flex items-center justify-center">
          {previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
          ) : (
            <ImageIcon className="w-8 h-8 text-slate-300" />
          )}
        </div>

        <div className="flex flex-col gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleChange}
            className="hidden"
          />
          <Button
            size="sm"
            variant="secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            Select Photograph
          </Button>
          {previewUrl && onClear && (
            <Button size="sm" variant="ghost" onClick={onClear} className="text-rose-500 hover:text-rose-600">
              Remove
            </Button>
          )}
          <span className="text-[10px] text-slate-400">
            JPG, PNG or WebP up to 5MB
          </span>
        </div>
      </div>

      {error && <p className="text-[11px] text-rose-500 mt-1 font-medium">{error}</p>}
    </div>
  );
}

export interface FilePreviewProps {
  open: boolean;
  onClose: () => void;
  title: string;
  fileUrl: string;
  fileType?: 'pdf' | 'image';
}

export function FilePreview({
  open,
  onClose,
  title,
  fileUrl,
  fileType = 'pdf',
}: FilePreviewProps) {
  return (
    <Modal open={open} onClose={onClose} size="xl" title={title}>
      <div className="w-full h-[70vh] bg-slate-100 rounded-2xl overflow-hidden flex items-center justify-center">
        {fileType === 'pdf' ? (
          <iframe
            src={fileUrl}
            title={title}
            className="w-full h-full border-none"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={fileUrl} alt={title} className="max-w-full max-h-full object-contain" />
        )}
      </div>
    </Modal>
  );
}
