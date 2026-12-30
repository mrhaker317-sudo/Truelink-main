'use client';

import Link from 'next/link';
import { useAuth } from './auth-provider';

export function TopNav() {
  const { user } = useAuth();

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
        <Link
          href="/"
          className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          LinkMint
        </Link>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          <Link
            href="#rates"
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            Rates
          </Link>
          <Link
            href="#payouts"
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            Payouts
          </Link>
          <Link
            href="#how-it-works"
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            How It Works
          </Link>
          <Link
            href="/dashboard"
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            Dashboard
          </Link>
        </nav>

        <div className="flex items-center shrink-0">
          <Link
            href={user ? '/dashboard' : '/signup'}
            className="inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            {user ? 'Open Dashboard' : 'Get Started'}
          </Link>
        </div>
      </div>
    </header>
  );
}
