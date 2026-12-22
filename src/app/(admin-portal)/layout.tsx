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
        <div className="min-h-screen bg-slate-50 text-brandText-primary font-sans flex flex-col">
          {/* Top Navigation Bar with active modules */}
          <AdminNavbar />

          {/* Main Admin Content */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto animate-fade-in">
            {children}
          </main>

          <footer className="bg-white border-t border-brandBorder py-3.5 px-6 text-center text-xs text-slate-400">
            GTS Technologies • Admin Portal • All rights reserved
          </footer>
        </div>
      )}
    </AdminAuthProvider>
  );
}
