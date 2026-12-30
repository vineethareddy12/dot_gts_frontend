'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, UserRound, Files, BriefcaseBusiness, ClipboardList, FileBadge, Menu, X, ExternalLink, ChevronRight } from 'lucide-react';
import ApplicantLogoutButton from '../auth/ApplicantLogoutButton';
import { APPLICANT_HOME } from './apply-path';

const navigation = [
  { label: 'Overview', path: '', icon: LayoutDashboard },
  { label: 'My Profile', path: '/profile', icon: UserRound },
  { label: 'My Documents', path: '/documents', icon: Files },
  { label: 'Find Jobs', path: '/jobs', icon: BriefcaseBusiness },
  { label: 'My Applications', path: '/applications', icon: ClipboardList },
  { label: 'My Offers', path: '/offers', icon: FileBadge },
];

export default function ApplicantShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const active = navigation.find(({path}) => path ? pathname === APPLICANT_HOME + path || pathname.startsWith(APPLICANT_HOME + path + '/') : pathname === APPLICANT_HOME);
  return (
    <div className="candidate-workspace min-h-screen bg-slate-50 text-slate-900 lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col bg-[#0b203b] text-white">
        <div className="px-6 py-7"><Link href={APPLICANT_HOME} className="flex items-center gap-3" prefetch={false}><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-xl font-bold text-[#0b203b]">G</span><span><span className="block font-bold tracking-wide">GTSInfo</span><span className="block text-xs text-slate-300">Applicant portal</span></span></Link></div>
        <div className="px-4 pt-3 text-[11px] font-semibold uppercase tracking-widest text-slate-400">Workspace</div>
        <nav aria-label="Applicant navigation" className="mt-3 flex flex-col gap-1 px-3">
          {navigation.map(({label,path,icon:Icon})=><Link key={path} href={APPLICANT_HOME+path} prefetch={false} aria-current={active?.path===path?'page':undefined} className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors ${active?.path===path?'bg-[#254b73] text-white':'text-slate-300 hover:bg-white/10 hover:text-white'}`}><Icon size={19} aria-hidden="true"/>{label}</Link>)}
        </nav>
        <div className="mt-auto border-t border-white/10 px-5 py-5"><Link href="/careers" className="flex items-center gap-2 text-sm text-slate-300 hover:text-white"><ExternalLink size={16} aria-hidden="true"/>Visit public careers</Link><p className="mt-4 text-xs text-slate-400">GTS Technologies · Careers</p></div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="flex min-h-[68px] items-center justify-between gap-3 px-4 sm:px-7 lg:px-9">
            <div className="flex min-w-0 items-center gap-3">
              <button type="button" className="rounded-lg border p-2 lg:hidden" onClick={()=>setOpen(v=>!v)} aria-label={open?'Close navigation':'Open navigation'} aria-expanded={open} aria-controls="candidate-mobile-nav">{open?<X size={21}/>:<Menu size={21}/>}</button>
              <div className="min-w-0"><span className="block truncate text-xs font-semibold uppercase tracking-widest text-slate-500 lg:hidden">GTSInfo · Applicant portal</span><div className="hidden items-center gap-2 text-sm text-slate-500 lg:flex">Applicant portal <ChevronRight size={14}/><span className="font-semibold text-slate-800">{active?.label ?? 'Workspace'}</span></div><span className="block truncate text-sm font-semibold lg:hidden">{active?.label ?? 'Workspace'}</span></div>
            </div>
            <ApplicantLogoutButton/>
          </div>
          {open && <nav id="candidate-mobile-nav" aria-label="Applicant navigation" className="grid gap-1 border-t border-slate-200 bg-white p-3 lg:hidden">
            {navigation.map(({label,path,icon:Icon})=><Link key={path} href={APPLICANT_HOME+path} prefetch={false} onClick={()=>setOpen(false)} aria-current={active?.path===path?'page':undefined} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold ${active?.path===path?'bg-blue-50 text-blue-800':'text-slate-700 hover:bg-slate-100'}`}><Icon size={19} aria-hidden="true"/>{label}</Link>)}
            <Link href="/careers" onClick={()=>setOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-600"><ExternalLink size={17}/>Visit public careers</Link>
          </nav>}
        </header>
        <main id="applicant-content" className="mx-auto w-full max-w-[1360px] min-w-0 px-4 pb-12 pt-7 sm:px-7 lg:px-9 lg:pt-10">{children}</main>
      </div>
    </div>
  );
}
