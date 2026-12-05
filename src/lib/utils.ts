import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function formatDelta(value: number, unit = '', decimals = 2): string {
  const fixed = Math.abs(value).toFixed(decimals);
  const sign = value > 0 ? '+' : value < 0 ? '-' : '';
  const suffix = unit ? ` ${unit}` : '';
  return `${sign}${fixed}${suffix}`;
}

export function formatUtcTimestamp(date: Date): string {
  const iso = date.toISOString();
  return `${iso.slice(0, 10)} ${iso.slice(11, 19)} UTC`;
}
