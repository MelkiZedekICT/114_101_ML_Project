import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getRouteMeta } from '@/lib/routes';
import { Badge, EmptyState, Kbd, Panel, PanelHeader, StatTile } from '@/components/primitives';
import { RouteIcon } from './IconRail';

export interface PlaceholderRouteViewProps {
  path: string;
}

export function PlaceholderRouteView({ path }: PlaceholderRouteViewProps) {
  const meta = getRouteMeta(path);

  return (
    <div className="flex h-full flex-col gap-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
        <div className="flex items-center gap-2.5">
          <h1 className="text-[18px] font-light tracking-[-0.02em] text-[var(--text)]">
            {meta.label}
          </h1>
          <Badge variant="muted">{meta.phase}</Badge>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px] text-[var(--text-dim)]">
          <span>ROUTE {meta.path}</span>
          <span aria-hidden="true">·</span>
          <span className="flex items-center gap-1">
            <Kbd>Ctrl K</Kbd> Palette
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatTile label="Target Phase" value={meta.phase} note="Master Sheet order" />
        <StatTile label="Execution Mode" value="BROWSER" note="Web Worker + Static Export" />
        <StatTile label="Seed Determinism" value="MULBERRY32" note="Zero data leakage" />
      </div>

      <Panel className="flex flex-1 flex-col">
        <PanelHeader
          title={`${meta.label} Workspace`}
          subtitle={`${meta.phase} deliverable`}
          actions={<Badge variant="default">PLACEHOLDER</Badge>}
        />
        <div className="flex flex-1 items-center justify-center p-4">
          <EmptyState
            icon={<RouteIcon name={meta.icon} />}
            phase={`Delivered in ${meta.phase}`}
            title={`${meta.label} module scheduled`}
            description={meta.description}
            deliverables={meta.deliverables}
            className="w-full max-w-2xl"
            action={
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/sim"
                  className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface-2)] px-3 text-[12px] text-[var(--text)] transition-colors duration-150 hover:border-[var(--text)]"
                >
                  <span>Inspect Simulator Preview</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                </Link>
                <Link
                  href="/"
                  className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[12px] text-[var(--text-dim)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:text-[var(--text)]"
                >
                  <span>Return Home</span>
                </Link>
              </div>
            }
          />
        </div>
      </Panel>
    </div>
  );
}
