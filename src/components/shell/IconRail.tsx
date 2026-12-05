'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  Code2,
  Compass,
  Database,
  Download,
  FileCheck2,
  Gauge,
  Layers,
  Palette,
  Radar,
  Terminal,
  Trophy,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { PRIMARY_NAV_ROUTES, type RouteIconName } from '@/lib/routes';
import { Kbd } from '@/components/primitives/Kbd';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/primitives/Tooltip';

const ICON_MAP: Record<
  RouteIconName,
  React.ComponentType<{ className?: string; strokeWidth?: number }>
> = {
  Terminal,
  Database,
  Radar,
  Layers,
  Code2,
  FileCheck2,
  BarChart3,
  Compass,
  Gauge,
  Trophy,
  Download,
  Palette,
};

export function RouteIcon({ name, className }: { name: RouteIconName; className?: string }) {
  const Icon = ICON_MAP[name];
  return <Icon className={cn('h-4 w-4', className)} strokeWidth={1.5} />;
}

export function IconRail() {
  const pathname = usePathname() || '/';
  const normalized = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');

  return (
    <nav
      aria-label="Primary workspace navigation"
      className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-[var(--border)] bg-[var(--surface)] px-2 py-1 md:w-12 md:flex-col md:overflow-x-visible md:overflow-y-auto md:border-r md:border-b-0 md:px-0 md:py-2"
    >
      {PRIMARY_NAV_ROUTES.map((route) => {
        const active = normalized === route.path;
        return (
          <Tooltip key={route.path}>
            <TooltipTrigger asChild>
              <Link
                href={route.path}
                aria-label={route.label}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border transition-[color,background-color,border-color] duration-150',
                  active
                    ? 'border-[var(--border-strong)] bg-[var(--surface-2)] text-[var(--text)]'
                    : 'border-transparent text-[var(--text-dim)] hover:border-[var(--border)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]',
                )}
              >
                {active ? (
                  <span
                    aria-hidden="true"
                    className="hidden md:block absolute -left-2 h-4 w-0.5 bg-[var(--text)]"
                  />
                ) : null}
                <RouteIcon name={route.icon} />
              </Link>
            </TooltipTrigger>
            <TooltipContent side="right">
              <span>{route.label}</span>
              <span className="font-mono text-[10px] text-[var(--text-dim)]">{route.phase}</span>
              {route.shortcut ? <Kbd>{route.shortcut}</Kbd> : null}
            </TooltipContent>
          </Tooltip>
        );
      })}
    </nav>
  );
}
