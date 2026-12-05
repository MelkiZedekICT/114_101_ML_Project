'use client';

import * as React from 'react';
import { Check, Copy } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface CodeBlockProps {
  code: string;
  language?: string;
  showLineNumbers?: boolean;
  className?: string;
}

export function CodeBlock({
  code,
  language = 'text',
  showLineNumbers = true,
  className,
}: CodeBlockProps) {
  const [copied, setCopied] = React.useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  const lines = code.split('\n');

  return (
    <div
      className={cn(
        'overflow-hidden rounded-[6px] border border-[var(--border)] bg-[var(--bg)]',
        className,
      )}
    >
      <div className="flex h-8 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-3">
        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--text-dim)]">
          {language}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy code to clipboard"
          className="inline-flex h-6 items-center gap-1 rounded-[4px] border border-[var(--border)] bg-[var(--surface-2)] px-2 font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-dim)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:text-[var(--text)]"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-[var(--ok)]" strokeWidth={1.5} />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" strokeWidth={1.5} />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-[12px] leading-[1.55] text-[var(--text)]">
        <code>
          {lines.map((line, idx) => (
            <div key={idx} className="table-row">
              {showLineNumbers ? (
                <span className="table-cell select-none pr-4 text-right text-[var(--text-mute)]">
                  {idx + 1}
                </span>
              ) : null}
              <span className="table-cell whitespace-pre">{line}</span>
            </div>
          ))}
        </code>
      </pre>
    </div>
  );
}
