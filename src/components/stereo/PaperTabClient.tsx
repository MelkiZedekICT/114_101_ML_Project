'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight, Award, Check, Copy, ExternalLink, Trash2, Upload } from 'lucide-react';
import {
  BASE_PAPER_COLAB_URL,
  BASE_PAPER_MODELS,
  COLAB_EXPORT_SNIPPET,
  PAPER_PUBLISHED_BENCHMARKS,
  type TechniqueId,
} from '@/core/colab';
import { type ClassId } from '@/core/dataset/types';
import { rankBasePaperModels, useColabStore } from '@/store/colabStore';
import {
  Badge,
  ClassBadge,
  Panel,
  PanelHeader,
  StatTile,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/primitives';
import { AutonomousSimPanel } from './AutonomousSimPanel';

type PaperSubTab = 'm1' | 'm2' | 'm3' | 'compare';

const SUBTAB_TO_ID: Record<'m1' | 'm2' | 'm3', TechniqueId> = {
  m1: 'paper_m1_knn',
  m2: 'paper_m2_cnn',
  m3: 'paper_m3_cnn_cfs',
};

function ModelStagePane({ stage, techniqueId }: { stage: 1 | 2 | 3; techniqueId: TechniqueId }) {
  const models = useColabStore((s) => s.models);
  const simRuns = useColabStore((s) => s.simRuns);
  const importModelText = useColabStore((s) => s.importModelText);
  const removeModel = useColabStore((s) => s.removeModel);

  const [notice, setNotice] = React.useState<{ ok: boolean; msg: string } | null>(null);
  const fileRef = React.useRef<HTMLInputElement>(null);

  const meta = BASE_PAPER_MODELS.find((m) => m.id === techniqueId)!;
  const model = models[techniqueId] ?? null;
  const publishedRows = PAPER_PUBLISHED_BENCHMARKS.filter((r) => r.stage === stage);
  const modelRuns = simRuns.filter((r) => r.techniqueId === techniqueId);

  const handleUpload = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = await importModelText(text, techniqueId);
      setNotice({
        ok: true,
        msg: `Loaded "${parsed.name}" into ${meta.shortName} (${(parsed.metrics.accuracy * 100).toFixed(2)}% acc).`,
      });
    } catch (err) {
      setNotice({
        ok: false,
        msg: err instanceof Error ? err.message : String(err),
      });
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Stage Summary & Upload */}
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <h2 className="text-[15px] font-medium text-[var(--text)]">{meta.name}</h2>
              {model ? (
                <Badge variant={model.artifact ? 'ok' : 'warn'}>
                  {model.artifact ? 'IMPORTED & RUNNABLE' : 'METRICS ONLY'}
                </Badge>
              ) : (
                <Badge variant="muted">WAITING FOR COLAB JSON</Badge>
              )}
            </div>
            <p className="text-[12px] text-[var(--text-dim)]">{meta.summary}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleUpload(f);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--text)] bg-[var(--surface-2)] px-3 text-[12px] font-medium text-[var(--text)]"
            >
              <Upload className="h-3.5 w-3.5" strokeWidth={1.5} />
              Upload JSON for Stage {stage}
            </button>
            {model ? (
              <button
                type="button"
                onClick={() => void removeModel(techniqueId)}
                className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[var(--border)] px-2.5 text-[11px] text-[var(--text-dim)] hover:text-[var(--bad)]"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                Clear
              </button>
            ) : null}
          </div>
        </div>
        {notice ? (
          <div
            className={`border-t border-[var(--border)] px-4 py-2 font-mono text-[11px] ${
              notice.ok ? 'text-[var(--ok)]' : 'text-[var(--bad)]'
            }`}
          >
            {notice.msg}
          </div>
        ) : null}
      </Panel>

      {/* Colab Metrics vs Paper Benchmarks */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatTile
          label="Colab Accuracy"
          value={model ? model.metrics.accuracy * 100 : 0}
          decimals={2}
          unit="%"
          note={
            publishedRows[publishedRows.length - 1]
              ? `Paper 24s: ${publishedRows[publishedRows.length - 1]!.accuracyPct.toFixed(2)}%`
              : undefined
          }
        />
        <StatTile
          label="Macro-F1"
          value={model ? model.metrics.macroF1 * 100 : 0}
          decimals={2}
          unit="%"
          note="Rare Left-Turn balanced"
        />
        <StatTile
          label="Kept Rows"
          value={model?.metrics.reducedRows ?? 0}
          note={`Paper: ${publishedRows.map((r) => r.reducedRows ?? '-').join(' / ')}`}
        />
        <StatTile
          label="Selected Attrs"
          value={model?.metrics.selectedFeatures ?? 0}
          note={`Paper: ${publishedRows.map((r) => r.selectedAttrs ?? '-').join(' / ')}`}
        />
        <StatTile
          label="Predict Time"
          value={model?.metrics.predictTimeMs ?? 0}
          decimals={3}
          unit="ms"
          note={`${modelRuns.length} path run(s)`}
        />
      </div>

      {/* Published Benchmark for this Stage + Confusion Matrix */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        <Panel className="lg:col-span-6">
          <PanelHeader
            title={`Published Paper Targets · Model ${stage}`}
            subtitle="Madi & Baba-Ali (2019) Tables 2, 3 & 5"
          />
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[12px]">
              <thead>
                <tr className="border-b border-[var(--border)] text-[10px] uppercase tracking-[0.08em] text-[var(--text-dim)]">
                  <th className="px-3 py-2">Dataset</th>
                  <th className="px-2 py-2 text-right">Accuracy</th>
                  <th className="px-2 py-2 text-right">Kept Rows</th>
                  <th className="px-2 py-2 text-right">Attrs</th>
                  <th className="px-2 py-2 text-right">Test (s)</th>
                  <th className="px-3 py-2 text-right">Speedup</th>
                </tr>
              </thead>
              <tbody>
                {publishedRows.map((r, idx) => (
                  <tr key={idx} className="border-b border-[var(--border)] last:border-b-0">
                    <td className="px-3 py-2 font-mono text-[11px] text-[var(--text)]">
                      {r.dataset}
                    </td>
                    <td className="px-2 py-2 text-right font-mono tabular-nums text-[var(--text)]">
                      {r.accuracyPct.toFixed(2)}%
                    </td>
                    <td className="px-2 py-2 text-right font-mono tabular-nums text-[var(--text-dim)]">
                      {r.reducedRows ?? '5,456'}
                    </td>
                    <td className="px-2 py-2 text-right font-mono tabular-nums text-[var(--text-dim)]">
                      {r.selectedAttrs ?? 'All'}
                    </td>
                    <td className="px-2 py-2 text-right font-mono tabular-nums text-[var(--text-dim)]">
                      {r.testTimeSec.toFixed(2)}s
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-[var(--ok)]">
                      {r.speedup ?? '1x'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel className="lg:col-span-6">
          <PanelHeader
            title={`Stage ${stage} Confusion Matrix`}
            subtitle={model ? model.name : 'Upload JSON above to inspect class confusion'}
          />
          {model?.metrics.confusionMatrix ? (
            <div className="overflow-x-auto p-3">
              <table className="w-full border-collapse text-[12px]">
                <thead>
                  <tr>
                    <th className="p-1 text-left text-[10px] text-[var(--text-mute)]">True\Pred</th>
                    {[0, 1, 2, 3].map((c) => (
                      <th key={c} className="p-1 text-center">
                        <ClassBadge classId={c as ClassId} compact />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {model.metrics.confusionMatrix.map((row, rIdx) => (
                    <tr key={rIdx} className="border-t border-[var(--border)]">
                      <td className="p-1">
                        <ClassBadge classId={rIdx as ClassId} compact />
                      </td>
                      {row.map((val, cIdx) => (
                        <td
                          key={cIdx}
                          className="border border-[var(--border)] p-1.5 text-right font-mono tabular-nums text-[var(--text)]"
                        >
                          {val}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-4 text-[12px] text-[var(--text-dim)]">
              Upload your Stage {stage} Colab JSON (`{techniqueId}.json`) to view its 4 x 4
              confusion matrix.
            </div>
          )}
        </Panel>
      </div>

      {/* Autonomous 3-Path Robot Simulation pinned to this Base Paper Model */}
      <AutonomousSimPanel
        fixedTechniqueId={techniqueId}
        title={`Model ${stage} Autonomous Simulation · Easy / Medium / Hard Paths`}
      />
    </div>
  );
}

export function PaperTabClient() {
  const models = useColabStore((s) => s.models);
  const simRuns = useColabStore((s) => s.simRuns);
  const basePaperColabUrl = useColabStore((s) => s.basePaperColabUrl);
  const hydrate = useColabStore((s) => s.hydrate);
  const setBasePaperColabUrl = useColabStore((s) => s.setBasePaperColabUrl);
  const importSessionBundle = useColabStore((s) => s.importSessionBundle);

  const [activeSubTab, setActiveSubTab] = React.useState<PaperSubTab>('compare');
  const [urlInput, setUrlInput] = React.useState<string>(BASE_PAPER_COLAB_URL);
  const [showHelper, setShowHelper] = React.useState<boolean>(false);
  const [copied, setCopied] = React.useState<boolean>(false);
  const [batchNotice, setBatchNotice] = React.useState<string | null>(null);
  const batchFileRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    void hydrate().then(() => {
      const saved = useColabStore.getState().basePaperColabUrl;
      if (saved) setUrlInput(saved);
    });
  }, [hydrate]);

  const { entries, best } = React.useMemo(
    () => rankBasePaperModels(models, simRuns),
    [models, simRuns],
  );

  const uploadedCount = entries.filter((e) => e.model !== null).length;

  const handleBatchUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    let count = 0;
    try {
      for (const file of Array.from(files)) {
        const txt = await file.text();
        count += await importSessionBundle(txt);
      }
      setBatchNotice(`Imported ${count} Base Paper model(s) into Stage 1-3 sub-tabs.`);
    } catch (err) {
      setBatchNotice(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Header & Base Paper Colab Link */}
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-3">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <h1 className="text-[16px] font-medium tracking-[-0.01em] text-[var(--text)]">
                2. Base Paper Models · Madi &amp; Baba-Ali (2019)
              </h1>
              <Badge variant={uploadedCount === 3 ? 'ok' : 'warn'}>
                {uploadedCount} / 3 MODELS READY
              </Badge>
            </div>
            <p className="text-[12px] text-[var(--text-dim)]">
              Inspect, test, and intercompare all 3 Base Paper models (1st: Standard KNN, 2nd:
              KNN+CNN, 3rd: KNN+CNN+CFS) from your Colab notebook to find the best performer.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={batchFileRef}
              type="file"
              accept=".json"
              multiple
              className="hidden"
              onChange={(e) => {
                void handleBatchUpload(e.target.files);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => batchFileRef.current?.click()}
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--text)] bg-[var(--surface-2)] px-3 text-[12px] font-medium text-[var(--text)]"
            >
              <Upload className="h-3.5 w-3.5" strokeWidth={1.5} />
              Upload Paper JSONs
            </button>
            <button
              type="button"
              onClick={() => setShowHelper((s) => !s)}
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-[12px] text-[var(--text-dim)] hover:text-[var(--text)]"
            >
              {showHelper ? 'Hide Export Code' : 'Colab Export Helper'}
            </button>
            <Link
              href="/differences"
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--border)] px-3 text-[12px] text-[var(--text-dim)] hover:text-[var(--text)]"
            >
              What We Did Differently
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
            </Link>
          </div>
        </div>

        {/* Linked Base Paper Colab Row */}
        <div className="flex flex-wrap items-center gap-2 px-4 py-2.5">
          <label
            htmlFor="base-paper-colab-url"
            className="text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--text-dim)]"
          >
            Base Paper Colab
          </label>
          <input
            id="base-paper-colab-url"
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            className="h-8 min-w-[260px] flex-1 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 font-mono text-[12px] text-[var(--text)] outline-none focus:border-[var(--border-strong)]"
          />
          <button
            type="button"
            onClick={() => void setBasePaperColabUrl(urlInput)}
            className="inline-flex h-8 items-center rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface-2)] px-3 text-[12px] text-[var(--text)]"
          >
            Save
          </button>
          <a
            href={basePaperColabUrl || BASE_PAPER_COLAB_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--text)] bg-[var(--bg)] px-3 text-[12px] font-medium text-[var(--text)] hover:bg-[var(--surface-2)]"
          >
            Open Base Paper Colab
            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
          </a>
        </div>

        {batchNotice ? (
          <div className="border-t border-[var(--border)] px-4 py-2 font-mono text-[11px] text-[var(--ok)]">
            {batchNotice}
          </div>
        ) : null}

        {showHelper ? (
          <div className="border-t border-[var(--border)] bg-[var(--bg)] p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] text-[var(--text-dim)]">
                Export your 3 Base Paper models using technique_id{' '}
                <code className="font-mono text-[var(--text)]">&quot;paper_m1_knn&quot;</code>,{' '}
                <code className="font-mono text-[var(--text)]">&quot;paper_m2_cnn&quot;</code>,{' '}
                <code className="font-mono text-[var(--text)]">&quot;paper_m3_cnn_cfs&quot;</code>{' '}
                (or upload any JSON directly into each sub-tab):
              </span>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(COLAB_EXPORT_SNIPPET);
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1800);
                }}
                className="inline-flex h-7 items-center gap-1 rounded-[4px] border border-[var(--border-strong)] px-2.5 text-[11px] text-[var(--text)]"
              >
                {copied ? (
                  <Check className="h-3 w-3 text-[var(--ok)]" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                {copied ? 'Copied' : 'Copy Code'}
              </button>
            </div>
            <pre className="max-h-56 overflow-auto rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-3 font-mono text-[11px] leading-[1.45] text-[var(--text)]">
              {COLAB_EXPORT_SNIPPET}
            </pre>
          </div>
        ) : null}
      </Panel>

      {/* 4 Sub-Tabs: 1st Model | 2nd Model | 3rd Model | Inter-Compare & Best */}
      <Tabs value={activeSubTab} onValueChange={(v) => setActiveSubTab(v as PaperSubTab)}>
        <TabsList className="flex flex-wrap">
          <TabsTrigger value="m1">
            1st Model (KNN Baseline){' '}
            {models.paper_m1_knn ? (
              <Badge variant="ok" className="ml-1">
                {(models.paper_m1_knn.metrics.accuracy * 100).toFixed(1)}%
              </Badge>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="m2">
            2nd Model (KNN + CNN){' '}
            {models.paper_m2_cnn ? (
              <Badge variant="ok" className="ml-1">
                {(models.paper_m2_cnn.metrics.accuracy * 100).toFixed(1)}%
              </Badge>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="m3">
            3rd Model (KNN + CNN + CFS){' '}
            {models.paper_m3_cnn_cfs ? (
              <Badge variant="ok" className="ml-1">
                {(models.paper_m3_cnn_cfs.metrics.accuracy * 100).toFixed(1)}%
              </Badge>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="compare">Inter-Compare &amp; Best Model</TabsTrigger>
        </TabsList>

        <TabsContent value="m1">
          <ModelStagePane stage={1} techniqueId={SUBTAB_TO_ID.m1} />
        </TabsContent>

        <TabsContent value="m2">
          <ModelStagePane stage={2} techniqueId={SUBTAB_TO_ID.m2} />
        </TabsContent>

        <TabsContent value="m3">
          <ModelStagePane stage={3} techniqueId={SUBTAB_TO_ID.m3} />
        </TabsContent>

        <TabsContent value="compare" className="flex flex-col gap-3">
          {/* Best Model Winner Banner */}
          <Panel>
            <PanelHeader
              title="Base Paper Inter-Comparison Winner"
              subtitle="Ranked by Accuracy (45%) + Macro-F1 (25%) + Predict Speed (15%) + Autonomous Path Score (15%)"
            />
            <div className="p-4">
              {best ? (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-[6px] border border-[var(--ok)] bg-[var(--surface-2)] p-4">
                  <div className="flex items-start gap-3">
                    <Award className="mt-0.5 h-5 w-5 shrink-0 text-[var(--ok)]" strokeWidth={1.5} />
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge variant="ok">BEST BASE PAPER MODEL</Badge>
                        <span className="font-mono text-[11px] text-[var(--text-dim)]">
                          Composite Score {best.compositeScore.toFixed(1)} / 100
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-[15px] font-medium text-[var(--text)]">
                        {best.model!.name} (Stage {best.stage})
                      </h3>
                      <p className="mt-1 text-[12px] text-[var(--text-dim)]">
                        Accuracy {(best.model!.metrics.accuracy * 100).toFixed(2)}% · Macro-F1{' '}
                        {(best.model!.metrics.macroF1 * 100).toFixed(2)}% · Predict{' '}
                        {(best.model!.metrics.predictTimeMs ?? 0).toFixed(3)} ms · Kept Rows{' '}
                        {best.model!.metrics.reducedRows ?? 'All'}
                        {best.bestPathScore !== null
                          ? ` · Best Path ${best.bestPathScore}/100`
                          : ''}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveSubTab(best.stage === 1 ? 'm1' : best.stage === 2 ? 'm2' : 'm3')
                    }
                    className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--text)] bg-[var(--bg)] px-3 text-[12px] text-[var(--text)]"
                  >
                    Open Winner Sub-Tab
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </button>
                </div>
              ) : (
                <div className="rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-4 text-[12px] text-[var(--text-dim)]">
                  Upload your Colab JSON exports into the{' '}
                  <strong className="text-[var(--text)]">1st Model</strong>,{' '}
                  <strong className="text-[var(--text)]">2nd Model</strong>, and{' '}
                  <strong className="text-[var(--text)]">3rd Model</strong> sub-tabs to
                  automatically intercompare your Base Paper runs and declare the best model. (In
                  the published paper,
                  <strong className="text-[var(--text)]"> 3rd Model (KNN + CNN + CFS)</strong> wins
                  with 98.69% on 4 sensors / 92.57% on 24 sensors and 8x–12x speedup.)
                </div>
              )}
            </div>
          </Panel>

          {/* 3-Model Inter-Comparison Table */}
          <Panel>
            <PanelHeader
              title="1st vs 2nd vs 3rd Base Paper Models (Your Colab Results)"
              subtitle="Click any row to open its model tab and run it on Easy / Medium / Hard paths"
            />
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[12px]">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[10px] uppercase tracking-[0.08em] text-[var(--text-dim)]">
                    <th className="px-3 py-2">Model Stage</th>
                    <th className="px-2 py-2">Status</th>
                    <th className="px-2 py-2 text-right">Accuracy</th>
                    <th className="px-2 py-2 text-right">Macro-F1</th>
                    <th className="px-2 py-2 text-right">Kept Rows</th>
                    <th className="px-2 py-2 text-right">Attrs</th>
                    <th className="px-2 py-2 text-right">Predict (ms)</th>
                    <th className="px-2 py-2 text-right">Path Score</th>
                    <th className="px-3 py-2 text-right">Rank Score</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((entry) => {
                    const isBest = best?.id === entry.id;
                    const tabKey: PaperSubTab =
                      entry.stage === 1 ? 'm1' : entry.stage === 2 ? 'm2' : 'm3';
                    return (
                      <tr
                        key={entry.id}
                        onClick={() => setActiveSubTab(tabKey)}
                        className={`cursor-pointer border-b border-[var(--border)] last:border-b-0 ${
                          isBest ? 'bg-[var(--surface-2)]' : 'hover:bg-[var(--surface-2)]'
                        }`}
                      >
                        <td className="px-3 py-2 font-medium text-[var(--text)]">
                          {entry.model ? entry.model.name : entry.label}
                          {isBest ? (
                            <Badge variant="ok" className="ml-2">
                              BEST
                            </Badge>
                          ) : null}
                        </td>
                        <td className="px-2 py-2">
                          {entry.model ? (
                            <Badge variant={entry.model.artifact ? 'ok' : 'warn'}>
                              {entry.model.artifact ? 'READY' : 'METRICS'}
                            </Badge>
                          ) : (
                            <Badge variant="muted">PENDING</Badge>
                          )}
                        </td>
                        <td className="px-2 py-2 text-right font-mono tabular-nums text-[var(--text)]">
                          {entry.model
                            ? `${(entry.model.metrics.accuracy * 100).toFixed(2)}%`
                            : '—'}
                        </td>
                        <td className="px-2 py-2 text-right font-mono tabular-nums text-[var(--text-dim)]">
                          {entry.model ? `${(entry.model.metrics.macroF1 * 100).toFixed(2)}%` : '—'}
                        </td>
                        <td className="px-2 py-2 text-right font-mono tabular-nums text-[var(--text-dim)]">
                          {entry.model?.metrics.reducedRows ?? '—'}
                        </td>
                        <td className="px-2 py-2 text-right font-mono tabular-nums text-[var(--text-dim)]">
                          {entry.model?.metrics.selectedFeatures ?? '—'}
                        </td>
                        <td className="px-2 py-2 text-right font-mono tabular-nums text-[var(--text-dim)]">
                          {entry.model?.metrics.predictTimeMs !== undefined
                            ? entry.model.metrics.predictTimeMs.toFixed(3)
                            : '—'}
                        </td>
                        <td className="px-2 py-2 text-right font-mono tabular-nums text-[var(--text)]">
                          {entry.bestPathScore !== null ? `${entry.bestPathScore}/100` : '—'}
                        </td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums text-[var(--text)]">
                          {entry.model ? entry.compositeScore.toFixed(1) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>

          {/* Visual Accuracy Comparison Bars across the 3 Models */}
          <Panel>
            <PanelHeader
              title="Accuracy Comparison · 1st vs 2nd vs 3rd Base Paper Models"
              subtitle="White bar = Your Colab Accuracy · Dashed yellow marker = Paper 24s target (92.57%)"
            />
            <div className="flex flex-col gap-3 p-3">
              {entries.map((entry) => {
                const accPct = entry.model ? entry.model.metrics.accuracy * 100 : 0;
                const paperTarget = entry.stage === 1 ? 88.17 : entry.stage === 2 ? 90.52 : 92.57;
                return (
                  <div key={entry.id} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-[var(--text)]">{entry.label}</span>
                      <span className="font-mono text-[var(--text-dim)]">
                        {entry.model ? `Colab ${accPct.toFixed(2)}%` : 'Not uploaded'} · Paper 24s:{' '}
                        {paperTarget.toFixed(2)}%
                      </span>
                    </div>
                    <div className="relative h-3.5 w-full overflow-hidden rounded-[3px] border border-[var(--border)] bg-[var(--bg)]">
                      <div
                        className="h-full bg-[#fafafa]"
                        style={{ width: `${Math.min(100, accPct)}%` }}
                      />
                      <div
                        className="absolute inset-y-0 border-l border-dashed border-[var(--warn)]"
                        style={{ left: `${paperTarget}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Panel>

          {/* Published Paper Summary Table */}
          <Panel>
            <PanelHeader
              title="Reference: Published Madi & Baba-Ali (2019) Tables 3 & 5"
              subtitle="Full published metrics across 2, 4, and 24 ultrasonic sensors"
            />
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[12px]">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[10px] uppercase tracking-[0.08em] text-[var(--text-dim)]">
                    <th className="px-3 py-2">Stage &amp; Method</th>
                    <th className="px-2 py-2">Dataset</th>
                    <th className="px-2 py-2 text-right">Accuracy</th>
                    <th className="px-2 py-2 text-right">Reduced Rows</th>
                    <th className="px-2 py-2 text-right">Selected Attrs</th>
                    <th className="px-2 py-2 text-right">Test Time</th>
                    <th className="px-3 py-2 text-right">Speedup</th>
                  </tr>
                </thead>
                <tbody>
                  {PAPER_PUBLISHED_BENCHMARKS.map((row, i) => (
                    <tr
                      key={i}
                      className={`border-b border-[var(--border)] last:border-b-0 ${
                        row.stage === 3 ? 'bg-[var(--surface-2)]' : ''
                      }`}
                    >
                      <td className="px-3 py-2 font-medium text-[var(--text)]">{row.method}</td>
                      <td className="px-2 py-2 font-mono text-[11px] text-[var(--text-dim)]">
                        {row.dataset}
                      </td>
                      <td className="px-2 py-2 text-right font-mono tabular-nums text-[var(--text)]">
                        {row.accuracyPct.toFixed(2)}%
                      </td>
                      <td className="px-2 py-2 text-right font-mono tabular-nums text-[var(--text-dim)]">
                        {row.reducedRows ?? '5,456'}
                      </td>
                      <td className="px-2 py-2 text-right font-mono tabular-nums text-[var(--text-dim)]">
                        {row.selectedAttrs ?? 'All'}
                      </td>
                      <td className="px-2 py-2 text-right font-mono tabular-nums text-[var(--text-dim)]">
                        {row.testTimeSec.toFixed(2)}s
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums text-[var(--ok)]">
                        {row.speedup ?? '1x'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </TabsContent>
      </Tabs>
    </div>
  );
}
