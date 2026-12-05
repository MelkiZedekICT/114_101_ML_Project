'use client';

import * as React from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface DataColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right';
  numeric?: boolean;
  sortValue?: (row: T) => number | string;
  render: (row: T) => React.ReactNode;
  widthClass?: string;
}

export interface DataTableProps<T> {
  rows: readonly T[];
  columns: readonly DataColumn<T>[];
  getRowId: (row: T) => string;
  isPinnedRow?: (row: T) => boolean;
  initialSortKey?: string;
  initialSortDir?: 'asc' | 'desc';
  maxHeightClass?: string;
  caption?: string;
  className?: string;
}

export function DataTable<T>({
  rows,
  columns,
  getRowId,
  isPinnedRow,
  initialSortKey,
  initialSortDir = 'desc',
  maxHeightClass = 'max-h-[420px]',
  caption,
  className,
}: DataTableProps<T>) {
  const [sortKey, setSortKey] = React.useState<string | null>(initialSortKey ?? null);
  const [sortDir, setSortDir] = React.useState<'asc' | 'desc'>(initialSortDir);

  function handleSort(key: string) {
    if (sortKey !== key) {
      setSortKey(key);
      setSortDir('desc');
      return;
    }
    if (sortDir === 'desc') {
      setSortDir('asc');
      return;
    }
    setSortKey(null);
  }

  const sortedRows = React.useMemo(() => {
    const pinned: T[] = [];
    const rest: T[] = [];
    for (const r of rows) {
      if (isPinnedRow?.(r)) {
        pinned.push(r);
      } else {
        rest.push(r);
      }
    }

    if (sortKey) {
      const col = columns.find((c) => c.key === sortKey);
      if (col?.sortValue) {
        const getter = col.sortValue;
        rest.sort((a, b) => {
          const av = getter(a);
          const bv = getter(b);
          const cmp =
            typeof av === 'number' && typeof bv === 'number'
              ? av - bv
              : String(av).localeCompare(String(bv));
          return sortDir === 'asc' ? cmp : -cmp;
        });
      }
    }

    return [...pinned, ...rest];
  }, [rows, columns, isPinnedRow, sortKey, sortDir]);

  return (
    <div
      className={cn(
        'overflow-auto rounded-[6px] border border-[var(--border)] bg-[var(--surface)]',
        maxHeightClass,
        className,
      )}
    >
      <table className="w-full border-collapse text-[12px]">
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        <thead className="sticky top-0 z-10 bg-[var(--surface)]">
          <tr className="h-7 border-b border-[var(--border-strong)]">
            {columns.map((col) => {
              const isSorted = sortKey === col.key;
              const sortable = Boolean(col.sortValue);
              const ariaSort: 'ascending' | 'descending' | 'none' = !sortable
                ? 'none'
                : isSorted
                  ? sortDir === 'asc'
                    ? 'ascending'
                    : 'descending'
                  : 'none';

              return (
                <th
                  key={col.key}
                  scope="col"
                  aria-sort={sortable ? ariaSort : undefined}
                  className={cn(
                    'whitespace-nowrap px-2.5 font-medium uppercase tracking-[0.08em] text-[10px] text-[var(--text-dim)]',
                    col.align === 'right' ? 'text-right' : 'text-left',
                    col.widthClass,
                  )}
                >
                  {sortable ? (
                    <button
                      type="button"
                      onClick={() => handleSort(col.key)}
                      className={cn(
                        'inline-flex h-6 items-center gap-1 rounded-[4px] hover:text-[var(--text)]',
                        col.align === 'right' && 'flex-row-reverse',
                      )}
                    >
                      <span>{col.header}</span>
                      {isSorted ? (
                        sortDir === 'asc' ? (
                          <ArrowUp className="h-3 w-3 text-[var(--text)]" strokeWidth={1.5} />
                        ) : (
                          <ArrowDown className="h-3 w-3 text-[var(--text)]" strokeWidth={1.5} />
                        )
                      ) : (
                        <ArrowUpDown
                          className="h-3 w-3 text-[var(--text-mute)]"
                          strokeWidth={1.5}
                        />
                      )}
                    </button>
                  ) : (
                    <span>{col.header}</span>
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sortedRows.map((row) => {
            const pinned = Boolean(isPinnedRow?.(row));
            return (
              <tr
                key={getRowId(row)}
                className={cn(
                  'h-7 border-b border-[var(--border)] transition-colors duration-150 hover:bg-[var(--surface-2)]',
                  pinned && 'bg-[var(--surface-2)] border-b-[var(--border-strong)]',
                )}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn(
                      'h-7 whitespace-nowrap px-2.5 py-0',
                      col.align === 'right' ? 'text-right' : 'text-left',
                      col.numeric && 'font-mono tabular-nums',
                    )}
                  >
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
