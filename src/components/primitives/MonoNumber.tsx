import * as React from 'react';
import { cn } from '@/lib/utils';

export interface MonoNumberProps extends React.HTMLAttributes<HTMLSpanElement> {
  value: number | string;
  decimals?: number;
  unit?: string;
  align?: 'left' | 'right';
}

export function MonoNumber({
  value,
  decimals,
  unit,
  align = 'left',
  className,
  ...props
}: MonoNumberProps) {
  const formatted =
    typeof value === 'number' && typeof decimals === 'number'
      ? value.toFixed(decimals)
      : String(value);

  return (
    <span
      className={cn(
        'font-mono tabular-nums text-[var(--text)]',
        align === 'right' && 'inline-block text-right',
        className,
      )}
      {...props}
    >
      {formatted}
      {unit ? <span className="ml-1 text-[var(--text-dim)]">{unit}</span> : null}
    </span>
  );
}
