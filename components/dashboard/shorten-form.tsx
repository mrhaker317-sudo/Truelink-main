'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check, Copy, ExternalLink, Link2, Loader2 } from 'lucide-react';
import { useAuth } from '@/components/auth-provider';
import type { ShortLink } from '@/lib/types';

interface ShortenFormProps {
  onCreated: (link: ShortLink) => void;
}

export function ShortenForm({ onCreated }: ShortenFormProps) {
  const { authFetch } = useAuth();
  const [originalUrl, setOriginalUrl] = useState('');
  const [title, setTitle] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdLink, setCreatedLink] = useState<ShortLink | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setCreatedLink(null);
    setCopied(false);
    setIsSubmitting(true);

    try {
      const res = await authFetch('/api/links', {
        method: 'POST',
        body: JSON.stringify({
          originalUrl: originalUrl.trim(),
          title: title.trim() || undefined,
        }),
      });

      const data = (await res.json()) as { link?: ShortLink; error?: string };
      if (!res.ok || !data.link) {
        setError(data.error ?? 'Could not create short link.');
        setIsSubmitting(false);
        return;
      }

      setCreatedLink(data.link);
      setOriginalUrl('');
      setTitle('');
      onCreated(data.link);
    } catch {
      setError('Unable to reach server. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  function getShortUrl(shortCode: string): string {
    if (typeof window !== 'undefined') {
      return `${window.location.origin}/${shortCode}`;
    }
    return `/${shortCode}`;
  }

  async function handleCopy() {
    if (!createdLink) return;
    const url = getShortUrl(createdLink.shortCode);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="bg-white border border-slate-200 rounded-lg p-6">
      <div className="flex items-center justify-between gap-4 mb-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Shorten a new link
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Generates a unique 6-character URL and caches it immediately.
          </p>
        </div>
        <Link2 className="w-5 h-5 text-emerald-700 shrink-0 hidden sm:block" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-6">
            <label htmlFor="shorten-url" className="sr-only">
              Destination URL
            </label>
            <input
              id="shorten-url"
              type="url"
              required
              value={originalUrl}
              onChange={(e) => setOriginalUrl(e.target.value)}
              placeholder="https://example.com/your-long-article-or-video-url"
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-md focus:border-emerald-700 focus:outline-none transition-colors"
            />
          </div>
          <div className="lg:col-span-4">
            <label htmlFor="shorten-title" className="sr-only">
              Optional label
            </label>
            <input
              id="shorten-title"
              type="text"
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Label (optional)"
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-md focus:border-emerald-700 focus:outline-none transition-colors"
            />
          </div>
          <div className="lg:col-span-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-md transition-colors whitespace-nowrap"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Creating</span>
                </>
              ) : (
                'Shorten'
              )}
            </button>
          </div>
        </div>
      </form>

      {error && (
        <div
          role="alert"
          className="mt-4 p-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-md"
        >
          {error}
        </div>
      )}

      {createdLink && (
        <div className="mt-4 p-4 bg-emerald-50 border border-emerald-200 rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-emerald-800">
              Short link created
            </p>
            <p className="font-mono text-sm font-semibold text-slate-900 truncate mt-0.5">
              /{createdLink.shortCode}
              <span className="text-slate-400 mx-2">·</span>
              <span className="font-sans font-normal text-slate-600">
                {createdLink.originalUrl}
              </span>
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy URL
                </>
              )}
            </button>
            <Link
              href={`/${createdLink.shortCode}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md transition-colors whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Test Link
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
