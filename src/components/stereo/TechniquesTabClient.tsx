'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Copy, Download, ExternalLink, Trash2, Upload } from 'lucide-react';
import { COLAB_EXPORT_SNIPPET, TECHNIQUES_CATALOG, type TechniqueId } from '@/core/colab';
import { useColabStore } from '@/store/colabStore';
import { Badge, Panel, PanelHeader } from '@/components/primitives';
import { AutonomousSimPanel } from './AutonomousSimPanel';

export function TechniquesTabClient() {
  const models = useColabStore((s) => s.models);
  const colabUrl = useColabStore((s) => s.colabUrl);
  const selectedTechniqueId = useColabStore((s) => s.selectedTechniqueId);
  const hydrate = useColabStore((s) => s.hydrate);
  const setColabUrl = useColabStore((s) => s.setColabUrl);
  const setSelectedTechniqueId = useColabStore((s) => s.setSelectedTechniqueId);
  const importSessionBundle = useColabStore((s) => s.importSessionBundle);
  const removeModel = useColabStore((s) => s.removeModel);

  const [urlInput, setUrlInput] = React.useState<string>('');
  const [urlSaved, setUrlSaved] = React.useState<boolean>(false);
  const [showSnippet, setShowSnippet] = React.useState<boolean>(false);
  const [copiedSnippet, setCopiedSnippet] = React.useState<boolean>(false);
  const [uploadNotice, setUploadNotice] = React.useState<{ ok: boolean; msg: string } | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    void hydrate().then(() => {
      const savedUrl = useColabStore.getState().colabUrl;
      if (savedUrl) setUrlInput(savedUrl);
    });
  }, [hydrate]);

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    let count = 0;
    try {
      for (const file of Array.from(files)) {
        const text = await file.text();
        count += await importSessionBundle(text);
      }
      setUploadNotice({ ok: true, msg: `Imported ${count} Colab model(s).` });
    } catch (err) {
      setUploadNotice({
        ok: false,
        msg: err instanceof Error ? err.message : String(err),
      });
    }
  };

  const handleSaveUrl = async () => {
    await setColabUrl(urlInput);
    setUrlSaved(true);
    window.setTimeout(() => setUrlSaved(false), 1800);
  };

  const handleCopySnippet = async () => {
    await navigator.clipboard.writeText(COLAB_EXPORT_SNIPPET);
    setCopiedSnippet(true);
    window.setTimeout(() => setCopiedSnippet(false), 1800);
  };

  const ourNine = TECHNIQUES_CATALOG.filter((t) => !t.isBasePaper);
  const paperModels = TECHNIQUES_CATALOG.filter((t) => t.isBasePaper);
  const importedCount = TECHNIQUES_CATALOG.filter((t) => Boolean(models[t.id])).length;

  return (
    <div className="flex flex-col gap-3">
      {/* Colab Link & Upload Strip */}
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-3">
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-2">
              <h1 className="text-[16px] font-medium tracking-[-0.01em] text-[var(--text)]">
                1. Training Techniques &amp; Colab Import
              </h1>
              <Badge variant={importedCount > 0 ? 'ok' : 'muted'}>
                {importedCount} / 12 IMPORTED
              </Badge>
            </div>
            <p className="text-[12px] text-[var(--text-dim)]">
              Train all 9 techniques + the Research Paper model in Google Colab, paste your Colab
              notebook link, upload the exported JSON files, and run the self-driving robot on Easy,
              Medium, and Hard paths.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              multiple
              className="hidden"
              onChange={(e) => {
                void handleFilesSelected(e.target.files);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--text)] bg-[var(--surface-2)] px-3 text-[12px] font-medium text-[var(--text)]"
            >
              <Upload className="h-3.5 w-3.5" strokeWidth={1.5} />
              Upload Colab JSON
            </button>
            <button
              type="button"
              onClick={() => setShowSnippet((s) => !s)}
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-[12px] text-[var(--text-dim)] hover:text-[var(--text)]"
            >
              {showSnippet ? 'Hide Colab Export Code' : 'Colab Export Helper'}
            </button>
            <a
              href="/data/sensor_readings_24.data"
              download="sensor_readings_24.data"
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 text-[11px] text-[var(--text-dim)] hover:text-[var(--text)]"
            >
              <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
              UCI 24 Data
            </a>
          </div>
        </div>

        {/* Colab URL Row */}
        <div className="flex flex-wrap items-center gap-2 px-4 py-2.5">
          <label
            htmlFor="colab-url-input"
            className="text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--text-dim)]"
          >
            Google Colab Link
          </label>
          <input
            id="colab-url-input"
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://colab.research.google.com/drive/..."
            className="h-8 min-w-[260px] flex-1 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 font-mono text-[12px] text-[var(--text)] outline-none focus:border-[var(--border-strong)]"
          />
          <button
            type="button"
            onClick={() => void handleSaveUrl()}
            className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface-2)] px-3 text-[12px] text-[var(--text)] hover:border-[var(--text)]"
          >
            {urlSaved ? (
              <>
                <Check className="h-3.5 w-3.5 text-[var(--ok)]" strokeWidth={1.5} />
                Saved
              </>
            ) : (
              'Save Link'
            )}
          </button>
          {colabUrl ? (
            <a
              href={colabUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 text-[11px] text-[var(--text-dim)] hover:text-[var(--text)]"
            >
              Open Notebook
              <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
            </a>
          ) : null}
        </div>

        {uploadNotice ? (
          <div
            className={`border-t border-[var(--border)] px-4 py-2 font-mono text-[11px] ${
              uploadNotice.ok ? 'text-[var(--ok)]' : 'text-[var(--bad)]'
            }`}
          >
            {uploadNotice.msg}
          </div>
        ) : null}

        {showSnippet ? (
          <div className="border-t border-[var(--border)] bg-[var(--bg)] p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] text-[var(--text-dim)]">
                Paste this function at the bottom of your Colab notebook to export any trained
                technique as a ready-to-upload JSON file:
              </span>
              <button
                type="button"
                onClick={() => void handleCopySnippet()}
                className="inline-flex h-7 items-center gap-1 rounded-[4px] border border-[var(--border-strong)] px-2.5 text-[11px] text-[var(--text)]"
              >
                {copiedSnippet ? (
                  <Check className="h-3 w-3 text-[var(--ok)]" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                {copiedSnippet ? 'Copied' : 'Copy Code'}
              </button>
            </div>
            <pre className="max-h-60 overflow-auto rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-3 font-mono text-[11px] leading-[1.45] text-[var(--text)]">
              {COLAB_EXPORT_SNIPPET}
            </pre>
          </div>
        ) : null}
      </Panel>

      {/* 9 Techniques Grid + Base Paper Card */}
      <Panel>
        <PanelHeader
          title="9 Selected Techniques + Research Paper Slot"
          subtitle="Click any technique to bind it to the autonomous robot simulator below"
          actions={
            <Link
              href="/comparison"
              className="inline-flex h-6 items-center gap-1 rounded-[4px] border border-[var(--border)] px-2 text-[11px] text-[var(--text-dim)] hover:text-[var(--text)]"
            >
              Full Comparison
              <ArrowRight className="h-3 w-3" strokeWidth={1.5} />
            </Link>
          }
        />
        <div className="grid grid-cols-1 gap-2 p-3 sm:grid-cols-2 lg:grid-cols-4">
          {[...ourNine, ...paperModels].map((item) => {
            const loaded = models[item.id];
            const selected = selectedTechniqueId === item.id;
            return (
              <div
                key={item.id}
                onClick={() => setSelectedTechniqueId(item.id as TechniqueId)}
                className={`flex cursor-pointer flex-col justify-between gap-2 rounded-[6px] border p-2.5 transition-colors ${
                  selected
                    ? 'border-[var(--text)] bg-[var(--surface-2)]'
                    : 'border-[var(--border)] bg-[var(--bg)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-[10px] uppercase text-[var(--text-mute)]">
                      #{item.order} · {item.family}
                    </span>
                    {loaded ? (
                      <Badge variant={loaded.artifact ? 'ok' : 'warn'}>
                        {loaded.artifact ? 'READY' : 'METRICS'}
                      </Badge>
                    ) : (
                      <Badge variant="muted">COLAB</Badge>
                    )}
                  </div>
                  <div className="mt-1 text-[12px] font-medium text-[var(--text)]">{item.name}</div>
                  <p className="mt-1 text-[11px] leading-snug text-[var(--text-dim)]">
                    {item.summary}
                  </p>
                </div>

                {loaded ? (
                  <div className="flex items-center justify-between border-t border-[var(--border)] pt-1.5 font-mono text-[11px]">
                    <span className="text-[var(--text)]">
                      Acc {(loaded.metrics.accuracy * 100).toFixed(1)}%
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void removeModel(item.id);
                      }}
                      title="Remove uploaded model"
                      className="text-[var(--text-mute)] hover:text-[var(--bad)]"
                    >
                      <Trash2 className="h-3 w-3" strokeWidth={1.5} />
                    </button>
                  </div>
                ) : (
                  <div className="border-t border-[var(--border)] pt-1.5 font-mono text-[10px] text-[var(--text-mute)]">
                    Export <code className="text-[var(--text-dim)]">{item.id}.json</code>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Panel>

      {/* Autonomous 3-Path Robot Simulator */}
      <AutonomousSimPanel />
    </div>
  );
}
