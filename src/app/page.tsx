'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight, BarChart3, Code2, FileCheck2, Layers, Search } from 'lucide-react';
import { Kbd } from '@/components/primitives/Kbd';
import { useAppStore } from '@/store/appStore';

const TABS = [
  {
    href: '/techniques',
    title: '1. Techniques & Sim',
    desc: 'Link Google Colab, run pre-loaded Random Forest & Base Paper models, or upload your 9 trained techniques across Easy / Medium / Hard mazes.',
    Icon: Code2,
  },
  {
    href: '/paper',
    title: '2. Base Paper Comparison',
    desc: 'Inspect Madi & Baba-Ali (2019) CNN + CFS + KNN targets across all 3 pre-loaded Base Paper models and compare the winner.',
    Icon: FileCheck2,
  },
  {
    href: '/differences',
    title: '3. What We Did Differently',
    desc: 'See how our 9 techniques, Macro-F1 evaluation, and 3-maze autonomous simulator improve on the paper.',
    Icon: Layers,
  },
  {
    href: '/comparison',
    title: '4. Full Comparison',
    desc: 'Compare all 9 techniques against the Base Paper across accuracy, Macro-F1, speed, and maze scores.',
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
          Wall-following robot navigation platform comparing 9 ML techniques against the Madi &amp;
          Baba-Ali (2019) Base Paper across Easy, Medium, and Hard mazes.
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
        aria-label="Project authors and attribution"
        className="flex w-full max-w-2xl flex-col items-center justify-between gap-2 border-t border-[var(--border)] pt-4 text-[12px] sm:flex-row"
      >
        <div className="flex flex-wrap items-center justify-center gap-2 text-[var(--text)]">
          <span className="text-[11px] uppercase tracking-[0.08em] text-[var(--text-mute)]">
            Authors
          </span>
          <span className="font-medium">Yaswanth Melki Bolli</span>
          <span className="text-[var(--text-mute)]">&amp;</span>
          <span className="font-medium">Thota Balavardhan Sai</span>
        </div>
        <span className="font-mono text-[11px] text-[var(--text-dim)]">
          UCI SCITOS G5 · 5,456 scans
        </span>
      </footer>
    </div>
  );
}
