import * as React from 'react';
import { cn } from '@/lib/utils';

export interface PanelProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'elevated' | 'inset';
}

const SURFACE_CLASS: Record<NonNullable<PanelProps['variant']>, string> = {
  default: 'bg-[var(--surface)]',
  elevated: 'bg-[var(--surface-2)]',
  inset: 'bg-[var(--bg)]',
};

export function Panel({ variant = 'default', className, children, ...props }: PanelProps) {
  return (
    <div
      className={cn(
        'rounded-[6px] border border-[var(--border)]',
        SURFACE_CLASS[variant],
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
