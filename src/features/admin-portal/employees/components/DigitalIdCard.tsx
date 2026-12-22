'use client';

/**
 * DigitalIdCard.tsx
 * ─────────────────────────────────────────────────────────────────
 * Official Double-Sided Digital Corporate ID Card
 * Company: GTS Info
 *
 * Front  → Official GTS Info Logo, portrait photo, full name,
 *           designation, permanent ID badge, department, date, QR code,
 *           clean email pill. (Zero clumsy grid textures)
 * Back   → Full office location address, blood group, emergency contact,
 *           security QR, official company return disclaimer.
 *           (Stacked ONE BY ONE vertically, no corporate code)
 *
 * Standard ISO/IEC 7810 ID-1 (CR80) aspect ratio: 350px × 220px
 * ─────────────────────────────────────────────────────────────────
 */

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import officialLogoImg from '@/assets/branding/GTS_Software_Services_Logo_Transparent.png';
import type { Employee } from '../services/employee.service';

const PALETTE = {
  navyDark:   '#040F1E',
  navy900:    '#071B36',
  navy800:    '#0A2D5E',
  navy700:    '#0B3D70',
  blue:       '#0878E8',
  cyan:       '#00A6D6',
  cyanLight:  '#E0F7FC',
  white:      '#FFFFFF',
} as const;

// CR80 card standard: 350px × 220px
const BASE_W = 350;
const BASE_H = 220;

export interface DigitalIdCardProps {
  employee: Employee;
  face?: 'front' | 'back';
  id?: string;
  scale?: number;
  className?: string;
  style?: React.CSSProperties;
}

function fmtDate(dateStr?: string): string {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

export function DigitalIdCard({
  employee,
  face = 'front',
  id,
  scale = 1,
  className = '',
  style = {},
}: DigitalIdCardProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  const sc = (v: number) => v * scale;
  const W = sc(BASE_W);
  const H = sc(BASE_H);

  const verificationUrl = employee.verificationToken
    ? `${typeof window !== 'undefined' ? window.location.origin : 'https://gts.tech'}/verify/card/${employee.verificationToken}`
    : `https://gts.tech/verify`;

  useEffect(() => {
    let isMounted = true;
    QRCode.toDataURL(verificationUrl, {
      width: sc(70),
      margin: 0,
      color: {
        dark: '#071B36',
        light: '#FFFFFF00',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (isMounted) setQrDataUrl(url);
      })
      .catch(() => {
        if (isMounted) setQrDataUrl('');
      });

    return () => {
      isMounted = false;
    };
  }, [verificationUrl, scale]);

  // Full official office location
  const fullOfficeLocation = employee.location && employee.location.toLowerCase().includes('mahalakshmipuram')
    ? employee.location
    : employee.location
    ? `${employee.location}, Mahalakshmipuram, Bengaluru – 560086, Karnataka, India`
    : 'Mahalakshmipuram, Bengaluru – 560086, Karnataka, India';

  // ═══════════════════════════════════════════════════════════════
  // FRONT FACE (Smooth Executive Gradient — Zero Clumsy Grid)
  // ═══════════════════════════════════════════════════════════════
  if (face === 'front') {
    return (
      <div
        id={id}
        className={className}
        style={{
          width: W,
          height: H,
          borderRadius: sc(14),
          position: 'relative',
          overflow: 'hidden',
          fontFamily: "'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          userSelect: 'none',
          flexShrink: 0,
          boxShadow: '0 16px 40px -8px rgba(4, 15, 30, 0.45), 0 4px 12px -2px rgba(8, 120, 232, 0.2)',
          ...style,
        }}
      >
        {/* Luxury Deep Navy Executive Gradient (Clean & Solid) */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `linear-gradient(135deg, ${PALETTE.navyDark} 0%, ${PALETTE.navy900} 40%, ${PALETTE.navy800} 100%)`,
          }}
        />

        {/* Soft Ambient Light Glows (No Harsh Lines) */}
        <div
          style={{
            position: 'absolute',
            top: sc(-30),
            right: sc(-30),
            width: sc(130),
            height: sc(130),
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(0, 107, 255, 0.22) 0%, transparent 70%)',
            pointerEvents: 'none',
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: sc(-20),
            left: sc(-20),
            width: sc(100),
            height: sc(100),
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(0, 166, 214, 0.18) 0%, transparent 70%)',
            pointerEvents: 'none',
          }}
        />

        {/* Crisp Specular Border Edge */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: sc(14),
            border: `${sc(1)}px solid rgba(255, 255, 255, 0.14)`,
            pointerEvents: 'none',
          }}
        />

        {/* ── CARD CONTENT ── */}
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: `${sc(12)}px ${sc(14)}px ${sc(10)}px`,
          }}
        >
          {/* ─ Top Header Row ─ */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: sc(7) }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={officialLogoImg.src}
                alt="GTS Info"
                style={{
                  height: sc(24),
                  width: 'auto',
                  objectFit: 'contain',
                  filter: 'drop-shadow(0 2px 6px rgba(0,140,255,0.35))',
                }}
              />
              <div>
                <div
                  style={{
                    fontSize: sc(11),
                    fontWeight: 800,
                    color: PALETTE.white,
                    letterSpacing: '0.03em',
                    lineHeight: 1.15,
                  }}
                >
                  GTS Info
                </div>
                <div
                  style={{
                    fontSize: sc(6.5),
                    color: PALETTE.cyan,
                    fontWeight: 600,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                  }}
                >
                  Employee Identity Pass
                </div>
              </div>
            </div>

            {/* Permanent ID Chip */}
            <div style={{ textAlign: 'right' }}>
              <div
                style={{
                  fontSize: sc(6),
                  color: 'rgba(255, 255, 255, 0.5)',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  marginBottom: sc(1.5),
                }}
              >
                Employee ID
              </div>
              <div
                style={{
                  fontFamily: "'JetBrains Mono', Menlo, Consolas, monospace",
                  fontSize: sc(9),
                  fontWeight: 700,
                  color: PALETTE.white,
                  background: 'rgba(255, 255, 255, 0.1)',
                  padding: `${sc(2)}px ${sc(7)}px`,
                  borderRadius: sc(5),
                  border: `${sc(1)}px solid rgba(0, 166, 214, 0.35)`,
                  letterSpacing: '0.04em',
                }}
              >
                {employee.employeeCode || 'GTS-PENDING'}
              </div>
            </div>
          </div>

          {/* ─ Middle Body Row ─ */}
          <div style={{ display: 'flex', gap: sc(12), alignItems: 'center', flex: 1, margin: `${sc(2)}px 0` }}>
            {/* Employee Portrait Photo */}
            <div style={{ flexShrink: 0 }}>
              <div
                style={{
                  width: sc(72),
                  height: sc(84),
                  borderRadius: sc(10),
                  overflow: 'hidden',
                  border: `${sc(2)}px solid ${PALETTE.blue}`,
                  boxShadow: `0 0 0 ${sc(2)}px rgba(0, 166, 214, 0.35), 0 ${sc(4)}px ${sc(10)}px rgba(0,0,0,0.3)`,
                  background: PALETTE.navy900,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {employee.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={employee.avatarUrl}
                    alt={employee.fullName}
                    crossOrigin="anonymous"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <span
                    style={{
                      fontSize: sc(26),
                      fontWeight: 800,
                      color: 'rgba(255, 255, 255, 0.85)',
                      textTransform: 'uppercase',
                    }}
                  >
                    {employee.fullName.charAt(0)}
                  </span>
                )}
              </div>
            </div>

            {/* Information Block */}
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              {/* Full Name */}
              <div
                style={{
                  fontSize: sc(13.5),
                  fontWeight: 800,
                  color: PALETTE.white,
                  lineHeight: 1.2,
                  marginBottom: sc(2),
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {employee.fullName}
              </div>

              {/* Designation */}
              <div
                style={{
                  fontSize: sc(8.2),
                  fontWeight: 600,
                  color: PALETTE.cyan,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  marginBottom: sc(7),
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {employee.designation}
              </div>

              {/* Attribute Rows */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: sc(3.5) }}>
                <FrontRow label="Dept" value={employee.department} sc={sc} />
                <FrontRow label="Joined" value={fmtDate(employee.joiningDate)} sc={sc} />
                <FrontRow label="Type" value={employee.employmentType} sc={sc} />
              </div>
            </div>

            {/* Live QR Code Verification Block */}
            <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <div
                style={{
                  width: sc(62),
                  height: sc(62),
                  background: PALETTE.white,
                  borderRadius: sc(8),
                  padding: sc(3.5),
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: `0 ${sc(3)}px ${sc(10)}px rgba(0, 0, 0, 0.3)`,
                }}
              >
                {qrDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={qrDataUrl} alt="Verification QR" style={{ width: '100%', height: '100%' }} />
                ) : (
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      background: 'repeating-linear-gradient(45deg, #E2E8F0 0, #E2E8F0 2px, transparent 0, transparent 50%)',
                      backgroundSize: '8px 8px',
                      borderRadius: sc(4),
                    }}
                  />
                )}
              </div>
              <div
                style={{
                  fontSize: sc(6.2),
                  color: 'rgba(255, 255, 255, 0.7)',
                  fontWeight: 600,
                  marginTop: sc(3.5),
                  textAlign: 'center',
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                }}
              >
                Scan To Verify
              </div>
            </div>
          </div>

          {/* ─ Bottom Row (Clean Email Pill — No Overlapping) ─ */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingTop: sc(3),
              borderTop: `${sc(0.5)}px solid rgba(255, 255, 255, 0.1)`,
            }}
          >
            <div
              style={{
                fontSize: sc(7),
                color: 'rgba(255, 255, 255, 0.85)',
                fontWeight: 500,
                letterSpacing: '0.02em',
                maxWidth: sc(260),
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {employee.email}
            </div>
            <div
              style={{
                fontSize: sc(6.5),
                color: 'rgba(255, 255, 255, 0.4)',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
              }}
            >
              Official ID Pass
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════
  // BACK FACE (Clean Executive Styling — Stacked One by One)
  // ═══════════════════════════════════════════════════════════════
  return (
    <div
      id={id}
      className={className}
      style={{
        width: W,
        height: H,
        borderRadius: sc(14),
        position: 'relative',
        overflow: 'hidden',
        fontFamily: "'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        userSelect: 'none',
        flexShrink: 0,
        boxShadow: '0 16px 40px -8px rgba(4, 15, 30, 0.45), 0 4px 12px -2px rgba(8, 120, 232, 0.2)',
        ...style,
      }}
    >
      {/* Luxury Deep Navy Background Gradient */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `linear-gradient(145deg, ${PALETTE.navyDark} 0%, #071E3D 50%, ${PALETTE.navy900} 100%)`,
        }}
      />

      {/* Top Corporate Accent Bar */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: sc(4),
          background: `linear-gradient(90deg, ${PALETTE.blue} 0%, ${PALETTE.cyan} 100%)`,
        }}
      />

      {/* Crisp Specular Border Edge */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: sc(14),
          border: `${sc(1)}px solid rgba(255, 255, 255, 0.14)`,
          pointerEvents: 'none',
        }}
      />

      {/* ── CARD CONTENT ── */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: `${sc(11)}px ${sc(14)}px ${sc(9)}px`,
        }}
      >
        {/* ─ Header Row ─ */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: sc(7) }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={officialLogoImg.src}
              alt="GTS Info"
              style={{
                height: sc(20),
                width: 'auto',
                objectFit: 'contain',
                filter: 'drop-shadow(0 2px 6px rgba(0,140,255,0.35))',
              }}
            />
            <div>
              <div
                style={{
                  fontSize: sc(9.5),
                  fontWeight: 800,
                  color: PALETTE.white,
                  letterSpacing: '0.03em',
                  lineHeight: 1.1,
                }}
              >
                GTS Info
              </div>
              <div
                style={{
                  fontSize: sc(6.2),
                  color: PALETTE.cyan,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                }}
              >
                Corporate Security Pass
              </div>
            </div>
          </div>

          <div
            style={{
              fontFamily: "'JetBrains Mono', Menlo, Consolas, monospace",
              fontSize: sc(8),
              color: 'rgba(255, 255, 255, 0.65)',
              letterSpacing: '0.06em',
            }}
          >
            {employee.employeeCode || 'GTS-PENDING'}
          </div>
        </div>

        {/* ─ Main Grid Columns (Stacked ONE BY ONE Vertically) ─ */}
        <div style={{ display: 'flex', gap: sc(12), flex: 1, alignItems: 'center', margin: `${sc(2)}px 0` }}>
          {/* Left: Vitals & Full Office Location Stacked One by One */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: sc(5) }}>
            {/* 1. Blood Group */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: sc(1) }}>
              <div style={{ fontSize: sc(6.2), color: PALETTE.cyan, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                🩸 Blood Group
              </div>
              <div style={{ fontSize: sc(9), fontWeight: 800, color: employee.bloodGroup ? '#F87171' : PALETTE.white }}>
                {employee.bloodGroup || 'Not Specified'}
              </div>
            </div>

            {/* 2. Emergency Contact */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: sc(1) }}>
              <div style={{ fontSize: sc(6.2), color: PALETTE.cyan, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                📞 Emergency Contact
              </div>
              <div style={{ fontSize: sc(8.5), fontWeight: 700, color: PALETTE.white, fontFamily: "'JetBrains Mono', monospace" }}>
                {employee.emergencyContact || 'Not Provided'}
              </div>
            </div>

            {/* 3. Full Office Location */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: sc(1) }}>
              <div style={{ fontSize: sc(6.2), color: PALETTE.cyan, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                📍 Full Office Location
              </div>
              <div
                style={{
                  fontSize: sc(7.5),
                  fontWeight: 600,
                  color: PALETTE.white,
                  lineHeight: 1.4,
                  maxWidth: sc(210),
                }}
              >
                {fullOfficeLocation}
              </div>
            </div>
          </div>

          {/* Right: Security QR Stamp */}
          <div
            style={{
              width: sc(76),
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: sc(3),
              flexShrink: 0,
            }}
          >
            <div
              style={{
                width: sc(56),
                height: sc(56),
                background: PALETTE.white,
                borderRadius: sc(8),
                padding: sc(3),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: `0 ${sc(3)}px ${sc(8)}px rgba(0, 0, 0, 0.35)`,
              }}
            >
              {qrDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qrDataUrl} alt="Verify QR" style={{ width: '100%', height: '100%' }} />
              ) : (
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    background: 'repeating-linear-gradient(45deg, #E2E8F0 0, #E2E8F0 2px, transparent 0, transparent 50%)',
                    backgroundSize: '8px 8px',
                    borderRadius: sc(4),
                  }}
                />
              )}
            </div>
            <div
              style={{
                fontSize: sc(5.8),
                color: 'rgba(255, 255, 255, 0.5)',
                textAlign: 'center',
                letterSpacing: '0.03em',
                lineHeight: 1.25,
              }}
            >
              Official Verification
            </div>
          </div>
        </div>

        {/* ─ Footer Notice ─ */}
        <div
          style={{
            borderTop: `${sc(0.5)}px solid rgba(255, 255, 255, 0.1)`,
            paddingTop: sc(3.5),
            display: 'flex',
            flexDirection: 'column',
            gap: sc(1),
          }}
        >
          <div
            style={{
              fontSize: sc(5.8),
              color: 'rgba(255, 255, 255, 0.45)',
              lineHeight: 1.45,
              letterSpacing: '0.01em',
            }}
          >
            Property of GTS Info. If found, please return to office address above. Unauthorised use is strictly prohibited.
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Micro Row Components ───────────────────────────────────────
function FrontRow({
  label,
  value,
  sc,
}: {
  label: string;
  value: string;
  sc: (v: number) => number;
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: sc(5) }}>
      <span
        style={{
          fontSize: sc(6.5),
          color: 'rgba(255, 255, 255, 0.45)',
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          minWidth: sc(40),
          flexShrink: 0,
        }}
      >
        {label}
      </span>
      <span
        style={{
          fontSize: sc(7.5),
          color: 'rgba(255, 255, 255, 0.92)',
          fontWeight: 600,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {value}
      </span>
    </div>
  );
}

export default DigitalIdCard;
