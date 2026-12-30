'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '@/components/auth-provider';
import { ShortenForm } from '@/components/dashboard/shorten-form';
import { LinksTable } from '@/components/dashboard/links-table';
import type { DashboardSummary, ShortLink } from '@/lib/types';

export default function DashboardOverviewPage() {
  const { authFetch, updateUser, user } = useAuth();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [links, setLinks] = useState<ShortLink[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [summaryRes, linksRes] = await Promise.all([
        authFetch('/api/dashboard/summary', { cache: 'no-store' }),
        authFetch('/api/links', { cache: 'no-store' }),
      ]);

      if (!summaryRes.ok || !linksRes.ok) {
        setError('Unable to load dashboard data right now.');
        setIsLoading(false);
        return;
      }

      const summaryJson = (await summaryRes.json()) as {
        summary: DashboardSummary;
      };
      const linksJson = (await linksRes.json()) as { links: ShortLink[] };

      setError(null);
      setSummary(summaryJson.summary);
      setLinks(linksJson.links);
    } catch {
      setError('Unable to reach server. Please refresh.');
    } finally {
      setIsLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [summaryRes, linksRes] = await Promise.all([
          authFetch('/api/dashboard/summary', { cache: 'no-store' }),
          authFetch('/api/links', { cache: 'no-store' }),
        ]);

        if (!active) return;

        if (!summaryRes.ok || !linksRes.ok) {
          setError('Unable to load dashboard data right now.');
          return;
        }

        const summaryJson = (await summaryRes.json()) as {
          summary: DashboardSummary;
        };
        const linksJson = (await linksRes.json()) as { links: ShortLink[] };

        setError(null);
        setSummary(summaryJson.summary);
        setLinks(linksJson.links);
      } catch {
        if (active) setError('Unable to reach server. Please refresh.');
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [authFetch]);

  function handleCreated(newLink: ShortLink) {
    setLinks((prev) => [newLink, ...prev]);
    setSummary((prev) =>
      prev
        ? {
            ...prev,
            totalLinks: prev.totalLinks + 1,
            activeLinks: prev.activeLinks + 1,
          }
        : prev
    );
  }

  async function handleToggleActive(link: ShortLink) {
    const res = await authFetch(`/api/links/${link.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !link.isActive }),
    });
    if (!res.ok) return;
    const data = (await res.json()) as { link: ShortLink };
    setLinks((prev) =>
      prev.map((item) => (item.id === link.id ? data.link : item))
    );
    void loadData();
  }

  async function handleDelete(linkId: string) {
    const res = await authFetch(`/api/links/${linkId}`, {
      method: 'DELETE',
    });
    if (!res.ok) return;
    setLinks((prev) => prev.filter((item) => item.id !== linkId));
    const meRes = await authFetch('/api/auth/me', { cache: 'no-store' });
    if (meRes.ok) {
      const meData = (await meRes.json()) as { user?: typeof user };
      if (meData.user) updateUser(meData.user);
    }
    void loadData();
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Welcome back, {user?.name.split(' ')[0] ?? 'Publisher'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Create new 6-character links, track clicks, and monitor your payout
            balance.
          </p>
        </div>
        <Link
          href="/dashboard/withdraw"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
        >
          Request withdrawal
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3.5 text-sm text-red-800 bg-red-50 border border-red-200 rounded-md"
        >
          {error}
        </div>
      )}

      {/* Flat 4-column KPI bar */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-lg divide-y sm:divide-y-0 sm:grid-flow-row lg:divide-x divide-slate-200 overflow-hidden">
        <div className="p-5 sm:border-b lg:border-b-0 sm:border-r lg:border-r-0 border-slate-200">
          <p className="text-xs font-medium text-slate-500">Available Balance</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
            ${(summary?.balance ?? user?.balance ?? 0).toFixed(4)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            ${(summary?.pendingBalance ?? user?.pendingBalance ?? 0).toFixed(2)} pending
          </p>
        </div>

        <div className="p-5 sm:border-b lg:border-b-0 border-slate-200">
          <p className="text-xs font-medium text-slate-500">Total Clicks</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {(summary?.totalClicks ?? 0).toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Across {summary?.activeLinks ?? 0} active links
          </p>
        </div>

        <div className="p-5 sm:border-r lg:border-r-0 border-slate-200">
          <p className="text-xs font-medium text-slate-500">Valid Paid Clicks</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {(summary?.validClicks ?? 0).toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500">Unique 24h window</p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Average CPM</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            ${(summary?.averageCpm ?? 0).toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Per 1,000 valid views</p>
        </div>
      </section>

      <ShortenForm onCreated={handleCreated} />

      <LinksTable
        links={links}
        isLoading={isLoading}
        onToggleActive={handleToggleActive}
        onDelete={handleDelete}
        limit={8}
      />

      {links.length > 8 && (
        <div className="text-right">
          <Link
            href="/dashboard/links"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
          >
            View all {links.length} links
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}
    </motion.div>
  );
}
