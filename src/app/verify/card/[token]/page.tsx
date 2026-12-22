'use client';

/**
 * CardVerificationPage
 * ─────────────────────────────────────────────────────────────────
 * Public Smartphone QR Verification & Digital Pass Issuance Portal
 * Company: GTS Info
 *
 * Displays the verified authentic badge and the original double-sided
 * digital ID card in the center with interactive 3D flip, unified
 * download (Front & Back together), and verified credentials audit.
 * ─────────────────────────────────────────────────────────────────
 */

import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { toPng } from 'html-to-image';
import { PDFDocument } from 'pdf-lib';
import {
  ShieldCheck,
  Clock,
  XCircle,
  Download,
  RotateCw,
  FileImage,
  FileText,
  Printer,
  Loader2,
  CheckCircle,
} from 'lucide-react';
import Logo from '@/components/common/Logo';
import { Skeleton, Button } from '@/components/ui';
import { DigitalIdCard } from '@/features/admin-portal/employees/components/DigitalIdCard';
import type { Employee } from '@/features/admin-portal/employees/services/employee.service';

interface VerificationResult {
  verified: boolean;
  status: 'ACTIVE' | 'SUPERSEDED' | 'REVOKED' | 'SUSPENDED' | 'INVALID';
  data?: {
    id?: string;
    fullName: string;
    email?: string;
    phone?: string;
    employeeCode: string;
    department: string;
    designation: string;
    employmentType?: string;
    location: string;
    bloodGroup?: string;
    emergencyContact?: string;
    joiningDate?: string;
    avatarUrl?: string;
    issuedAt: string;
    verificationToken?: string;
  };
  message?: string;
}

type ExportState = 'idle' | 'loading' | 'success' | 'error';

export default function CardVerificationPage() {
  const params = useParams();
  const token = params?.token as string;

  const [result, setResult] = useState<VerificationResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [face, setFace] = useState<'front' | 'back'>('front');
  const [isFlipping, setIsFlipping] = useState(false);

  // Export states
  const [downloadPngState, setDownloadPngState] = useState<ExportState>('idle');
  const [downloadPdfState, setDownloadPdfState] = useState<ExportState>('idle');
  const [printState, setPrintState]             = useState<ExportState>('idle');

  // Off-screen capture refs
  const exportFrontRef    = useRef<HTMLDivElement>(null);
  const exportBackRef     = useRef<HTMLDivElement>(null);
  const exportCombinedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!token) return;

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
    fetch(`${apiUrl}/verify/card/${token}`)
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data) {
          setResult(json.data);
        } else {
          setResult({
            verified: false,
            status: 'INVALID',
            message: 'Invalid digital ID card token.',
          });
        }
      })
      .catch(() => {
        setResult({
          verified: false,
          status: 'INVALID',
          message: 'Unable to connect to verification server.',
        });
      })
      .finally(() => setLoading(false));
  }, [token]);

  // Flip toggle
  const toggleFlip = () => {
    setIsFlipping(true);
    setFace((prev) => (prev === 'front' ? 'back' : 'front'));
    setTimeout(() => setIsFlipping(false), 450);
  };

  // Node rasterization helper
  const captureNode = async (
    el: HTMLElement | null,
    width = 350,
    height = 220
  ): Promise<string> => {
    if (!el) throw new Error('Target element not mounted');
    return toPng(el, {
      width,
      height,
      pixelRatio: 3,
      cacheBust: true,
      style: {
        margin: '0',
        padding: '0',
        transform: 'none',
      },
    });
  };

  // Convert API result to employee record
  const employeeRecord: Employee | null = result?.data
    ? {
        id: result.data.id || 'verified',
        employeeCode: result.data.employeeCode,
        fullName: result.data.fullName,
        email: result.data.email || '',
        phone: result.data.phone,
        department: result.data.department,
        designation: result.data.designation,
        employmentType: (result.data.employmentType as any) || 'Full-Time',
        location: result.data.location || 'Bengaluru Corporate Office',
        joiningDate: result.data.joiningDate || result.data.issuedAt,
        bloodGroup: result.data.bloodGroup,
        emergencyContact: result.data.emergencyContact,
        avatarUrl: result.data.avatarUrl,
        status: 'ACTIVE',
        idCardStatus: 'GENERATED',
        emailStatus: 'SENT',
        verificationToken: result.data.verificationToken || token,
        createdAt: result.data.issuedAt,
      }
    : null;

  const filePrefix = employeeRecord
    ? `GTS_Info_ID_${employeeRecord.employeeCode || 'PASS'}_${employeeRecord.fullName.replace(/\s+/g, '_')}`
    : 'GTS_Info_ID_Card';

  // ── Combined PNG Download (Front & Back Together) ─────────────
  const handleDownloadCombinedPng = async () => {
    if (downloadPngState === 'loading') return;
    setDownloadPngState('loading');
    try {
      const dataUrl = await captureNode(exportCombinedRef.current, 772, 268);
      triggerDownload(dataUrl, `${filePrefix}_Front_and_Back.png`);
      setDownloadPngState('success');
    } catch (err) {
      console.error('[Download PNG Error]', err);
      setDownloadPngState('error');
    } finally {
      setTimeout(() => setDownloadPngState('idle'), 2500);
    }
  };

  // ── 2-Page Vector PDF Download (Edge-to-Edge Full Bleed CR80) ─
  const handleDownloadPdf = async () => {
    if (downloadPdfState === 'loading') return;
    setDownloadPdfState('loading');
    try {
      const [frontPng, backPng] = await Promise.all([
        captureNode(exportFrontRef.current, 350, 220),
        captureNode(exportBackRef.current, 350, 220),
      ]);

      const pdf = await PDFDocument.create();
      const W_PT = 350;
      const H_PT = 220;

      const page1 = pdf.addPage([W_PT, H_PT]);
      page1.drawImage(await pdf.embedPng(frontPng), { x: 0, y: 0, width: W_PT, height: H_PT });

      const page2 = pdf.addPage([W_PT, H_PT]);
      page2.drawImage(await pdf.embedPng(backPng), { x: 0, y: 0, width: W_PT, height: H_PT });

      pdf.setTitle(`GTS Info Digital ID Card - ${employeeRecord?.fullName}`);
      pdf.setAuthor('GTS Info');
      pdf.setSubject(`Official Employee ID: ${employeeRecord?.employeeCode}`);

      const bytes = await pdf.save();
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      triggerDownload(url, `${filePrefix}_Full_Pass.pdf`);
      URL.revokeObjectURL(url);

      setDownloadPdfState('success');
    } catch (err) {
      console.error('[Download PDF Error]', err);
      setDownloadPdfState('error');
    } finally {
      setTimeout(() => setDownloadPdfState('idle'), 2500);
    }
  };

  // ── Print Layout ──────────────────────────────────────────────
  const handlePrint = async () => {
    if (printState === 'loading') return;
    setPrintState('loading');
    try {
      const [frontPng, backPng] = await Promise.all([
        captureNode(exportFrontRef.current),
        captureNode(exportBackRef.current),
      ]);

      const printWin = window.open('', '_blank', 'width=900,height=750');
      if (!printWin) throw new Error('Popup blocked');

      printWin.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8" />
            <title>GTS Info ID Card — ${employeeRecord?.fullName}</title>
            <style>
              @page { size: 85.6mm 54mm landscape; margin: 0; }
              @media print {
                html, body {
                  width: 85.6mm; height: 54mm; margin: 0; padding: 0;
                  -webkit-print-color-adjust: exact !important;
                  print-color-adjust: exact !important;
                }
                .card-sheet {
                  page-break-after: always;
                  width: 85.6mm; height: 54mm;
                  display: flex; align-items: center; justify-content: center;
                  overflow: hidden;
                }
                .card-sheet:last-child { page-break-after: auto; }
                img { width: 100%; height: 100%; object-fit: fill; display: block; }
              }
              body {
                font-family: system-ui, sans-serif;
                background: #f1f5f9; display: flex; flex-direction: column;
                align-items: center; gap: 20px; padding: 24px;
              }
              .preview-wrap {
                background: white; border-radius: 12px;
                box-shadow: 0 4px 20px rgba(0,0,0,0.1);
                overflow: hidden; width: 85.6mm; height: 54mm;
              }
            </style>
          </head>
          <body>
            <div class="card-sheet preview-wrap"><img src="${frontPng}" alt="Front" /></div>
            <div class="card-sheet preview-wrap"><img src="${backPng}" alt="Back" /></div>
          </body>
        </html>
      `);
      printWin.document.close();
      printWin.focus();
      setTimeout(() => printWin.print(), 500);
      setPrintState('success');
    } catch (err) {
      console.error('[Print Error]', err);
      setPrintState('error');
    } finally {
      setTimeout(() => setPrintState('idle'), 2500);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header Branding */}
        <div className="text-center space-y-2">
          <div className="inline-block bg-white p-3 rounded-2xl shadow-xs border border-brandBorder">
            <Logo asLink={false} size="md" />
          </div>
          <h1 className="text-2xl font-black text-brandText-primary tracking-tight">
            Official Credential Verification &amp; Digital Pass
          </h1>
          <p className="text-xs text-brandText-secondary">
            GTS Info Public Credential Verification &amp; Pass Issuance Portal
          </p>
        </div>

        {/* Loading Skeleton */}
        {loading ? (
          <div className="bg-white rounded-3xl shadow-xl border border-brandBorder/60 p-8 text-center space-y-4 max-w-md mx-auto">
            <Skeleton className="w-16 h-16 rounded-full mx-auto" />
            <Skeleton className="h-6 w-3/4 mx-auto" />
            <Skeleton className="h-4 w-1/2 mx-auto" />
          </div>
        ) : result?.status === 'ACTIVE' && employeeRecord ? (
          <div className="space-y-6">
            {/* Green Verified Banner */}
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-emerald-800 flex items-center justify-center gap-3 text-center max-w-xl mx-auto shadow-xs">
              <ShieldCheck className="w-8 h-8 text-emerald-600 shrink-0" />
              <div>
                <h3 className="text-sm font-black uppercase tracking-wider text-emerald-900 leading-tight">
                  Verified Authentic — Active Corporate Pass
                </h3>
                <p className="text-xs text-emerald-700 font-medium mt-0.5">
                  Official digital identification registered with GTS Info Human Resources central registry.
                </p>
              </div>
            </div>

            {/* ── CENTERED ORIGINAL DIGITAL ID CARD STAGE ── */}
            <div className="flex flex-col items-center justify-center py-6">
              {/* Face Toggle Pills */}
              <div
                className="flex items-center gap-1 mb-5 rounded-full p-1 border border-brandBorder bg-white shadow-xs"
              >
                <button
                  onClick={() => face !== 'front' && toggleFlip()}
                  className={`text-xs font-bold px-4 py-1.5 rounded-full transition-all duration-300 ${
                    face === 'front'
                      ? 'bg-primary text-white shadow-md'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Front Face
                </button>
                <button
                  onClick={toggleFlip}
                  title="Click to Flip Card (3D)"
                  className="w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all"
                >
                  <RotateCw className={`w-3.5 h-3.5 transition-transform duration-500 ${isFlipping ? 'rotate-180' : ''}`} />
                </button>
                <button
                  onClick={() => face !== 'back' && toggleFlip()}
                  className={`text-xs font-bold px-4 py-1.5 rounded-full transition-all duration-300 ${
                    face === 'back'
                      ? 'bg-primary text-white shadow-md'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Back Face
                </button>
              </div>

              {/* 3D Rotating Card (Centered) */}
              <div
                onClick={toggleFlip}
                className="cursor-pointer select-none"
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
                    <DigitalIdCard employee={employeeRecord} face="front" scale={1} />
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
                    <DigitalIdCard employee={employeeRecord} face="back" scale={1} />
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-slate-400 mt-3 flex items-center gap-1.5">
                <RotateCw className="w-3 h-3 text-cyan-500" />
                <span>Click card to inspect reverse side</span>
              </p>

              {/* ── UNIFIED DOWNLOAD BUTTONS (Both Sides Together) ── */}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 max-w-lg w-full px-4">
                {/* Download Both Sides as Combined PNG */}
                <button
                  onClick={handleDownloadCombinedPng}
                  disabled={downloadPngState === 'loading'}
                  className="flex-1 min-w-[150px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover transition-all shadow-md shadow-primary/20 disabled:opacity-50"
                >
                  {downloadPngState === 'loading' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : downloadPngState === 'success' ? (
                    <CheckCircle className="w-4 h-4" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  <span>Download ID Card (Front &amp; Back)</span>
                </button>

                {/* Download PDF */}
                <button
                  onClick={handleDownloadPdf}
                  disabled={downloadPdfState === 'loading'}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold hover:bg-emerald-600 hover:text-white transition-all shadow-xs disabled:opacity-50"
                  title="Download vector PDF containing both sides"
                >
                  {downloadPdfState === 'loading' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <FileText className="w-3.5 h-3.5" />
                  )}
                  <span>PDF</span>
                </button>

                {/* Print */}
                <button
                  onClick={handlePrint}
                  disabled={printState === 'loading'}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white text-slate-700 border border-brandBorder text-xs font-bold hover:bg-slate-100 transition-all shadow-xs disabled:opacity-50"
                  title="Print both sides formatted for ID card PVC printer"
                >
                  {printState === 'loading' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Printer className="w-3.5 h-3.5" />
                  )}
                  <span>Print</span>
                </button>
              </div>
            </div>

            {/* Employee Verified Credentials Summary (Card Version Removed) */}
            <div className="bg-white rounded-3xl shadow-xl border border-brandBorder/60 p-6 sm:p-8 max-w-lg mx-auto space-y-3">
              <div className="text-center pb-2 border-b border-slate-100">
                <h2 className="text-base font-black text-slate-900">{employeeRecord.fullName}</h2>
                <p className="text-xs text-slate-500">{employeeRecord.designation}</p>
                <span className="inline-block mt-1 font-mono text-xs font-bold text-primary bg-primary/10 px-3 py-0.5 rounded-full">
                  {employeeRecord.employeeCode}
                </span>
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {[
                  ['Department', employeeRecord.department],
                  ['Employment', employeeRecord.employmentType ?? 'Full-Time'],
                  ['Office Location', employeeRecord.location],
                  ['Blood Group', employeeRecord.bloodGroup ?? '—'],
                  ['Emergency Contact', employeeRecord.emergencyContact ?? '—'],
                  [
                    'Issued Date',
                    new Date(employeeRecord.createdAt || Date.now()).toLocaleDateString('en-GB', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    }),
                  ],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between py-2">
                    <span className="text-slate-500 font-medium">{label}</span>
                    <span className="font-bold text-slate-800 text-right">{value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : result?.status === 'SUPERSEDED' ? (
          <div className="bg-white rounded-3xl shadow-xl border border-brandBorder/60 p-8 text-center py-10 space-y-3 max-w-md mx-auto">
            <Clock className="w-12 h-12 text-sky-600 mx-auto" />
            <h3 className="text-base font-bold text-slate-800">Card Superseded</h3>
            <p className="text-xs text-slate-500">
              A newer version of this employee ID card was issued. This card is no longer valid.
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-3xl shadow-xl border border-brandBorder/60 p-8 text-center py-10 space-y-3 max-w-md mx-auto">
            <XCircle className="w-12 h-12 text-rose-600 mx-auto" />
            <h3 className="text-base font-bold text-rose-900">Invalid Credential</h3>
            <p className="text-xs text-slate-500">
              {result?.message || 'This credential could not be verified. It may be revoked, expired, or invalid.'}
            </p>
          </div>
        )}

        {/* Security Footer */}
        <p className="text-center text-[11px] text-slate-400">
          GTS Info &bull; Secured QR Identity Verification &amp; Pass Issuance Portal
        </p>
      </div>

      {/* ── Hidden Off-Screen Renderers for Crisp Vector & Combined Captures ── */}
      {employeeRecord && (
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
              boxSizing: 'border-box',
            }}
          >
            <div style={{ width: 350, height: 220, overflow: 'hidden', borderRadius: 14, flexShrink: 0 }}>
              <DigitalIdCard employee={employeeRecord} face="front" scale={1} />
            </div>
            <div style={{ width: 350, height: 220, overflow: 'hidden', borderRadius: 14, flexShrink: 0 }}>
              <DigitalIdCard employee={employeeRecord} face="back" scale={1} />
            </div>
          </div>

          {/* Separate pages for 2-page PDF (Fixed Exact 350×220 Full Bleed Dimensions) */}
          <div
            ref={exportFrontRef}
            style={{
              width: 350,
              height: 220,
              overflow: 'hidden',
              margin: 0,
              padding: 0,
              display: 'block',
              boxSizing: 'border-box',
            }}
          >
            <DigitalIdCard
              employee={employeeRecord}
              face="front"
              scale={1}
              style={{ borderRadius: 0, boxShadow: 'none' }}
            />
          </div>
          <div
            ref={exportBackRef}
            style={{
              width: 350,
              height: 220,
              overflow: 'hidden',
              margin: 0,
              padding: 0,
              display: 'block',
              boxSizing: 'border-box',
            }}
          >
            <DigitalIdCard
              employee={employeeRecord}
              face="back"
              scale={1}
              style={{ borderRadius: 0, boxShadow: 'none' }}
            />
          </div>
        </div>
      )}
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
