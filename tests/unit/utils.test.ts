import { describe, expect, it } from 'vitest';
import { clamp, formatDelta, formatUtcTimestamp } from '@/lib/utils';
import { PRIMARY_NAV_ROUTES, ROUTES, getRouteMeta } from '@/lib/routes';

describe('utility helpers', () => {
  it('formats signed numeric deltas cleanly', () => {
    expect(formatDelta(2.4, '%', 2)).toBe('+2.40 %');
    expect(formatDelta(-0.125, 'ms', 2)).toBe('-0.13 ms');
    expect(formatDelta(0, '', 2)).toBe('0.00');
  });

  it('formats deterministic UTC timestamps', () => {
    const d = new Date('2026-12-02T10:05:09.000Z');
    expect(formatUtcTimestamp(d)).toBe('2026-12-02 10:05:09 UTC');
  });

  it('clamps numeric values within bounds', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-3, 0, 10)).toBe(0);
    expect(clamp(19, 0, 10)).toBe(10);
  });
});

describe('route registry integrity', () => {
  it('defines strictly the 4 workspace tabs plus hidden Home launcher', () => {
    expect(ROUTES).toHaveLength(5);
    expect(PRIMARY_NAV_ROUTES).toHaveLength(4);
    expect(PRIMARY_NAV_ROUTES.map((r) => r.path)).toEqual([
      '/techniques',
      '/paper',
      '/differences',
      '/comparison',
    ]);
    expect(getRouteMeta('/').hidden).toBe(true);
    expect(getRouteMeta('/techniques/').path).toBe('/techniques');
  });
});
