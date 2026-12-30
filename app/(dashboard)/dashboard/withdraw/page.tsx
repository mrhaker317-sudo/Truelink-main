'use client';

import { useCallback, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  Clock,
  Loader2,
  XCircle,
} from 'lucide-react';
import { useAuth } from '@/components/auth-provider';
import type {
  UserProfile,
  WithdrawalItem,
  WithdrawalMethod,
  WithdrawalStatus,
} from '@/lib/types';

const METHOD_META: Record<
  WithdrawalMethod,
  { label: string; min: number; placeholder: string; helper: string }
> = {
  BKASH: {
    label: 'bKash',
    min: 2,
    placeholder: '017XXXXXXXX',
    helper: '11-digit personal or agent bKash number',
  },
  NAGAD: {
    label: 'Nagad',
    min: 2,
    placeholder: '018XXXXXXXX',
    helper: '11-digit personal Nagad wallet number',
  },
  USDT: {
    label: 'USDT (TRC20)',
    min: 5,
    placeholder: 'TXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
    helper: '34-character TRON TRC20 wallet address starting with T',
  },
};

function renderStatus(status: WithdrawalStatus) {
  switch (status) {
    case 'PAID':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Paid
        </span>
      );
    case 'APPROVED':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Approved
        </span>
      );
    case 'REJECTED':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
          <XCircle className="w-3.5 h-3.5" />
          Rejected
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
          <Clock className="w-3.5 h-3.5" />
          Pending
        </span>
      );
  }
}

export default function WithdrawPage() {
  const { authFetch, user, updateUser } = useAuth();
  const [withdrawals, setWithdrawals] = useState<WithdrawalItem[]>([]);
  const [balance, setBalance] = useState<number>(user?.balance ?? 0);
  const [pendingBalance, setPendingBalance] = useState<number>(
    user?.pendingBalance ?? 0
  );
  const [totalEarned, setTotalEarned] = useState<number>(user?.totalEarned ?? 0);
  const [isLoading, setIsLoading] = useState(true);

  const [method, setMethod] = useState<WithdrawalMethod>(
    user?.defaultMethod ?? 'BKASH'
  );
  const [amount, setAmount] = useState('');
  const [accountInfo, setAccountInfo] = useState(user?.defaultAccount ?? '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadWithdrawals = useCallback(async () => {
    try {
      const res = await authFetch('/api/withdrawals', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as {
        withdrawals: WithdrawalItem[];
        balance: number;
        pendingBalance: number;
        totalEarned: number;
      };
      setWithdrawals(data.withdrawals);
      setBalance(data.balance);
      setPendingBalance(data.pendingBalance);
      setTotalEarned(data.totalEarned);
    } finally {
      setIsLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    void loadWithdrawals();
  }, [loadWithdrawals]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setIsSubmitting(true);

    try {
      const numericAmount = Number(amount);
      const res = await authFetch('/api/withdrawals', {
        method: 'POST',
        body: JSON.stringify({
          method,
          amount: numericAmount,
          accountInfo: accountInfo.trim(),
        }),
      });

      const data = (await res.json()) as {
        withdrawal?: WithdrawalItem;
        user?: UserProfile;
        error?: string;
      };

      if (!res.ok || !data.withdrawal || !data.user) {
        setError(data.error ?? 'Could not submit withdrawal request.');
        setIsSubmitting(false);
        return;
      }

      setWithdrawals((prev) => [data.withdrawal as WithdrawalItem, ...prev]);
      setBalance(data.user.balance);
      setPendingBalance(data.user.pendingBalance);
      setTotalEarned(data.user.totalEarned);
      updateUser(data.user);
      setAmount('');
      setSuccessMessage(
        `Withdrawal request for $${data.withdrawal.amount.toFixed(2)} via ${METHOD_META[data.withdrawal.method].label} submitted.`
      );
    } catch {
      setError('Unable to reach server. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  const activeMethodMeta = METHOD_META[method];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Balance &amp; Withdrawals
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Request payouts to bKash, Nagad, or USDT TRC20 and monitor settlement
          status.
        </p>
      </div>

      {/* Balance Ledger Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 bg-white border border-slate-200 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-slate-200 overflow-hidden">
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Available Balance</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
            ${balance.toFixed(4)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Ready to withdraw</p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Pending Withdrawals</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-amber-700 tabular-nums">
            ${pendingBalance.toFixed(4)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Reserved for payout</p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Total Earned</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            ${totalEarned.toFixed(4)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Lifetime gross revenue</p>
        </div>
      </section>

      {/* Withdrawal Form + Policy */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Submit withdrawal request
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Select a payout channel and enter the exact receiving number or
            address.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 p-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-md"
            >
              {error}
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="mt-4 p-3 text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md"
            >
              {successMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-5">
            <div>
              <span className="block text-sm font-medium text-slate-700 mb-2">
                Payment method
              </span>
              <div
                role="group"
                aria-label="Payment method"
                className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-md"
              >
                {(['BKASH', 'NAGAD', 'USDT'] as const).map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      setMethod(item);
                      setError(null);
                    }}
                    className={`py-2 px-3 text-xs sm:text-sm font-semibold rounded transition-colors whitespace-nowrap ${
                      method === item
                        ? 'bg-white text-emerald-800 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {METHOD_META[item].label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="withdraw-amount"
                  className="text-sm font-medium text-slate-700"
                >
                  Amount (USD)
                </label>
                <button
                  type="button"
                  onClick={() => setAmount(balance.toFixed(2))}
                  className="text-xs font-medium text-emerald-700 hover:text-emerald-800"
                >
                  Use max (${balance.toFixed(2)})
                </button>
              </div>
              <input
                id="withdraw-amount"
                type="number"
                step="0.01"
                min={activeMethodMeta.min}
                max={Math.max(balance, activeMethodMeta.min)}
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={activeMethodMeta.min.toFixed(2)}
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-md focus:border-emerald-700 focus:outline-none transition-colors"
              />
              <p className="mt-1.5 text-xs text-slate-500">
                Minimum for {activeMethodMeta.label}: $
                {activeMethodMeta.min.toFixed(2)}
              </p>
            </div>

            <div>
              <label
                htmlFor="withdraw-account"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                {activeMethodMeta.label} account details
              </label>
              <input
                id="withdraw-account"
                type="text"
                required
                value={accountInfo}
                onChange={(e) => setAccountInfo(e.target.value)}
                placeholder={activeMethodMeta.placeholder}
                className="w-full px-3.5 py-2.5 text-sm font-mono text-slate-900 bg-white border border-slate-300 rounded-md focus:border-emerald-700 focus:outline-none transition-colors"
              />
              <p className="mt-1.5 text-xs text-slate-500">
                {activeMethodMeta.helper}
              </p>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || balance < activeMethodMeta.min}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-md transition-colors"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Submitting request...
                </>
              ) : (
                `Request ${activeMethodMeta.label} Payout`
              )}
            </button>
          </form>
        </section>

        <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Payout minimums &amp; schedule
          </h3>
          <dl className="divide-y divide-slate-200 text-sm">
            <div className="py-3 flex items-center justify-between">
              <dt className="text-slate-600">bKash (BDT equivalent)</dt>
              <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                $2.00 min
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between">
              <dt className="text-slate-600">Nagad (BDT equivalent)</dt>
              <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                $2.00 min
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between">
              <dt className="text-slate-600">USDT (TRC20)</dt>
              <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                $5.00 min
              </dd>
            </div>
          </dl>
          <p className="text-xs text-slate-500 leading-relaxed pt-2">
            When you submit a request, the requested amount moves immediately
            from your available balance into pending until reviewed and paid.
          </p>
        </aside>
      </div>

      {/* Withdrawal History */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="p-5 border-b border-slate-200">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Withdrawal history
          </h2>
          <p className="text-sm text-slate-500 tabular-nums">
            {withdrawals.length} {withdrawals.length === 1 ? 'request' : 'requests'}
          </p>
        </div>

        {isLoading ? (
          <div className="p-6 space-y-3 animate-pulse">
            <div className="h-4 w-full bg-slate-100 rounded" />
            <div className="h-4 w-2/3 bg-slate-100 rounded" />
          </div>
        ) : withdrawals.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-900">
              No withdrawal requests yet
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Submitted bKash, Nagad, and USDT requests will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-5">Date</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4">Account</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {withdrawals.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3.5 px-5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {new Date(item.requestedAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                      {METHOD_META[item.method].label}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-700 truncate max-w-[240px]">
                      {item.accountInfo}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      ${item.amount.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      {renderStatus(item.status)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </motion.div>
  );
}
