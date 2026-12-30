'use client';

import { useState } from 'react';
import { motion } from 'motion/react';
import { Check, Copy, Loader2 } from 'lucide-react';
import { useAuth } from '@/components/auth-provider';
import type { UserProfile, WithdrawalMethod } from '@/lib/types';

export default function SettingsPage() {
  const { user, authFetch, updateUser } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [defaultMethod, setDefaultMethod] = useState<WithdrawalMethod | ''>(
    user?.defaultMethod ?? ''
  );
  const [defaultAccount, setDefaultAccount] = useState(
    user?.defaultAccount ?? ''
  );
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    setError(null);
    setIsSaving(true);

    try {
      const res = await authFetch('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          name: name.trim(),
          defaultMethod: defaultMethod || null,
          defaultAccount: defaultAccount.trim() || null,
        }),
      });
      const data = (await res.json()) as { user?: UserProfile; error?: string };
      if (!res.ok || !data.user) {
        setError(data.error ?? 'Could not save settings.');
        return;
      }
      updateUser(data.user);
      setMessage('Profile and default payout settings saved.');
    } catch {
      setError('Unable to reach server.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleCopyReferral() {
    if (!user?.referralCode) return;
    const url =
      typeof window !== 'undefined'
        ? `${window.location.origin}/signup?ref=${user.referralCode}`
        : user.referralCode;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 1800);
    } catch {
      setCopiedRef(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6 max-w-2xl"
    >
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Account Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Update your publisher profile and default payout account for faster
          withdrawals.
        </p>
      </div>

      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <h2 className="font-display text-base font-semibold text-slate-900">
          Referral code
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Share your invite code with other publishers.
        </p>
        <div className="mt-4 flex items-center gap-3">
          <input
            type="text"
            readOnly
            value={user?.referralCode ?? ''}
            aria-label="Referral code"
            className="flex-1 px-3.5 py-2 text-sm font-mono font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-md"
          />
          <button
            type="button"
            onClick={handleCopyReferral}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
          >
            {copiedRef ? (
              <>
                <Check className="w-4 h-4 text-emerald-700" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                Copy Link
              </>
            )}
          </button>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <h2 className="font-display text-base font-semibold text-slate-900">
          Profile &amp; default payout
        </h2>

        {error && (
          <div
            role="alert"
            className="mt-4 p-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-md"
          >
            {error}
          </div>
        )}

        {message && (
          <div
            role="status"
            className="mt-4 p-3 text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md"
          >
            {message}
          </div>
        )}

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="settings-name"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Display name
            </label>
            <input
              id="settings-name"
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-md focus:border-emerald-700 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="settings-email"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Email address
            </label>
            <input
              id="settings-email"
              type="email"
              readOnly
              value={user?.email ?? ''}
              className="w-full px-3.5 py-2.5 text-sm text-slate-500 bg-slate-50 border border-slate-200 rounded-md"
            />
          </div>

          <div>
            <label
              htmlFor="settings-method"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Default payout method
            </label>
            <select
              id="settings-method"
              value={defaultMethod}
              onChange={(e) =>
                setDefaultMethod(e.target.value as WithdrawalMethod | '')
              }
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-md focus:border-emerald-700 focus:outline-none"
            >
              <option value="">None selected</option>
              <option value="BKASH">bKash</option>
              <option value="NAGAD">Nagad</option>
              <option value="USDT">USDT (TRC20)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="settings-account"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Default wallet number or TRC20 address
            </label>
            <input
              id="settings-account"
              type="text"
              maxLength={160}
              value={defaultAccount}
              onChange={(e) => setDefaultAccount(e.target.value)}
              placeholder="017XXXXXXXX or T..."
              className="w-full px-3.5 py-2.5 text-sm font-mono text-slate-900 bg-white border border-slate-300 rounded-md focus:border-emerald-700 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-md transition-colors"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Saving...
              </>
            ) : (
              'Save Changes'
            )}
          </button>
        </form>
      </section>
    </motion.div>
  );
}
