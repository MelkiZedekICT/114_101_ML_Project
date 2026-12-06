import type { Metadata } from 'next';
import { Analytics } from '@vercel/analytics/next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import './globals.css';
import { AppShell } from '@/components/shell/AppShell';

export const metadata: Metadata = {
  title: 'Stereo — Ultrasonic Navigation Research Terminal',
  description:
    'Browser-native ultrasonic sensor dimensionality reduction, 28-model zoo benchmarking, PaperKNN reproduction, and deterministic 2D robot simulation.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable} dark`}>
      <body className="bg-[var(--bg)] text-[var(--text)] antialiased selection:bg-[var(--text)] selection:text-[var(--bg)]">
        <AppShell>{children}</AppShell>
        <Analytics />
      </body>
    </html>
  );
}
