import * as React from 'react';
import { cn } from '@/lib/utils';
import { NAV_CLASSES, type ClassId, type NavClassSpec } from '@/lib/tokens';

export type BadgeVariant = 'default' | 'muted' | 'strong' | 'ok' | 'warn' | 'bad';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  pill?: boolean;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: 'border-[var(--border-strong)] bg-[var(--surface-2)] text-[var(--text)]',
  muted: 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-dim)]',
  strong: 'border-[var(--text)] bg-[var(--surface-2)] text-[var(--text)]',
  ok: 'border-[var(--border-strong)] bg-[var(--surface-2)] text-[var(--ok)]',
  warn: 'border-[var(--border-strong)] bg-[var(--surface-2)] text-[var(--warn)]',
  bad: 'border-[var(--border-strong)] bg-[var(--surface-2)] text-[var(--bad)]',
};

export function Badge({
  variant = 'default',
  pill = true,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[10px] leading-none uppercase tracking-[0.08em]',
        pill ? 'rounded-[999px]' : 'rounded-[6px]',
        VARIANT_CLASSES[variant],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}

function ClassGlyph({ spec }: { spec: NavClassSpec }) {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" className="shrink-0">
      {spec.shape === 'triangle-up' ? (
        <polygon
          points="5,1.5 8.5,8.5 1.5,8.5"
          fill="none"
          stroke={spec.color}
          strokeWidth="1.25"
        />
      ) : null}
      {spec.shape === 'chevron-right' ? (
        <polyline points="3,2 7,5 3,8" fill="none" stroke={spec.color} strokeWidth="1.35" />
      ) : null}
      {spec.shape === 'double-right' ? (
        <g fill="none" stroke={spec.color} strokeWidth="1.25">
          <polyline points="1.5,2 5,5 1.5,8" />
          <polyline points="5,2 8.5,5 5,8" />
        </g>
      ) : null}
      {spec.shape === 'chevron-left' ? (
        <polyline points="7,2 3,5 7,8" fill="none" stroke={spec.color} strokeWidth="1.35" />
      ) : null}
    </svg>
  );
}

export interface ClassBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  classId: ClassId;
  compact?: boolean;
}

export function ClassBadge({ classId, compact = false, className, ...props }: ClassBadgeProps) {
  const spec = NAV_CLASSES[classId] ?? NAV_CLASSES[0]!;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[999px] border border-[var(--border-strong)] bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[10px] leading-none tracking-[0.04em]',
        className,
      )}
      style={{ color: spec.color }}
      {...props}
    >
      <ClassGlyph spec={spec} />
      <span>{compact ? spec.short : spec.name}</span>
    </span>
  );
}
