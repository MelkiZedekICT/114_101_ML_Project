'use client';

import * as React from 'react';
import { cn, clamp } from '@/lib/utils';

export interface SplitPaneProps {
  left: React.ReactNode;
  right: React.ReactNode;
  initialRatio?: number;
  minRatio?: number;
  maxRatio?: number;
  className?: string;
}

export function SplitPane({
  left,
  right,
  initialRatio = 62,
  minRatio = 35,
  maxRatio = 80,
  className,
}: SplitPaneProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [ratio, setRatio] = React.useState(initialRatio);
  const [dragging, setDragging] = React.useState(false);

  React.useEffect(() => {
    if (!dragging) return;
    function onPointerMove(e: PointerEvent) {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return;
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      setRatio(clamp(pct, minRatio, maxRatio));
    }
    function onPointerUp() {
      setDragging(false);
    }
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [dragging, minRatio, maxRatio]);

  return (
    <div
      ref={containerRef}
      className={cn('flex h-full min-h-0 flex-col gap-2 lg:flex-row lg:gap-0', className)}
    >
      <div className="min-h-0 min-w-0 flex-1 lg:flex-none" style={{ flexBasis: `${ratio}%` }}>
        {left}
      </div>
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize workspace panels"
        aria-valuenow={Math.round(ratio)}
        aria-valuemin={minRatio}
        aria-valuemax={maxRatio}
        tabIndex={0}
        onPointerDown={() => setDragging(true)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') setRatio((r) => clamp(r - 2, minRatio, maxRatio));
          if (e.key === 'ArrowRight') setRatio((r) => clamp(r + 2, minRatio, maxRatio));
        }}
        className="hidden w-2 shrink-0 cursor-col-resize items-center justify-center lg:flex"
      >
        <div
          className={cn(
            'h-12 w-px transition-colors duration-150',
            dragging ? 'bg-[var(--text)]' : 'bg-[var(--border-strong)] hover:bg-[var(--text-dim)]',
          )}
        />
      </div>
      <div className="min-h-0 min-w-0 flex-1">{right}</div>
    </div>
  );
}
