'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface GrayscaleHeatmapProps {
  rowLabels: readonly string[];
  colLabels: readonly string[];
  values: readonly (readonly number[])[];
  valueUnit?: string;
  className?: string;
}

function grayHexForIntensity(t: number): string {
  const clamped = Math.min(1, Math.max(0, t));
  const v = Math.round(clamped * 245);
  const hex = v.toString(16).padStart(2, '0');
  return `#${hex}${hex}${hex}`;
}

export function GrayscaleHeatmap({
  rowLabels,
  colLabels,
  values,
  valueUnit = '',
  className,
}: GrayscaleHeatmapProps) {
  const [hovered, setHovered] = React.useState<{
    row: string;
    col: string;
    value: number;
  } | null>(null);

  return (
    <div className={cn('flex flex-col gap-2.5', className)}>
      <div className="overflow-x-auto">
        <div className="inline-block min-w-full">
          <div
            className="grid gap-px bg-[var(--border)] p-px"
            style={{
              gridTemplateColumns: `88px repeat(${colLabels.length}, minmax(24px, 1fr))`,
            }}
          >
            <div className="flex h-6 items-center bg-[var(--surface)] px-2 font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-dim)]">
              CFG / ALG
            </div>
            {colLabels.map((col) => (
              <div
                key={col}
                className="flex h-6 items-center justify-center bg-[var(--surface)] px-1 font-mono text-[10px] text-[var(--text-dim)]"
              >
                {col}
              </div>
            ))}

            {rowLabels.map((rowLabel, rIdx) => (
              <React.Fragment key={rowLabel}>
                <div className="flex h-7 items-center bg-[var(--surface)] px-2 font-mono text-[10px] text-[var(--text)]">
                  {rowLabel}
                </div>
                {colLabels.map((colLabel, cIdx) => {
                  const val = values[rIdx]?.[cIdx] ?? 0;
                  const bg = grayHexForIntensity(val);
                  const textTone = val > 0.58 ? '#000000' : '#fafafa';
                  return (
                    <button
                      key={`${rowLabel}-${colLabel}`}
                      type="button"
                      onMouseEnter={() => setHovered({ row: rowLabel, col: colLabel, value: val })}
                      onFocus={() => setHovered({ row: rowLabel, col: colLabel, value: val })}
                      aria-label={`${rowLabel} ${colLabel}: ${val.toFixed(2)}${valueUnit}`}
                      className="flex h-7 items-center justify-center font-mono text-[10px] tabular-nums transition-opacity duration-150 hover:opacity-90"
                      style={{ backgroundColor: bg, color: textTone }}
                    >
                      {val.toFixed(2)}
                    </button>
                  );
                })}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[var(--border)] pt-2 font-mono text-[11px] text-[var(--text-dim)]">
        <span>
          {hovered
            ? `CELL [${hovered.row} x ${hovered.col}] = ${hovered.value.toFixed(3)}${valueUnit}`
            : 'Hover or focus a cell to inspect grayscale intensity'}
        </span>
        <div className="flex items-center gap-1.5">
          <span>0.00</span>
          <div className="flex h-2.5 w-20 overflow-hidden rounded-[2px] border border-[var(--border-strong)]">
            {[0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => (
              <span
                key={t}
                className="h-full flex-1"
                style={{ backgroundColor: grayHexForIntensity(t) }}
              />
            ))}
          </div>
          <span>1.00</span>
        </div>
      </div>
    </div>
  );
}
