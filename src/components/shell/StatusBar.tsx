'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Search } from 'lucide-react';
import { Kbd } from '@/components/primitives/Kbd';
import { MonoNumber } from '@/components/primitives/MonoNumber';
import { PRIMARY_NAV_ROUTES } from '@/lib/routes';
import { cn, formatUtcTimestamp } from '@/lib/utils';
import { useAppStore } from '@/store/appStore';

export function StatusBar() {
  const pathname = usePathname() || '/';
  const normalized = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  const engineStatus = useAppStore((s) => s.engineStatus);
  const runCounter = useAppStore((s) => s.runCounter);
  const setCommandPaletteOpen = useAppStore((s) => s.setCommandPaletteOpen);

  const [utcNow, setUtcNow] = React.useState<string>('---- -- -- --:--:-- UTC');

  React.useEffect(() => {
    const update = () => setUtcNow(formatUtcTimestamp(new Date()));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <header className="flex h-11 shrink-0 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-3">
      <div className="flex min-w-0 items-center gap-3">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 rounded-[4px] px-1 py-0.5 text-[12px] font-medium uppercase tracking-[0.16em] text-[var(--text)]"
        >
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-2.5 rounded-[2px] border border-[var(--text)] bg-[var(--bg)]"
          />
          <span>STEREO</span>
        </Link>

        <span aria-hidden="true" className="hidden h-3.5 w-px bg-[var(--border)] sm:block" />

        <nav aria-label="Main 4 tabs" className="hidden items-center gap-1 md:flex">
          {PRIMARY_NAV_ROUTES.map((route) => {
            const active = normalized === route.path;
            return (
              <Link
                key={route.path}
                href={route.path}
                className={cn(
                  'rounded-[6px] border px-2.5 py-1 text-[11px] font-medium transition-colors duration-150',
                  active
                    ? 'border-[var(--text)] bg-[var(--surface-2)] text-[var(--text)]'
                    : 'border-transparent text-[var(--text-dim)] hover:border-[var(--border)] hover:text-[var(--text)]',
                )}
              >
                {route.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <div className="hidden items-center gap-2 lg:flex">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--text-dim)]">
            <span
              aria-hidden="true"
              className="inline-block h-1.5 w-1.5 rounded-[999px] bg-[var(--ok)]"
            />
            <span>ENGINE {engineStatus}</span>
          </span>
          <span aria-hidden="true" className="h-3.5 w-px bg-[var(--border)]" />
          <span className="font-mono text-[11px] tabular-nums text-[var(--text-dim)]">
            {utcNow}
          </span>
          <span aria-hidden="true" className="h-3.5 w-px bg-[var(--border)]" />
          <span className="flex items-center gap-1 text-[10px] uppercase tracking-[0.08em] text-[var(--text-dim)]">
            <span>RUNS</span>
            <MonoNumber
              value={String(runCounter).padStart(3, '0')}
              className="text-[11px] text-[var(--text)]"
            />
          </span>
        </div>

        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          aria-label="Open command palette"
          className="inline-flex h-7 items-center gap-2 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg)] px-2 text-[11px] text-[var(--text-dim)] transition-colors duration-150 hover:border-[var(--text)] hover:text-[var(--text)]"
        >
          <Search className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span className="hidden sm:inline">Commands</span>
          <span className="flex items-center gap-0.5">
            <Kbd>Ctrl</Kbd>
            <Kbd>K</Kbd>
          </span>
        </button>
      </div>
    </header>
  );
}
