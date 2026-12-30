import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, BarChart3, Link2, ShieldCheck, Wallet } from 'lucide-react';
import { TopNav } from '@/components/top-nav';
import { listCpmRates } from '@/lib/data-store';

export default async function HomePage() {
  const rates = await listCpmRates();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopNav />

      <main className="flex-1">
        {/* Hero Split */}
        <section className="bg-white border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-6 py-16 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-sm font-medium text-emerald-700 mb-4">
                  Publisher Link Monetization
                </p>
                <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1] [text-wrap:balance]">
                  Turn every shared link into measurable revenue.
                </h1>
                <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                  Generate fast 6-character short URLs, monitor verified visitor
                  traffic in real time, and withdraw your earnings via bKash,
                  Nagad, or USDT TRC20.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <Link
                    href="/signup"
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    Create Free Account
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href="/login"
                    className="inline-flex items-center justify-center px-6 py-3 text-sm font-semibold text-slate-700 hover:text-slate-900 border border-slate-300 hover:border-slate-400 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    Sign In
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6 relative min-h-[280px] lg:min-h-[380px] rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                <Image
                  src="/images/hero-publisher-desk.jpg"
                  alt="Minimalist publisher workspace desk with silver laptop and emerald glass prism"
                  fill
                  priority
                  referrerPolicy="no-referrer"
                  className="object-cover"
                />
              </div>
            </div>

            {/* 4-column metric strip below hero split */}
            <div className="mt-14 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-8">
              <div>
                <p className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 tabular-nums">
                  $14.50
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  Peak Tier-1 CPM per 1,000 views
                </p>
              </div>
              <div>
                <p className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 tabular-nums">
                  $2.00
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  Minimum bKash &amp; Nagad payout
                </p>
              </div>
              <div>
                <p className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 tabular-nums">
                  6 chars
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  Compact Base62 short link format
                </p>
              </div>
              <div>
                <p className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 tabular-nums">
                  24h
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  Unique IP validation window
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="max-w-6xl mx-auto px-6 py-20">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
              Built around three clean publishing steps
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Everything publishers need to shorten, track, and cash out links
              without cluttered dashboards.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 rounded-lg p-6">
              <div className="flex items-center justify-between mb-6">
                <span className="font-mono text-xs font-medium text-slate-500">
                  01
                </span>
                <Link2 className="w-5 h-5 text-emerald-700" />
              </div>
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Shorten any URL
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Paste a destination link in your dashboard to generate a unique
                6-character Base62 short URL backed by persistent storage and fast
                edge caching.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-6">
              <div className="flex items-center justify-between mb-6">
                <span className="font-mono text-xs font-medium text-slate-500">
                  02
                </span>
                <BarChart3 className="w-5 h-5 text-emerald-700" />
              </div>
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Track verified clicks
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Monitor total visits, valid paid clicks, and per-link earnings
                in one tabular overview designed for fast daily scanning.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-6">
              <div className="flex items-center justify-between mb-6">
                <span className="font-mono text-xs font-medium text-slate-500">
                  03
                </span>
                <Wallet className="w-5 h-5 text-emerald-700" />
              </div>
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Withdraw locally or globally
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Request payouts directly to your bKash, Nagad, or USDT TRC20
                wallet with clear status tracking from pending to paid.
              </p>
            </div>
          </div>
        </section>

        {/* Publisher Rates */}
        <section id="rates" className="bg-white border-y border-slate-200">
          <div className="max-w-6xl mx-auto px-6 py-20">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
              <div className="max-w-xl">
                <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                  Current publisher CPM rates
                </h2>
                <p className="mt-2 text-base text-slate-600">
                  Earnings calculated per 1,000 valid unique visitor redirects
                  by country.
                </p>
              </div>
              <p className="text-sm text-slate-500">
                Updated rates · Desktop &amp; Mobile combined
              </p>
            </div>

            <div className="border border-slate-200 rounded-lg overflow-hidden bg-white">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <th className="py-3.5 px-5">Country</th>
                      <th className="py-3.5 px-5">Code</th>
                      <th className="py-3.5 px-5 text-right">
                        Rate per 1,000 views
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {rates.map((rate) => (
                      <tr
                        key={rate.id}
                        className="hover:bg-slate-50 transition-colors"
                      >
                        <td className="py-3.5 px-5 font-medium text-slate-900">
                          {rate.countryName}
                        </td>
                        <td className="py-3.5 px-5 font-mono text-slate-600">
                          {rate.countryCode}
                        </td>
                        <td className="py-3.5 px-5 text-right font-mono font-semibold text-emerald-700 tabular-nums">
                          ${rate.ratePer1000.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* Payout Methods */}
        <section id="payouts" className="max-w-6xl mx-auto px-6 py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5">
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                Reliable payouts tailored for local and global creators
              </h2>
              <p className="mt-4 text-base text-slate-600 leading-relaxed">
                Submit a withdrawal request whenever your available balance hits
                the method minimum. Every request is reserved atomically so your
                ledger stays accurate.
              </p>
              <div className="mt-6 flex items-center gap-2 text-sm text-slate-700">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>Verified wallet format checks before every submission</span>
              </div>
            </div>

            <div className="lg:col-span-7 border border-slate-200 rounded-lg divide-y divide-slate-200 bg-white">
              <div className="p-6 flex items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    bKash Personal / Agent
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    11-digit Bangladesh mobile wallet number
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    $2.00 min
                  </p>
                  <p className="text-xs text-slate-500">Zero fee</p>
                </div>
              </div>

              <div className="p-6 flex items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    Nagad Personal
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    11-digit Bangladesh mobile wallet number
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    $2.00 min
                  </p>
                  <p className="text-xs text-slate-500">Zero fee</p>
                </div>
              </div>

              <div className="p-6 flex items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    USDT (TRC20)
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    TRON network stablecoin wallet address
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    $5.00 min
                  </p>
                  <p className="text-xs text-slate-500">Network rate applies</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-white border-t border-slate-200">
        <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-600">
          <p className="font-display font-bold text-slate-900">LinkMint</p>
          <div className="flex items-center gap-6">
            <Link href="#rates" className="hover:text-slate-900 transition-colors">
              Rates
            </Link>
            <Link href="#payouts" className="hover:text-slate-900 transition-colors">
              Payouts
            </Link>
            <Link href="/login" className="hover:text-slate-900 transition-colors">
              Sign In
            </Link>
            <Link href="/signup" className="hover:text-slate-900 transition-colors">
              Get Started
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
