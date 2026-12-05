import * as React from 'react';
import { cn } from '@/lib/utils';

export interface PanelHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export function PanelHeader({ title, subtitle, actions, className, ...props }: PanelHeaderProps) {
  return (
    <div
      className={cn(
        'flex min-h-9 items-center justify-between gap-2 border-b border-[var(--border)] px-3 py-1.5',
        className,
      )}
      {...props}
    >
      <div className="flex min-w-0 items-baseline gap-2">
        <h2 className="truncate text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--text-dim)]">
          {title}
        </h2>
        {subtitle ? (
          <span className="truncate font-mono text-[11px] text-[var(--text-mute)]">{subtitle}</span>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-1.5">{actions}</div> : null}
    </div>
  );
}
