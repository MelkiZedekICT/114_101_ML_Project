import * as React from 'react';
import { cn } from '@/lib/utils';
import { MonoNumber } from './MonoNumber';
import { MetricDelta } from './MetricDelta';

export interface StatTileProps extends React.HTMLAttributes<HTMLDivElement> {
  label: string;
  value: number | string;
  decimals?: number;
  unit?: string;
  delta?: number;
  deltaUnit?: string;
  deltaPolarity?: 'higher-better' | 'lower-better' | 'neutral';
  note?: string;
}

export function StatTile({
  label,
  value,
  decimals,
  unit,
  delta,
  deltaUnit,
  deltaPolarity = 'higher-better',
  note,
  className,
  ...props
}: StatTileProps) {
  return (
    <div
      className={cn(
        'flex flex-col justify-between gap-2 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5',
        className,
      )}
      {...props}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--text-dim)]">
          {label}
        </span>
        {typeof delta === 'number' ? (
          <MetricDelta value={delta} unit={deltaUnit} polarity={deltaPolarity} />
        ) : null}
      </div>
      <div className="flex items-baseline justify-between gap-2">
        <MonoNumber
          value={value}
          decimals={decimals}
          unit={unit}
          className="text-[20px] font-light tracking-[-0.02em]"
        />
        {note ? <span className="font-mono text-[11px] text-[var(--text-dim)]">{note}</span> : null}
      </div>
    </div>
  );
}
