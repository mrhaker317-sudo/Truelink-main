import type { Metadata } from 'next';
import { DM_Sans, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import { AuthProvider } from '@/components/auth-provider';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'LinkMint — Monetized URL Shortener for Publishers',
  description:
    'Shorten links into clean 6-character URLs, track verified clicks, and withdraw earnings via bKash, Nagad, or USDT.',
  openGraph: {
    title: 'LinkMint — Monetized URL Shortener for Publishers',
    description:
      'Shorten links into clean 6-character URLs, track verified clicks, and withdraw earnings via bKash, Nagad, or USDT.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'LinkMint — Monetized URL Shortener for Publishers',
    description:
      'Shorten links into clean 6-character URLs, track verified clicks, and withdraw earnings via bKash, Nagad, or USDT.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="font-sans antialiased bg-slate-50 text-slate-900 min-h-screen" suppressHydrationWarning>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
