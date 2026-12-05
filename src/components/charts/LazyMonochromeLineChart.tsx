'use client';

import dynamic from 'next/dynamic';
import type { MonochromeLineChartProps } from './MonochromeLineChart';

export const LazyMonochromeLineChart = dynamic<MonochromeLineChartProps>(
  () => import('./MonochromeLineChart').then((m) => m.MonochromeLineChart),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[240px] w-full items-center justify-center rounded-[6px] border border-[var(--border)] bg-[var(--bg)] font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--text-dim)]">
        Loading chart module...
      </div>
    ),
  },
);
