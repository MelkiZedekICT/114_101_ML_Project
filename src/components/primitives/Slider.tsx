'use client';

import * as React from 'react';
import * as SliderPrimitive from '@radix-ui/react-slider';
import { cn } from '@/lib/utils';
import { MonoNumber } from './MonoNumber';

export interface SliderProps {
  id?: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  decimals?: number;
  onValueChange: (value: number) => void;
  disabled?: boolean;
  className?: string;
}

export function Slider({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  decimals = 0,
  onValueChange,
  disabled = false,
  className,
}: SliderProps) {
  const generatedId = React.useId();
  const controlId = id ?? generatedId;

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={controlId} className="text-[12px] text-[var(--text-dim)]">
          {label}
        </label>
        <MonoNumber value={value} decimals={decimals} unit={unit} className="text-[12px]" />
      </div>
      <SliderPrimitive.Root
        id={controlId}
        aria-label={label}
        value={[value]}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        onValueChange={(vals) => {
          const next = vals[0];
          if (typeof next === 'number') onValueChange(next);
        }}
        className="relative flex h-4 w-full touch-none select-none items-center"
      >
        <SliderPrimitive.Track className="relative h-1 w-full grow overflow-hidden rounded-[999px] bg-[var(--border-strong)]">
          <SliderPrimitive.Range className="absolute h-full bg-[var(--text)]" />
        </SliderPrimitive.Track>
        <SliderPrimitive.Thumb className="block h-3.5 w-3.5 rounded-[4px] border border-[var(--text)] bg-[var(--bg)] transition-transform duration-150 hover:bg-[var(--surface-2)] focus-visible:outline-none" />
      </SliderPrimitive.Root>
    </div>
  );
}
