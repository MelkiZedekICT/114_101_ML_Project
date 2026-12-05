import * as React from 'react';
import { cn, formatDelta } from '@/lib/utils';

export interface MetricDeltaProps extends React.HTMLAttributes<HTMLSpanElement> {
  value: number;
  decimals?: number;
  unit?: string;
  polarity?: 'higher-better' | 'lower-better' | 'neutral';
}

export function MetricDelta({
  value,
  decimals = 2,
  unit = '',
  polarity = 'higher-better',
  className,
  ...props
}: MetricDeltaProps) {
  const isZero = Math.abs(value) < 10 ** -(decimals + 1);
  let toneClass = 'text-[var(--text-dim)]';

  if (!isZero && polarity !== 'neutral') {
    const positiveIsGood = polarity === 'higher-better';
    const isGood = positiveIsGood ? value > 0 : value < 0;
    toneClass = isGood ? 'text-[var(--ok)]' : 'text-[var(--bad)]';
  }

  return (
    <span className={cn('font-mono tabular-nums text-[12px]', toneClass, className)} {...props}>
      {isZero
        ? (0).toFixed(decimals) + (unit ? ` ${unit}` : '')
        : formatDelta(value, unit, decimals)}
    </span>
  );
}
