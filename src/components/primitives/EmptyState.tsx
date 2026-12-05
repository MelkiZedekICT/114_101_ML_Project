import * as React from 'react';
import { cn } from '@/lib/utils';
import { Badge } from './Badge';

export interface EmptyStateProps extends React.HTMLAttributes<HTMLDivElement> {
  icon?: React.ReactNode;
  phase?: string;
  title: string;
  description: string;
  deliverables?: readonly string[];
  action?: React.ReactNode;
}

export function EmptyState({
  icon,
  phase,
  title,
  description,
  deliverables,
  action,
  className,
  ...props
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-start justify-center gap-3 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-5',
        className,
      )}
      {...props}
    >
      <div className="flex items-center gap-2.5">
        {icon ? (
          <span className="flex h-7 w-7 items-center justify-center rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface-2)] text-[var(--text)]">
            {icon}
          </span>
        ) : null}
        {phase ? <Badge variant="muted">{phase}</Badge> : null}
      </div>
      <div className="flex flex-col gap-1">
        <h3 className="text-[15px] font-light tracking-[-0.01em] text-[var(--text)]">{title}</h3>
        <p className="max-w-2xl text-[13px] text-[var(--text-dim)]">{description}</p>
      </div>
      {deliverables && deliverables.length > 0 ? (
        <ul className="mt-1 flex flex-col gap-1 border-t border-[var(--border)] pt-3 text-[12px] text-[var(--text-dim)]">
          {deliverables.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-[999px] bg-[var(--text-dim)]" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}
