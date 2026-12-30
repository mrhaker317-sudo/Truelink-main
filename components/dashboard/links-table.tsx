'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  Copy,
  ExternalLink,
  PauseCircle,
  PlayCircle,
  Search,
  Trash2,
} from 'lucide-react';
import type { ShortLink } from '@/lib/types';

interface LinksTableProps {
  links: ShortLink[];
  isLoading: boolean;
  onToggleActive: (link: ShortLink) => Promise<void>;
  onDelete: (linkId: string) => Promise<void>;
  limit?: number;
}

export function LinksTable({
  links,
  isLoading,
  onToggleActive,
  onDelete,
  limit,
}: LinksTableProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'paused'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = links.filter((link) => {
      if (statusFilter === 'active' && !link.isActive) return false;
      if (statusFilter === 'paused' && link.isActive) return false;
      if (!query) return true;
      return (
        link.shortCode.toLowerCase().includes(query) ||
        link.originalUrl.toLowerCase().includes(query) ||
        (link.title ?? '').toLowerCase().includes(query)
      );
    });
    return typeof limit === 'number' ? list.slice(0, limit) : list;
  }, [links, search, statusFilter, limit]);

  async function handleCopy(link: ShortLink) {
    const url =
      typeof window !== 'undefined'
        ? `${window.location.origin}/${link.shortCode}`
        : `/${link.shortCode}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(link.id);
      setTimeout(() => setCopiedId((prev) => (prev === link.id ? null : prev)), 1800);
    } catch {
      // Clipboard unavailable
    }
  }

  async function handleToggle(link: ShortLink) {
    setBusyId(link.id);
    try {
      await onToggleActive(link);
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmDelete(linkId: string) {
    setBusyId(linkId);
    try {
      await onDelete(linkId);
      setConfirmDeleteId(null);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="p-5 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900">
            {limit ? 'Recent short links' : 'All short links'}
          </h2>
          <p className="text-sm text-slate-500 tabular-nums">
            {links.length} total {links.length === 1 ? 'link' : 'links'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search code or URL..."
              aria-label="Search links"
              className="w-full sm:w-56 pl-9 pr-3 py-1.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-md focus:border-emerald-700 focus:outline-none transition-colors"
            />
          </div>

          <div
            role="group"
            aria-label="Filter by status"
            className="inline-flex items-center p-1 bg-slate-100 rounded-md shrink-0"
          >
            {(['all', 'active', 'paused'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1 text-xs font-medium rounded capitalize transition-colors whitespace-nowrap ${
                  statusFilter === tab
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="divide-y divide-slate-200">
          {[0, 1, 2].map((row) => (
            <div key={row} className="px-5 py-4 flex items-center justify-between gap-4 animate-pulse">
              <div className="space-y-2 flex-1">
                <div className="h-4 w-36 bg-slate-200 rounded" />
                <div className="h-3 w-72 max-w-full bg-slate-100 rounded" />
              </div>
              <div className="h-4 w-20 bg-slate-200 rounded" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-12 text-center">
          <p className="font-display text-base font-semibold text-slate-900">
            {links.length === 0 ? 'No shortened links yet' : 'No matching links found'}
          </p>
          <p className="mt-1 text-sm text-slate-600">
            {links.length === 0
              ? 'Paste a destination URL above to generate your first 6-character link.'
              : 'Try clearing your search term or switching the status filter.'}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-5">Short link &amp; destination</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Clicks</th>
                <th className="py-3 px-4 text-right">Valid</th>
                <th className="py-3 px-4 text-right">Earnings</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filtered.map((link) => {
                const isBusy = busyId === link.id;
                const isDeleting = confirmDeleteId === link.id;
                return (
                  <tr
                    key={link.id}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <td className="py-3.5 px-5 max-w-[300px]">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-emerald-700">
                          /{link.shortCode}
                        </span>
                        {link.title && (
                          <>
                            <span className="text-slate-300" aria-hidden="true">
                              ·
                            </span>
                            <span className="font-medium text-slate-900 truncate">
                              {link.title}
                            </span>
                          </>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {link.originalUrl}
                      </p>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                          link.isActive ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {link.isActive ? (
                          <PlayCircle className="w-3.5 h-3.5" />
                        ) : (
                          <PauseCircle className="w-3.5 h-3.5" />
                        )}
                        {link.isActive ? 'Active' : 'Paused'}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono text-slate-700 tabular-nums">
                      {link.clickCount.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-slate-700 tabular-nums">
                      {link.validClickCount.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      ${link.totalEarnings.toFixed(4)}
                    </td>

                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      {isDeleting ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleConfirmDelete(link.id)}
                            className="px-2.5 py-1 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded transition-colors"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-300 rounded transition-colors"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleCopy(link)}
                            title="Copy short link"
                            aria-label={`Copy /${link.shortCode}`}
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors"
                          >
                            {copiedId === link.id ? (
                              <Check className="w-4 h-4 text-emerald-700" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>
                          <Link
                            href={`/${link.shortCode}`}
                            title="Open short link preview"
                            aria-label={`Open /${link.shortCode}`}
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </Link>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggle(link)}
                            title={link.isActive ? 'Pause link' : 'Activate link'}
                            aria-label={
                              link.isActive
                                ? `Pause /${link.shortCode}`
                                : `Activate /${link.shortCode}`
                            }
                            className="p-1.5 text-slate-500 hover:text-amber-700 hover:bg-amber-50 rounded transition-colors"
                          >
                            {link.isActive ? (
                              <PauseCircle className="w-4 h-4" />
                            ) : (
                              <PlayCircle className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(link.id)}
                            title="Delete link"
                            aria-label={`Delete /${link.shortCode}`}
                            className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
