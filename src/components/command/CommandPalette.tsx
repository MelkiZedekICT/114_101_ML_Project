'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Command } from 'cmdk';
import { Compass, Download, Play, Search } from 'lucide-react';
import { PRIMARY_NAV_ROUTES } from '@/lib/routes';
import { useAppStore } from '@/store/appStore';
import { Kbd } from '@/components/primitives/Kbd';
import { RouteIcon } from '@/components/shell/IconRail';

export function CommandPalette() {
  const router = useRouter();
  const open = useAppStore((s) => s.commandPaletteOpen);
  const setOpen = useAppStore((s) => s.setCommandPaletteOpen);

  React.useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, setOpen]);

  function runAndClose(fn: () => void) {
    fn();
    setOpen(false);
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/80 transition-opacity duration-150" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed top-[14vh] left-1/2 z-50 w-[min(92vw,620px)] -translate-x-1/2 overflow-hidden rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)]"
        >
          <DialogPrimitive.Title className="sr-only">Stereo Command Palette</DialogPrimitive.Title>
          <Command className="flex flex-col bg-[var(--surface)] text-[var(--text)]">
            <div className="flex h-11 items-center gap-2.5 border-b border-[var(--border)] px-3">
              <Search className="h-4 w-4 shrink-0 text-[var(--text-dim)]" strokeWidth={1.5} />
              <Command.Input
                placeholder="Jump to a tab or simulator..."
                className="h-9 w-full bg-transparent text-[13px] text-[var(--text)] placeholder:text-[var(--text-mute)] focus:outline-none"
              />
              <Kbd>ESC</Kbd>
            </div>

            <Command.List className="max-h-[360px] overflow-y-auto p-1.5">
              <Command.Empty className="py-8 text-center font-mono text-[12px] text-[var(--text-dim)]">
                No matching tab or command.
              </Command.Empty>

              <Command.Group
                heading="4 Workspace Tabs"
                className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.08em] [&_[cmdk-group-heading]]:text-[var(--text-dim)]"
              >
                {PRIMARY_NAV_ROUTES.map((route) => (
                  <Command.Item
                    key={route.path}
                    value={`${route.label} ${route.path} ${route.description}`}
                    onSelect={() => runAndClose(() => router.push(route.path))}
                    className="flex h-8 cursor-pointer items-center justify-between rounded-[5px] px-2 text-[12px] text-[var(--text)] aria-selected:bg-[var(--surface-2)]"
                  >
                    <div className="flex items-center gap-2.5">
                      <RouteIcon name={route.icon} className="text-[var(--text-dim)]" />
                      <span>{route.label}</span>
                      <span className="font-mono text-[10px] text-[var(--text-mute)]">
                        {route.path}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-dim)]">
                        {route.phase}
                      </span>
                      {route.shortcut ? <Kbd>{route.shortcut}</Kbd> : null}
                    </div>
                  </Command.Item>
                ))}
              </Command.Group>

              <Command.Separator className="my-1 h-px bg-[var(--border)]" />

              <Command.Group
                heading="Quick Actions"
                className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.08em] [&_[cmdk-group-heading]]:text-[var(--text-dim)]"
              >
                <Command.Item
                  value="import colab model run simulator easy medium hard"
                  onSelect={() => runAndClose(() => router.push('/techniques'))}
                  className="flex h-8 cursor-pointer items-center justify-between rounded-[5px] px-2 text-[12px] text-[var(--text)] aria-selected:bg-[var(--surface-2)]"
                >
                  <div className="flex items-center gap-2.5">
                    <Play className="h-3.5 w-3.5 text-[var(--text-dim)]" strokeWidth={1.5} />
                    <span>Import Colab Models &amp; Run 3-Path Simulator</span>
                  </div>
                </Command.Item>
                <Command.Item
                  value="base paper madi baba ali cnn cfs knn"
                  onSelect={() => runAndClose(() => router.push('/paper'))}
                  className="flex h-8 cursor-pointer items-center justify-between rounded-[5px] px-2 text-[12px] text-[var(--text)] aria-selected:bg-[var(--surface-2)]"
                >
                  <div className="flex items-center gap-2.5">
                    <Compass className="h-3.5 w-3.5 text-[var(--text-dim)]" strokeWidth={1.5} />
                    <span>Inspect Base Paper Comparison</span>
                  </div>
                </Command.Item>
                <Command.Item
                  value="full comparison export csv json"
                  onSelect={() => runAndClose(() => router.push('/comparison'))}
                  className="flex h-8 cursor-pointer items-center justify-between rounded-[5px] px-2 text-[12px] text-[var(--text)] aria-selected:bg-[var(--surface-2)]"
                >
                  <div className="flex items-center gap-2.5">
                    <Download className="h-3.5 w-3.5 text-[var(--text-dim)]" strokeWidth={1.5} />
                    <span>Full Comparison &amp; Export Results</span>
                  </div>
                </Command.Item>
              </Command.Group>
            </Command.List>

            <div className="flex h-8 items-center justify-between border-t border-[var(--border)] bg-[var(--bg)] px-3 font-mono text-[10px] text-[var(--text-dim)]">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <Kbd>↑↓</Kbd> Move
                </span>
                <span className="flex items-center gap-1">
                  <Kbd>↵</Kbd> Open
                </span>
              </div>
              <span>COLAB-TRAINED · CLIENT SIMULATOR</span>
            </div>
          </Command>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
