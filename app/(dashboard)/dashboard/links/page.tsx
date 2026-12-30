'use client';

import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { useAuth } from '@/components/auth-provider';
import { ShortenForm } from '@/components/dashboard/shorten-form';
import { LinksTable } from '@/components/dashboard/links-table';
import type { ShortLink } from '@/lib/types';

export default function MyLinksPage() {
  const { authFetch } = useAuth();
  const [links, setLinks] = useState<ShortLink[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function fetchLinks() {
      try {
        const res = await authFetch('/api/links', { cache: 'no-store' });
        if (!active) return;
        if (!res.ok) {
          setError('Unable to load your links.');
          return;
        }
        const data = (await res.json()) as { links: ShortLink[] };
        setError(null);
        setLinks(data.links);
      } catch {
        if (active) setError('Unable to reach server.');
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void fetchLinks();
    return () => {
      active = false;
    };
  }, [authFetch]);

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
  }

  async function handleDelete(linkId: string) {
    const res = await authFetch(`/api/links/${linkId}`, { method: 'DELETE' });
    if (!res.ok) return;
    setLinks((prev) => prev.filter((item) => item.id !== linkId));
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          My Links
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Create, search, pause, or remove any of your shortened links.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3.5 text-sm text-red-800 bg-red-50 border border-red-200 rounded-md"
        >
          {error}
        </div>
      )}

      <ShortenForm onCreated={(newLink) => setLinks((prev) => [newLink, ...prev])} />

      <LinksTable
        links={links}
        isLoading={isLoading}
        onToggleActive={handleToggleActive}
        onDelete={handleDelete}
      />
    </motion.div>
  );
}
