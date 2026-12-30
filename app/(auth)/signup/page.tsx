'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import { ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import { useAuth } from '@/components/auth-provider';
import type { UserProfile } from '@/lib/types';

export default function SignupPage() {
  const router = useRouter();
  const { setSession } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          password,
          referralCode: referralCode.trim() || undefined,
        }),
      });

      const data = (await res.json()) as {
        user?: UserProfile;
        token?: string | null;
        requiresEmailConfirmation?: boolean;
        error?: string;
      };

      if (!res.ok || !data.user) {
        setError(data.error ?? 'Could not create your account.');
        setIsSubmitting(false);
        return;
      }

      if (data.requiresEmailConfirmation) {
        setConfirmationSent(true);
        setIsSubmitting(false);
        return;
      }

      setSession(data.user, data.token ?? null);
      router.push('/dashboard');
    } catch {
      setError('Unable to reach the server. Please try again.');
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link
            href="/"
            className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap"
          >
            TrueLink
          </Link>
          <Link
            href="/login"
            className="text-sm font-medium text-emerald-700 hover:text-emerald-800 transition-colors whitespace-nowrap"
          >
            Sign in
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-md bg-white border border-slate-200 rounded-lg p-8"
        >
          {confirmationSent ? (
            <div className="text-center py-4">
              <CheckCircle2 className="w-10 h-10 text-emerald-700 mx-auto mb-4" />
              <h1 className="font-display text-2xl font-bold text-slate-900">
                Verify your email
              </h1>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                We sent a confirmation link to{' '}
                <span className="font-medium text-slate-900">{email}</span>.
                Confirm your inbox, then sign in to open your dashboard.
              </p>
              <Link
                href="/login"
                className="mt-6 inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md transition-colors"
              >
                Go to Sign In
              </Link>
            </div>
          ) : (
            <>
              <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                Create your publisher account
              </h1>
              <p className="mt-2 text-sm text-slate-600">
                Start creating 6-character short links and tracking payouts in
                under a minute.
              </p>

              {error && (
                <div
                  role="alert"
                  className="mt-5 p-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-md"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="signup-name"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Full name
                  </label>
                  <input
                    id="signup-name"
                    type="text"
                    autoComplete="name"
                    required
                    minLength={2}
                    maxLength={80}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Tariqul Islam"
                    className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-md focus:border-emerald-700 focus:outline-none transition-colors"
                  />
                </div>

                <div>
                  <label
                    htmlFor="signup-email"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Email address
                  </label>
                  <input
                    id="signup-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-md focus:border-emerald-700 focus:outline-none transition-colors"
                  />
                </div>

                <div>
                  <label
                    htmlFor="signup-password"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Password
                  </label>
                  <input
                    id="signup-password"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-md focus:border-emerald-700 focus:outline-none transition-colors"
                  />
                </div>

                <div>
                  <label
                    htmlFor="signup-referral"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Referral code <span className="text-slate-400">(optional)</span>
                  </label>
                  <input
                    id="signup-referral"
                    type="text"
                    maxLength={12}
                    value={referralCode}
                    onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                    placeholder="ABCD1234"
                    className="w-full px-3.5 py-2.5 text-sm font-mono text-slate-900 bg-white border border-slate-300 rounded-md focus:border-emerald-700 focus:outline-none transition-colors"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full mt-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-md transition-colors"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Creating account...
                    </>
                  ) : (
                    <>
                      Create Account
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <p className="mt-6 text-sm text-slate-600 text-center">
                Already have an account?{' '}
                <Link
                  href="/login"
                  className="font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  Sign in
                </Link>
              </p>
            </>
          )}
        </motion.div>
      </main>
    </div>
  );
}
