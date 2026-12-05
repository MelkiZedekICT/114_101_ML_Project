import * as React from 'react';
import { cn } from '@/lib/utils';

export function Kbd({ className, children, ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <kbd
      className={cn(
        'inline-flex items-center justify-center rounded-[4px] border border-[var(--border-strong)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px] leading-none text-[var(--text-dim)]',
        className,
      )}
      {...props}
    >
      {children}
    </kbd>
  );
}
