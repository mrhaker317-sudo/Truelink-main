import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink, PauseCircle } from 'lucide-react';
import { resolveLinkByShortCode } from '@/lib/data-store';
import { isSafeHttpUrl } from '@/lib/validators';

export default async function ShortLinkPreviewPage(props: {
  params: Promise<{ shortCode: string }>;
}) {
  const { shortCode } = await props.params;

  if (!/^[A-Za-z0-9]{4,12}$/.test(shortCode)) {
    notFound();
  }

  const resolved = await resolveLinkByShortCode(shortCode);
  if (!resolved) {
    notFound();
  }

  const safeHref = isSafeHttpUrl(resolved.originalUrl)
    ? resolved.originalUrl
    : '#';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link
            href="/"
            className="font-display text-xl font-bold tracking-tight text-slate-900"
          >
            TrueLink
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Dashboard
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-lg bg-white border border-slate-200 rounded-lg p-8">
          <p className="font-mono text-xs font-medium text-emerald-700">
            /{resolved.shortCode}
          </p>

          {!resolved.isActive ? (
            <>
              <div className="mt-3 flex items-center gap-2 text-amber-700">
                <PauseCircle className="w-5 h-5" />
                <h1 className="font-display text-xl font-bold text-slate-900">
                  This link is currently paused
                </h1>
              </div>
              <p className="mt-2 text-sm text-slate-600">
                The publisher has temporarily disabled redirects for this short
                code.
              </p>
            </>
          ) : (
            <>
              <h1 className="mt-2 font-display text-2xl font-bold text-slate-900">
                {resolved.title || 'Short link resolved'}
              </h1>
              <p className="mt-2 text-sm text-slate-600">
                Destination URL preview. The countdown timer and ad
                monetization flow will be added in Step 2.
              </p>

              <div className="mt-5 p-3.5 bg-slate-50 border border-slate-200 rounded-md">
                <p className="text-xs font-medium text-slate-500">Destination</p>
                <p className="mt-1 font-mono text-xs text-slate-800 break-all">
                  {resolved.originalUrl}
                </p>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href={safeHref}
                  rel="noopener noreferrer nofollow"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md transition-colors"
                >
                  Continue to Destination
                  <ExternalLink className="w-4 h-4" />
                </a>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center justify-center px-4 py-2.5 text-sm font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-md transition-colors"
                >
                  Back to Dashboard
                </Link>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
