import type { Metadata } from 'next';
import { Analytics } from '@vercel/analytics/next';
import { Providers } from '@frontend/components/providers';
import './globals.css';

export const metadata: Metadata = {
  title: 'Timer Dyno – Productivity Timer & Analytics',
  description:
    'Track, analyze, and optimize your productivity with Timer Dyno. Multiple timers, ambient sounds, analytics, and more.',
  icons: {
    icon: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans antialiased" suppressHydrationWarning>
        <Providers>{children}</Providers>
        <Analytics />
      </body>
    </html>
  );
}
