'use client';

import * as React from 'react';
import * as SwitchPrimitive from '@radix-ui/react-switch';
import { cn } from '@/lib/utils';

export interface ToggleProps {
  id?: string;
  label: string;
  description?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}

export function Toggle({
  id,
  label,
  description,
  checked,
  onCheckedChange,
  disabled = false,
  className,
}: ToggleProps) {
  const generatedId = React.useId();
  const controlId = id ?? generatedId;

  return (
    <div className={cn('flex items-center justify-between gap-3', className)}>
      <label
        htmlFor={controlId}
        className={cn('flex flex-col gap-0.5 select-none', disabled && 'opacity-50')}
      >
        <span className="text-[12px] font-medium text-[var(--text)]">{label}</span>
        {description ? (
          <span className="text-[11px] text-[var(--text-dim)]">{description}</span>
        ) : null}
      </label>
      <SwitchPrimitive.Root
        id={controlId}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        className={cn(
          'relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-[999px] border border-[var(--border-strong)] bg-[var(--bg)] transition-colors duration-150 data-[state=checked]:border-[var(--text)] data-[state=checked]:bg-[var(--surface-2)] disabled:cursor-not-allowed disabled:opacity-50',
        )}
      >
        <SwitchPrimitive.Thumb className="pointer-events-none block h-3.5 w-3.5 translate-x-0.5 rounded-[999px] bg-[var(--text-dim)] transition-transform duration-150 data-[state=checked]:translate-x-[18px] data-[state=checked]:bg-[var(--text)]" />
      </SwitchPrimitive.Root>
    </div>
  );
}
