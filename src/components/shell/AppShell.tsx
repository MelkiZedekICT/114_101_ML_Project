'use client';

import * as React from 'react';
import { TooltipProvider } from '@/components/primitives/Tooltip';
import { StatusBar } from './StatusBar';
import { IconRail } from './IconRail';
import { CommandPalette } from '@/components/command/CommandPalette';

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <TooltipProvider>
      <div className="flex h-dvh w-full flex-col overflow-hidden bg-[var(--bg)] text-[var(--text)]">
        <StatusBar />
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          <IconRail />
          <main className="min-h-0 min-w-0 flex-1 overflow-y-auto">{children}</main>
        </div>
        <CommandPalette />
      </div>
    </TooltipProvider>
  );
}
