'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight, BarChart3, Code2, FileCheck2, Layers, Search } from 'lucide-react';
import { Kbd } from '@/components/primitives/Kbd';
import { MonoNumber } from '@/components/primitives/MonoNumber';
import { useAppStore } from '@/store/appStore';

const TABS = [
  {
    href: '/techniques',
    title: '1. Techniques & Sim',
    desc: 'Link Google Colab, upload your 9 trained techniques, and run self-driving robots on Easy / Medium / Hard paths.',
    Icon: Code2,
  },
  {
    href: '/paper',
    title: '2. Base Paper Comparison',
    desc: 'Inspect Madi & Baba-Ali (2019) CNN + CFS + KNN targets alongside your Research Paper model.',
    Icon: FileCheck2,
  },
  {
    href: '/differences',
    title: '3. What We Did Differently',
    desc: 'See how our 9 techniques, strict validation, and 3-path closed-loop robot simulation improve on the paper.',
    Icon: Layers,
  },
  {
    href: '/comparison',
    title: '4. Full Comparison',
    desc: 'Compare all 9 techniques against the Base Paper across accuracy, Macro-F1, speed, and path scores.',
    Icon: BarChart3,
  },
] as const;

export default function HomePage() {
  const setCommandPaletteOpen = useAppStore((s) => s.setCommandPaletteOpen);

  return (
    <div className="flex h-full min-h-[520px] flex-col items-center justify-between px-6 py-10">
      <div className="w-full max-w-3xl" />

      <section
        aria-label="Stereo workspace launcher"
        className="flex w-full max-w-2xl flex-col items-center text-center"
      >
        <h1 className="text-[48px] font-light tracking-[-0.04em] leading-none text-[var(--text)] sm:text-[60px]">
          STEREO
        </h1>
        <p className="mt-3 max-w-lg text-[13px] text-[var(--text-dim)]">
          Colab-trained robot navigation workbench comparing 9 ML techniques against the Madi &amp;
          Baba-Ali (2019) Base Paper across 3 autonomous paths.
        </p>

        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          aria-label="Search or run a command"
          className="mt-6 flex h-10 w-full max-w-lg items-center justify-between gap-3 rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-left transition-colors duration-150 hover:border-[var(--text)] hover:bg-[var(--surface-2)]"
        >
          <span className="flex items-center gap-2.5 text-[13px] text-[var(--text-dim)]">
            <Search className="h-4 w-4 text-[var(--text-dim)]" strokeWidth={1.5} />
            <span>Jump to a tab or simulator...</span>
          </span>
          <span className="flex items-center gap-1">
            <Kbd>Ctrl</Kbd>
            <Kbd>K</Kbd>
          </span>
        </button>

        <div className="mt-6 grid w-full grid-cols-1 gap-2.5 text-left sm:grid-cols-2">
          {TABS.map(({ href, title, desc, Icon }) => (
            <Link
              key={href}
              href={href}
              className="group flex flex-col justify-between gap-2 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-3.5 transition-colors duration-150 hover:border-[var(--text)] hover:bg-[var(--surface-2)]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-[13px] font-medium text-[var(--text)]">
                  <Icon className="h-4 w-4 text-[var(--text-dim)]" strokeWidth={1.5} />
                  {title}
                </span>
                <ArrowRight
                  className="h-3.5 w-3.5 text-[var(--text-mute)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--text)]"
                  strokeWidth={1.5}
                />
              </div>
              <p className="text-[12px] leading-relaxed text-[var(--text-dim)]">{desc}</p>
            </Link>
          ))}
        </div>
      </section>

      <footer
        aria-label="Platform specifications summary"
        className="w-full max-w-2xl border-t border-[var(--border)] pt-4"
      >
        <div className="grid grid-cols-1 gap-3 text-left sm:grid-cols-3">
          <div className="flex items-baseline justify-between border-b border-[var(--border)] pb-2 sm:flex-col sm:gap-1 sm:border-b-0 sm:pb-0">
            <span className="text-[10px] uppercase tracking-[0.08em] text-[var(--text-dim)]">
              Colab Techniques
            </span>
            <div className="flex items-baseline gap-2">
              <MonoNumber value="9 + 1" className="text-[13px]" />
              <span className="font-mono text-[10px] text-[var(--text-mute)]">
                OURS + BASE PAPER
              </span>
            </div>
          </div>

          <div className="flex items-baseline justify-between border-b border-[var(--border)] pb-2 sm:flex-col sm:gap-1 sm:border-b-0 sm:pb-0">
            <span className="text-[10px] uppercase tracking-[0.08em] text-[var(--text-dim)]">
              Autonomous Paths
            </span>
            <div className="flex items-baseline gap-2">
              <MonoNumber value={3} className="text-[13px]" />
              <span className="font-mono text-[10px] text-[var(--text-mute)]">
                EASY · MEDIUM · HARD
              </span>
            </div>
          </div>

          <div className="flex items-baseline justify-between sm:flex-col sm:gap-1">
            <span className="text-[10px] uppercase tracking-[0.08em] text-[var(--text-dim)]">
              Dataset
            </span>
            <div className="flex items-baseline gap-2">
              <MonoNumber value="5,456" className="text-[13px]" />
              <span className="font-mono text-[10px] text-[var(--text-mute)]">UCI 24/4/2</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
