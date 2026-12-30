'use client';

/**
 * IdCardModal.tsx
 * ─────────────────────────────────────────────────────────────────
 * Official GTS Info Digital ID Pass Preview & Unified Export Suite
 *
 * Designed to fit standard laptop/desktop viewports without
 * vertical cut-offs or overlapping buttons.
 *
 * Capabilities:
 *  • Interactive 3D Card Flip (Front ↔ Back)
 *  • Unified HD PNG Export (Front & Back TOGETHER on a single image)
 *  • 2-Page Vector PDF Export (CR80 standard)
 *  • CR80 Card-Accurate Print Layout
 *  • Direct Email Dispatch to Employee
 * ─────────────────────────────────────────────────────────────────
 */

import React, { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { PDFDocument } from 'pdf-lib';
import {
  X,
  Download,
  Mail,
  Printer,
  RotateCw,
  CheckCircle,
  Loader2,
  CreditCard,
  ExternalLink,
  ShieldCheck,
  FileImage,
  FileText,
  Sparkles,
  Info,
} from 'lucide-react';
import { DigitalIdCard } from './DigitalIdCard';
import { Button } from '@/components/ui';
import type { Employee } from '../services/employee.service';

interface IdCardModalProps {
  employee: Employee | null;
  onClose: () => void;
  onSendEmail?: (emp: Employee) => Promise<void>;
  onGenerateCard?: (emp: Employee) => Promise<void>;
}

type ExportState = 'idle' | 'loading' | 'success' | 'error';

export function IdCardModal({
  employee,
  onClose,
  onSendEmail,
  onGenerateCard,
}: IdCardModalProps) {
  const [face, setFace] = useState<'front' | 'back'>('front');
  const [isFlipping, setIsFlipping] = useState(false);

  // Export action states
  const [combinedPngState, setCombinedPngState] = useState<ExportState>('idle');
  const [pdfState, setPdfState]                 = useState<ExportState>('idle');
  const [printState, setPrintState]             = useState<ExportState>('idle');
  const [emailState, setEmailState]             = useState<ExportState>('idle');
  const [generateState, setGenerateState]       = useState<ExportState>('idle');

  // Dedicated off-screen DOM refs for crisp rasterization
  const exportFrontRef    = useRef<HTMLDivElement>(null);
  const exportBackRef     = useRef<HTMLDivElement>(null);
  const exportCombinedRef = useRef<HTMLDivElement>(null);

  if (!employee) return null;

  const employeeCode = employee.employeeCode || 'PENDING';
  const filePrefix = `GTS_Info_ID_${employeeCode}_${employee.fullName.replace(/\s+/g, '_')}`;

  // ── 3D Card Flip Handler ──────────────────────────────────────
  const toggleFlip = () => {
    setIsFlipping(true);
    setFace((prev) => (prev === 'front' ? 'back' : 'front'));
    setTimeout(() => setIsFlipping(false), 450);
  };

  const captureNode = async (
    element: HTMLElement | null,
    width = 350,
    height = 220
  ): Promise<string> => {
    if (!element) throw new Error('Target card element is not available');
    return toPng(element, {
      width,
      height,
      canvasWidth: width * 3,
      canvasHeight: height * 3,
      pixelRatio: 3,
      cacheBust: true,
    });
  };

  // ── Combined Front & Back PNG Export (Downloaded Together) ───
  const handleDownloadCombinedPng = async () => {
    if (combinedPngState === 'loading') return;
    setCombinedPngState('loading');
    try {
      const dataUrl = await captureNode(exportCombinedRef.current, 748, 268);
      triggerDownload(dataUrl, `${filePrefix}_Front_and_Back.png`);
      setCombinedPngState('success');
    } catch (err) {
      console.error('[Combined PNG Export Error]', err);
      setCombinedPngState('error');
    } finally {
      setTimeout(() => setCombinedPngState('idle'), 2500);
    }
  };

  // ── Multi-Page CR80 Vector PDF Export (Both Sides Together) ──
  const handleDownloadPdf = async () => {
    if (pdfState === 'loading') return;
    setPdfState('loading');
    try {
      const [frontPng, backPng] = await Promise.all([
        captureNode(exportFrontRef.current, 350, 220),
        captureNode(exportBackRef.current, 350, 220),
      ]);

      const pdf = await PDFDocument.create();
      const W_PT = 350;
      const H_PT = 220;

      // Page 1: Front
      const page1 = pdf.addPage([W_PT, H_PT]);
      const img1 = await pdf.embedPng(frontPng);
      page1.drawImage(img1, { x: 0, y: 0, width: W_PT, height: H_PT });

      // Page 2: Back
      const page2 = pdf.addPage([W_PT, H_PT]);
      const img2 = await pdf.embedPng(backPng);
      page2.drawImage(img2, { x: 0, y: 0, width: W_PT, height: H_PT });

      pdf.setTitle(`GTS Info Digital ID Card - ${employee.fullName}`);
      pdf.setAuthor('GTS Info');
      pdf.setSubject(`Official Employee ID: ${employeeCode}`);

      const bytes = await pdf.save();
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      triggerDownload(url, `${filePrefix}_Full_Pass.pdf`);
      URL.revokeObjectURL(url);

      setPdfState('success');
    } catch (err) {
      console.error('[PDF Export Error]', err);
      setPdfState('error');
    } finally {
      setTimeout(() => setPdfState('idle'), 2500);
    }
  };

  // ── Browser Print Window (Both Sides) ─────────────────────────
  const handlePrint = async () => {
    if (printState === 'loading') return;
    setPrintState('loading');
    try {
      const [frontPng, backPng] = await Promise.all([
        captureNode(exportFrontRef.current),
        captureNode(exportBackRef.current),
      ]);

      const printWin = window.open('', '_blank', 'width=900,height=750');
      if (!printWin) {
        throw new Error('Print popup was blocked by browser. Please enable popups.');
      }

      printWin.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8" />
            <title>GTS Info ID Card — ${employee.fullName}</title>
            <style>
              @page {
                size: 85.6mm 54mm landscape;
                margin: 0;
              }
              @media print {
                html, body {
                  width: 85.6mm;
                  height: 54mm;
                  margin: 0;
                  padding: 0;
                  -webkit-print-color-adjust: exact !important;
                  print-color-adjust: exact !important;
                }
                .card-sheet {
                  page-break-after: always;
                  width: 85.6mm;
                  height: 54mm;
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  overflow: hidden;
                }
                .card-sheet:last-child {
                  page-break-after: auto;
                }
                img {
                  width: 100%;
                  height: 100%;
                  object-fit: fill;
                  display: block;
                }
              }
              body {
                font-family: system-ui, sans-serif;
                background: #f1f5f9;
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 20px;
                padding: 24px;
              }
              .preview-wrap {
                background: white;
                border-radius: 12px;
                box-shadow: 0 4px 20px rgba(0,0,0,0.1);
                overflow: hidden;
                width: 85.6mm;
                height: 54mm;
              }
            </style>
          </head>
          <body>
            <div class="card-sheet preview-wrap">
              <img src="${frontPng}" alt="Front Face" />
            </div>
            <div class="card-sheet preview-wrap">
              <img src="${backPng}" alt="Back Face" />
            </div>
          </body>
        </html>
      `);
      printWin.document.close();
      printWin.focus();
      setTimeout(() => {
        printWin.print();
      }, 500);

      setPrintState('success');
    } catch (err) {
      console.error('[Print Error]', err);
      setPrintState('error');
    } finally {
      setTimeout(() => setPrintState('idle'), 2500);
    }
  };

  // ── Dispatch Email Trigger ────────────────────────────────────
  const handleEmailDispatch = async () => {
    if (!onSendEmail || emailState === 'loading') return;
    setEmailState('loading');
    try {
      await onSendEmail(employee);
      setEmailState('success');
    } catch {
      setEmailState('error');
    } finally {
      setTimeout(() => setEmailState('idle'), 3000);
    }
  };

  // ── Instant Card Generation Trigger ───────────────────────────
  const handleGenerateCard = async () => {
    if (!onGenerateCard || generateState === 'loading') return;
    setGenerateState('loading');
    try {
      await onGenerateCard(employee);
      setGenerateState('success');
    } catch {
      setGenerateState('error');
    } finally {
      setTimeout(() => setGenerateState('idle'), 2500);
    }
  };

  const verificationUrl = employee.verificationToken
    ? `${typeof window !== 'undefined' ? window.location.origin : 'https://gts.tech'}/verify/card/${employee.verificationToken}`
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      style={{ background: 'rgba(7, 27, 54, 0.45)', backdropFilter: 'blur(3px)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col my-auto animate-scale-in"
        style={{ maxHeight: '92vh' }}
      >
        {/* ── Modal Header ── */}
        <div
          className="flex items-center justify-between px-5 py-3 border-b border-white/10 shrink-0"
          style={{ background: 'linear-gradient(135deg, #071B36 0%, #0B3D70 100%)' }}
        >
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: 'rgba(8, 120, 232, 0.25)', border: '1px solid rgba(8, 120, 232, 0.4)' }}
            >
              <CreditCard className="w-4 h-4 text-primary" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-bold text-white tracking-wide">GTS Info Digital ID Pass</h3>
                <span
                  className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full ${
                    employee.idCardStatus === 'GENERATED'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  }`}
                >
                  {employee.idCardStatus === 'GENERATED' ? 'Active & Issued' : 'Not Issued'}
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                {employee.fullName} &bull; <span className="font-mono text-cyan-300">{employeeCode}</span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ── Scrollable Body ── */}
        <div className="flex-1 overflow-y-auto">
          {/* Card Presentation Stage (Clean Matte Studio Canvas) */}
          <div
            className="py-4 px-4 flex flex-col items-center justify-center relative select-none shrink-0"
            style={{
              background: 'linear-gradient(180deg, #071B36 0%, #040F1E 100%)',
            }}
          >
            {/* Face Switcher Controls */}
            <div
              className="flex items-center gap-1 mb-3 rounded-full p-0.5 border border-white/10"
              style={{ background: 'rgba(255, 255, 255, 0.08)', backdropFilter: 'blur(8px)' }}
            >
              <button
                onClick={() => face !== 'front' && toggleFlip()}
                className={`text-[11px] font-bold px-3.5 py-1 rounded-full transition-all duration-300 ${
                  face === 'front'
                    ? 'bg-primary text-white shadow-md shadow-primary/40'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Front Face
              </button>
              <button
                onClick={toggleFlip}
                title="Click to Flip Card (3D)"
                className="w-6 h-6 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-all"
              >
                <RotateCw className={`w-3 h-3 transition-transform duration-500 ${isFlipping ? 'rotate-180' : ''}`} />
              </button>
              <button
                onClick={() => face !== 'back' && toggleFlip()}
                className={`text-[11px] font-bold px-3.5 py-1 rounded-full transition-all duration-300 ${
                  face === 'back'
                    ? 'bg-primary text-white shadow-md shadow-primary/40'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Back Face
              </button>
            </div>

            {/* ── 3D Rotating Card Container (350px × 220px) ── */}
            <div
              onClick={toggleFlip}
              className="cursor-pointer group"
              style={{ perspective: '1200px' }}
              title="Click card to flip"
            >
              <div
                style={{
                  width: 350,
                  height: 220,
                  position: 'relative',
                  transformStyle: 'preserve-3d',
                  transition: 'transform 0.5s cubic-bezier(0.4, 0.2, 0.2, 1)',
                  transform: face === 'back' ? 'rotateY(180deg)' : 'rotateY(0deg)',
                }}
              >
                {/* Front Side */}
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                  }}
                >
                  <DigitalIdCard employee={employee} face="front" scale={1} />
                </div>

                {/* Back Side */}
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg)',
                  }}
                >
                  <DigitalIdCard employee={employee} face="back" scale={1} />
                </div>
              </div>
            </div>

            {/* Quick Links Row */}
            <div className="flex items-center justify-between w-full max-w-[350px] mt-2.5 text-[10px] text-slate-400">
              <span className="flex items-center gap-1">
                <RotateCw className="w-2.5 h-2.5 text-cyan-400" />
                <span>Click card to flip</span>
              </span>

              {verificationUrl && (
                <a
                  href={verificationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-emerald-400 hover:text-emerald-300 transition-colors"
                >
                  <ShieldCheck className="w-3 h-3" />
                  <span>Verify Record</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              )}
            </div>
          </div>

          {/* ── Action Panel (No Overlap, Clean Spacing) ── */}
          <div className="p-4 bg-white space-y-3.5">
            {/* Unissued Alert (if applicable) */}
            {employee.idCardStatus !== 'GENERATED' && onGenerateCard && (
              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-2 text-amber-900">
                <div className="flex items-center gap-2">
                  <Info className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <p className="text-[11px] font-medium">Digital ID card has not been officially generated yet.</p>
                </div>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={handleGenerateCard}
                  disabled={generateState === 'loading'}
                  leftIcon={generateState === 'loading' ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                >
                  {generateState === 'loading' ? 'Issuing...' : 'Issue ID'}
                </Button>
              </div>
            )}

            {/* Compact Profile Synopsis */}
            <div className="px-3 py-2 rounded-xl bg-slate-50 border border-brandBorder flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-7 h-7 rounded-lg overflow-hidden flex items-center justify-center font-bold text-xs text-primary shrink-0"
                  style={{ background: 'rgba(8, 120, 232, 0.1)' }}
                >
                  {employee.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={employee.avatarUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    employee.fullName.charAt(0).toUpperCase()
                  )}
                </div>
                <div className="min-w-0 truncate">
                  <span className="font-bold text-brandText-primary">{employee.fullName}</span>
                  <span className="text-[11px] text-slate-500 ml-1.5">&bull; {employee.designation}</span>
                </div>
              </div>
              <span className="font-mono text-[11px] font-bold text-primary shrink-0 bg-primary/10 px-2 py-0.5 rounded">
                {employeeCode}
              </span>
            </div>

            {/* Unified Download Actions (Both Sides Together) */}
            <div>
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                Download &amp; Print (Both Sides Together)
              </div>

              <div className="grid grid-cols-3 gap-2">
                {/* Download Combined HD Image (Front + Back) */}
                <button
                  onClick={handleDownloadCombinedPng}
                  disabled={combinedPngState === 'loading'}
                  className={`
                    flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border text-xs font-bold
                    transition-all duration-200 focus:outline-none
                    ${
                      combinedPngState === 'success'
                        ? 'bg-emerald-500 text-white border-emerald-500'
                        : combinedPngState === 'error'
                        ? 'bg-rose-50 text-rose-600 border-rose-300'
                        : 'bg-primary text-white border-primary hover:bg-primary-hover shadow-xs'
                    }
                  `}
                >
                  {combinedPngState === 'loading' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-current" />
                  ) : combinedPngState === 'success' ? (
                    <CheckCircle className="w-3.5 h-3.5 text-current" />
                  ) : (
                    <Download className="w-3.5 h-3.5 text-current" />
                  )}
                  <span className="truncate">Download PNG</span>
                </button>

                {/* Download 2-Page Vector PDF */}
                <button
                  onClick={handleDownloadPdf}
                  disabled={pdfState === 'loading'}
                  className={`
                    flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border text-xs font-bold
                    transition-all duration-200 focus:outline-none
                    ${
                      pdfState === 'success'
                        ? 'bg-emerald-500 text-white border-emerald-500'
                        : pdfState === 'error'
                        ? 'bg-rose-50 text-rose-600 border-rose-300'
                        : 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-600 hover:text-white shadow-xs'
                    }
                  `}
                >
                  {pdfState === 'loading' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-current" />
                  ) : pdfState === 'success' ? (
                    <CheckCircle className="w-3.5 h-3.5 text-current" />
                  ) : (
                    <FileText className="w-3.5 h-3.5 text-current" />
                  )}
                  <span className="truncate">Download PDF</span>
                </button>

                {/* Print Layout */}
                <button
                  onClick={handlePrint}
                  disabled={printState === 'loading'}
                  className={`
                    flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border text-xs font-bold
                    transition-all duration-200 focus:outline-none
                    ${
                      printState === 'success'
                        ? 'bg-emerald-500 text-white border-emerald-500'
                        : printState === 'error'
                        ? 'bg-rose-50 text-rose-600 border-rose-300'
                        : 'bg-slate-100 text-slate-800 border-slate-300 hover:bg-slate-800 hover:text-white shadow-xs'
                    }
                  `}
                >
                  {printState === 'loading' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-current" />
                  ) : printState === 'success' ? (
                    <CheckCircle className="w-3.5 h-3.5 text-current" />
                  ) : (
                    <Printer className="w-3.5 h-3.5 text-current" />
                  )}
                  <span className="truncate">Print Pass</span>
                </button>
              </div>
            </div>

            {/* Email Dispatch Row */}
            <div className="p-2.5 rounded-xl border border-sky-200 bg-sky-50/70 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <Mail className="w-4 h-4 text-sky-600 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-sky-950 truncate">Email to {employee.email}</p>
                </div>
              </div>

              <Button
                size="sm"
                variant="primary"
                onClick={handleEmailDispatch}
                disabled={emailState === 'loading' || !onSendEmail}
                leftIcon={
                  emailState === 'loading' ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : emailState === 'success' ? (
                    <CheckCircle className="w-3 h-3" />
                  ) : (
                    <Mail className="w-3 h-3" />
                  )
                }
              >
                {emailState === 'loading'
                  ? 'Sending...'
                  : emailState === 'success'
                  ? 'Accepted!'
                  : employee.emailStatus === 'SENT'
                  ? 'Resend'
                  : 'Send Email'}
              </Button>
            </div>
          </div>
        </div>

        {/* ── Modal Footer (Slim) ── */}
        <div className="px-5 py-2.5 border-t border-brandBorder bg-slate-50 flex items-center justify-between shrink-0">
          <div className="text-[10px] text-slate-500">
            Company: <span className="font-semibold text-slate-700">GTS Info</span> &bull; Format: <span className="font-semibold text-slate-700">ISO/IEC 7810 ID-1 CR80</span>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>

      {/* ── Hidden Off-Screen Renderers for Crisp Captures ── */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          opacity: 0,
          pointerEvents: 'none',
          zIndex: -9999,
          width: 'max-content',
        }}
      >
        {/* Combined Front & Back together on a single canvas */}
        <div
          ref={exportCombinedRef}
          style={{
            display: 'inline-flex',
            flexDirection: 'row',
            gap: 24,
            padding: 24,
            background: '#040F1E',
            borderRadius: 20,
            alignItems: 'center',
            justifyContent: 'center',
            width: 'max-content',
          }}
        >
          <div style={{ width: 350, height: 220, overflow: 'hidden', borderRadius: 14 }}>
            <DigitalIdCard employee={employee} face="front" scale={1} />
          </div>
          <div style={{ width: 350, height: 220, overflow: 'hidden', borderRadius: 14 }}>
            <DigitalIdCard employee={employee} face="back" scale={1} />
          </div>
        </div>

        {/* Separate pages for 2-page PDF (Fixed Exact 350×220 Dimensions) */}
        <div
          ref={exportFrontRef}
          style={{
            width: 350,
            height: 220,
            overflow: 'hidden',
            borderRadius: 14,
            display: 'inline-block',
            marginTop: 20,
          }}
        >
          <DigitalIdCard employee={employee} face="front" scale={1} />
        </div>
        <div
          ref={exportBackRef}
          style={{
            width: 350,
            height: 220,
            overflow: 'hidden',
            borderRadius: 14,
            display: 'inline-block',
            marginTop: 20,
          }}
        >
          <DigitalIdCard employee={employee} face="back" scale={1} />
        </div>
      </div>
    </div>
  );
}

function triggerDownload(href: string, filename: string) {
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export default IdCardModal;
