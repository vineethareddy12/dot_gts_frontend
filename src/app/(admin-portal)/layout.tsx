'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { AdminAuthProvider } from '@/features/admin-portal/auth/context/AdminAuthContext';
import { AdminNavbar } from '@/components/admin/AdminNavbar';

export default function AdminPortalLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLoginPage = pathname === '/admin/login';

  return (
    <AdminAuthProvider>
      {isLoginPage ? (
        children
      ) : (
        <div className="portal-shell min-h-screen bg-[#f3f6fa] text-brandText-primary flex flex-col">
          {/* Top Navigation Bar with active modules */}
          <AdminNavbar />

          {/* Main Admin Content */}
          <main className="portal-main flex-1 px-3 py-4 sm:px-5 sm:py-5 lg:px-7 lg:py-6 max-w-[1440px] w-full mx-auto">
            {children}
          </main>

          <footer className="bg-white border-t border-brandBorder py-2.5 px-4 text-center text-xs text-slate-400">
            GTS Technologies • Admin Portal • All rights reserved
          </footer>
        </div>
      )}
    </AdminAuthProvider>
  );
}
