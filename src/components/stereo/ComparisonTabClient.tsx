'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight, Download, FileSpreadsheet, Image as ImageIcon, Upload } from 'lucide-react';
import { TECHNIQUES_CATALOG, type ColabImportedModel, type TechniqueId } from '@/core/colab';
import { CLASS_NAMES, type ClassId } from '@/core/dataset/types';
import { rankBasePaperModels, useColabStore, type StereoSessionBundle } from '@/store/colabStore';
import { Badge, ClassBadge, Panel, PanelHeader, StatTile } from '@/components/primitives';

function downloadText(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function csvEscape(v: string | number | boolean): string {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function buildConfusionSvg(model: ColabImportedModel): string {
  const cm = model.metrics.confusionMatrix ?? [
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ];
  const maxVal = Math.max(1, ...cm.flatMap((r) => [...r]));
  const cellW = 100;
  const cellH = 54;
  const left = 135;
  const top = 96;
  const width = left + cellW * 4 + 28;
  const height = top + cellH * 4 + 48;

  const cells: string[] = [];
  for (let r = 0; r < 4; r += 1) {
    cells.push(
      `<text x="${left - 10}" y="${top + r * cellH + 31}" text-anchor="end" fill="#a3a3a3" font-family="monospace" font-size="11">${CLASS_NAMES[r]!.replace('-Turn', '')}</text>`,
    );
    for (let c = 0; c < 4; c += 1) {
      const count = cm[r]?.[c] ?? 0;
      const gray = Math.round(14 + (count / maxVal) * 58);
      const x = left + c * cellW;
      const y = top + r * cellH;
      cells.push(
        `<rect x="${x}" y="${y}" width="${cellW}" height="${cellH}" fill="rgb(${gray},${gray},${gray})" stroke="#2e2e2e" stroke-width="1"/>`,
      );
      cells.push(
        `<text x="${x + cellW / 2}" y="${y + 32}" text-anchor="middle" fill="#fafafa" font-family="monospace" font-size="14">${count}</text>`,
      );
    }
  }

  const colHeaders = CLASS_NAMES.map(
    (name, c) =>
      `<text x="${left + c * cellW + cellW / 2}" y="${top - 12}" text-anchor="middle" fill="#a3a3a3" font-family="monospace" font-size="10">${name.replace('-Turn', '')}</text>`,
  ).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" fill="#000000"/>
  <text x="20" y="32" fill="#fafafa" font-family="sans-serif" font-size="15" font-weight="600">STEREO · ${model.name}</text>
  <text x="20" y="52" fill="#a3a3a3" font-family="monospace" font-size="11">Accuracy ${(model.metrics.accuracy * 100).toFixed(2)}% · Macro-F1 ${(model.metrics.macroF1 * 100).toFixed(2)}%</text>
  ${colHeaders}
  ${cells.join('\n  ')}
</svg>`;
}

export function ComparisonTabClient() {
  const models = useColabStore((s) => s.models);
  const simRuns = useColabStore((s) => s.simRuns);
  const colabUrl = useColabStore((s) => s.colabUrl);
  const hydrate = useColabStore((s) => s.hydrate);
  const importSessionBundle = useColabStore((s) => s.importSessionBundle);
  const clearSimRuns = useColabStore((s) => s.clearSimRuns);

  const [inspectId, setInspectId] = React.useState<TechniqueId>('paper_m3_cnn_cfs');
  const [importMsg, setImportMsg] = React.useState<string | null>(null);
  const fileRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const importedList = TECHNIQUES_CATALOG.map((cat) => ({
    cat,
    model: models[cat.id] ?? null,
    bestEasy: simRuns.find((r) => r.techniqueId === cat.id && r.difficulty === 'easy') ?? null,
    bestMed: simRuns.find((r) => r.techniqueId === cat.id && r.difficulty === 'medium') ?? null,
    bestHard: simRuns.find((r) => r.techniqueId === cat.id && r.difficulty === 'hard') ?? null,
  }));

  const readyModels = importedList.filter((x) => x.model !== null);
  const { best: bestPaperEntry } = React.useMemo(
    () => rankBasePaperModels(models, simRuns),
    [models, simRuns],
  );
  const paperModel = bestPaperEntry?.model ?? models.paper_m3_cnn_cfs ?? null;
  const bestOurModel =
    importedList
      .filter((x) => !x.cat.isBasePaper && x.model !== null)
      .sort((a, b) => (b.model?.metrics.accuracy ?? 0) - (a.model?.metrics.accuracy ?? 0))[0]
      ?.model ?? null;

  const inspectModel =
    models[inspectId] ?? readyModels.find((x) => x.model !== null)?.model ?? null;

  const handleExportComparisonCsv = () => {
    const header = [
      'order',
      'techniqueId',
      'name',
      'family',
      'status',
      'accuracyPct',
      'macroF1Pct',
      'balancedAccuracyPct',
      'leftTurnF1Pct',
      'trainTimeMs',
      'predictTimeMs',
      'easyScore',
      'mediumScore',
      'hardScore',
    ];
    const rows = importedList.map(({ cat, model, bestEasy, bestMed, bestHard }) =>
      [
        cat.order,
        cat.id,
        cat.name,
        cat.family,
        model ? 'Imported' : 'Pending',
        model ? (model.metrics.accuracy * 100).toFixed(2) : '',
        model ? (model.metrics.macroF1 * 100).toFixed(2) : '',
        model ? (model.metrics.balancedAccuracy * 100).toFixed(2) : '',
        model?.metrics.perClassF1 ? (model.metrics.perClassF1[3] * 100).toFixed(2) : '',
        model?.metrics.trainTimeMs?.toFixed(2) ?? '',
        model?.metrics.predictTimeMs?.toFixed(4) ?? '',
        bestEasy ? bestEasy.score : '',
        bestMed ? bestMed.score : '',
        bestHard ? bestHard.score : '',
      ]
        .map(csvEscape)
        .join(','),
    );
    downloadText('stereo-full-comparison.csv', [header.join(','), ...rows].join('\n'), 'text/csv');
  };

  const handleExportSimCsv = () => {
    const header = [
      'timestampIso',
      'techniqueId',
      'techniqueName',
      'difficulty',
      'status',
      'laps',
      'collisions',
      'timeSimSec',
      'meanWallErrM',
      'switchRate',
      'score',
    ];
    const rows = simRuns.map((r) =>
      [
        r.timestampIso,
        r.techniqueId,
        r.techniqueName,
        r.difficulty,
        r.status,
        r.laps.toFixed(2),
        r.collisions,
        r.timeSim.toFixed(1),
        r.meanWallErr.toFixed(3),
        r.switchRate.toFixed(2),
        r.score,
      ]
        .map(csvEscape)
        .join(','),
    );
    downloadText('stereo-path-runs.csv', [header.join(','), ...rows].join('\n'), 'text/csv');
  };

  const handleExportSessionBundle = () => {
    const bundle: StereoSessionBundle = {
      format: 'stereo-colab-session-v1',
      exportedAtIso: new Date().toISOString(),
      colabUrl,
      models,
      simRuns,
    };
    downloadText('stereo-session-bundle.json', JSON.stringify(bundle, null, 2), 'application/json');
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Header + Export Actions */}
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex flex-col gap-1">
            <h1 className="text-[16px] font-medium tracking-[-0.01em] text-[var(--text)]">
              4. Full Comparison · All 9 Techniques vs Base Paper
            </h1>
            <p className="text-[12px] text-[var(--text-dim)]">
              Side-by-side accuracy, Macro-F1, inference speed, confusion matrix, and Easy / Medium
              / Hard autonomous path performance across every technique.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  void f.text().then(async (txt) => {
                    try {
                      const n = await importSessionBundle(txt);
                      setImportMsg(`Imported ${n} model(s) from ${f.name}.`);
                    } catch (err) {
                      setImportMsg(err instanceof Error ? err.message : String(err));
                    }
                  });
                }
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg)] px-2.5 text-[11px] text-[var(--text)]"
            >
              <Upload className="h-3.5 w-3.5" strokeWidth={1.5} />
              Import Bundle
            </button>
            <button
              type="button"
              onClick={handleExportComparisonCsv}
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--text)] bg-[var(--surface-2)] px-2.5 text-[11px] font-medium text-[var(--text)]"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" strokeWidth={1.5} />
              Export Comparison CSV
            </button>
            <button
              type="button"
              disabled={simRuns.length === 0}
              onClick={handleExportSimCsv}
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg)] px-2.5 text-[11px] text-[var(--text)] disabled:opacity-40"
            >
              Path Runs CSV
            </button>
            <button
              type="button"
              onClick={handleExportSessionBundle}
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg)] px-2.5 text-[11px] text-[var(--text)]"
            >
              <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
              Session JSON
            </button>
          </div>
        </div>
        {importMsg ? (
          <div className="border-t border-[var(--border)] px-4 py-2 font-mono text-[11px] text-[var(--ok)]">
            {importMsg}
          </div>
        ) : null}
      </Panel>

      {/* Top KPI Summary */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Uploaded Models" value={readyModels.length} note="of 10 slots" />
        <StatTile
          label="Best Technique Acc"
          value={bestOurModel ? bestOurModel.metrics.accuracy * 100 : 0}
          decimals={2}
          unit="%"
          note={bestOurModel ? bestOurModel.name : 'Waiting for Colab'}
        />
        <StatTile
          label="Colab PaperKNN Acc"
          value={paperModel ? paperModel.metrics.accuracy * 100 : 0}
          decimals={2}
          unit="%"
          note="Paper 24s target: 92.57%"
        />
        <StatTile label="Path Sim Runs" value={simRuns.length} note="Easy / Medium / Hard" />
      </div>

      {/* Unified Table: All 9 Techniques + Base Paper */}
      <Panel>
        <PanelHeader
          title="All 9 Techniques vs Base Paper Approach"
          subtitle="Published Paper 24s target: 92.57% (CNN+CFS+KNN) · 4s target: 98.69%"
          actions={
            <Link
              href="/techniques"
              className="inline-flex h-6 items-center gap-1 rounded-[4px] border border-[var(--border)] px-2 text-[11px] text-[var(--text-dim)] hover:text-[var(--text)]"
            >
              Upload / Run Sim
              <ArrowRight className="h-3 w-3" strokeWidth={1.5} />
            </Link>
          }
        />
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[12px]">
            <thead>
              <tr className="border-b border-[var(--border)] text-[10px] uppercase tracking-[0.08em] text-[var(--text-dim)]">
                <th className="px-3 py-2">#</th>
                <th className="px-2 py-2">Technique</th>
                <th className="px-2 py-2">Status</th>
                <th className="px-2 py-2 text-right">Accuracy</th>
                <th className="px-2 py-2 text-right">Macro-F1</th>
                <th className="px-2 py-2 text-right">Left-Turn F1</th>
                <th className="px-2 py-2 text-right">Predict (ms)</th>
                <th className="px-2 py-2 text-right">Easy</th>
                <th className="px-2 py-2 text-right">Med</th>
                <th className="px-3 py-2 text-right">Hard</th>
              </tr>
            </thead>
            <tbody>
              {importedList.map(({ cat, model, bestEasy, bestMed, bestHard }) => (
                <tr
                  key={cat.id}
                  onClick={() => setInspectId(cat.id)}
                  className={`cursor-pointer border-b border-[var(--border)] last:border-b-0 ${
                    cat.isBasePaper
                      ? 'bg-[var(--surface-2)]'
                      : inspectModel?.techniqueId === cat.id
                        ? 'bg-[var(--surface)]'
                        : 'hover:bg-[var(--surface-2)]'
                  }`}
                >
                  <td className="px-3 py-2 font-mono text-[11px] text-[var(--text-mute)]">
                    {cat.order}
                  </td>
                  <td className="px-2 py-2 font-medium text-[var(--text)]">
                    {cat.name}
                    {cat.isBasePaper ? (
                      <Badge variant="warn" className="ml-2">
                        PAPER
                      </Badge>
                    ) : null}
                  </td>
                  <td className="px-2 py-2">
                    {model ? (
                      <Badge variant={model.artifact ? 'ok' : 'warn'}>
                        {model.artifact ? 'READY' : 'METRICS'}
                      </Badge>
                    ) : (
                      <Badge variant="muted">PENDING</Badge>
                    )}
                  </td>
                  <td className="px-2 py-2 text-right font-mono tabular-nums text-[var(--text)]">
                    {model ? `${(model.metrics.accuracy * 100).toFixed(2)}%` : '—'}
                  </td>
                  <td className="px-2 py-2 text-right font-mono tabular-nums text-[var(--text-dim)]">
                    {model ? `${(model.metrics.macroF1 * 100).toFixed(2)}%` : '—'}
                  </td>
                  <td className="px-2 py-2 text-right font-mono tabular-nums text-[var(--text-dim)]">
                    {model?.metrics.perClassF1
                      ? `${(model.metrics.perClassF1[3] * 100).toFixed(1)}%`
                      : '—'}
                  </td>
                  <td className="px-2 py-2 text-right font-mono tabular-nums text-[var(--text-dim)]">
                    {model?.metrics.predictTimeMs !== undefined
                      ? `${model.metrics.predictTimeMs.toFixed(3)}`
                      : '—'}
                  </td>
                  <td className="px-2 py-2 text-right font-mono tabular-nums text-[var(--text)]">
                    {bestEasy ? `${bestEasy.score}` : '—'}
                  </td>
                  <td className="px-2 py-2 text-right font-mono tabular-nums text-[var(--text)]">
                    {bestMed ? `${bestMed.score}` : '—'}
                  </td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums text-[var(--text)]">
                    {bestHard ? `${bestHard.score}` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      {/* Monochrome Accuracy Bar Chart + Confusion Matrix */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        <Panel className="lg:col-span-6">
          <PanelHeader
            title="Accuracy vs Macro-F1 Comparison"
            subtitle="Dashed line marks Paper 24-Sensor Champion (92.57%)"
          />
          <div className="p-3">
            {readyModels.length === 0 ? (
              <div className="py-10 text-center text-[12px] text-[var(--text-dim)]">
                Import at least one Colab JSON file in Tab 1 to plot Accuracy and Macro-F1 bars.
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {readyModels.map(({ cat, model }) => {
                  const acc = (model!.metrics.accuracy || 0) * 100;
                  const f1 = (model!.metrics.macroF1 || 0) * 100;
                  return (
                    <div key={cat.id} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-medium text-[var(--text)]">{cat.shortName}</span>
                        <span className="font-mono text-[var(--text-dim)]">
                          Acc {acc.toFixed(1)}% · F1 {f1.toFixed(1)}%
                        </span>
                      </div>
                      <div className="relative h-3 w-full overflow-hidden rounded-[3px] border border-[var(--border)] bg-[var(--bg)]">
                        <div
                          className="h-full bg-[#fafafa]"
                          style={{ width: `${Math.min(100, acc)}%` }}
                        />
                        <div
                          title="Paper 24s Benchmark (92.57%)"
                          className="absolute inset-y-0 border-l border-dashed border-[var(--warn)]"
                          style={{ left: '92.57%' }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </Panel>

        <Panel className="lg:col-span-6">
          <PanelHeader
            title="Confusion Matrix Inspector"
            subtitle={inspectModel ? inspectModel.name : 'Select any imported row above'}
            actions={
              inspectModel ? (
                <button
                  type="button"
                  onClick={() =>
                    downloadText(
                      `${inspectModel.techniqueId}-confusion.svg`,
                      buildConfusionSvg(inspectModel),
                      'image/svg+xml',
                    )
                  }
                  className="inline-flex h-6 items-center gap-1 rounded-[4px] border border-[var(--border-strong)] px-2 text-[10px] text-[var(--text)]"
                >
                  <ImageIcon className="h-3 w-3" strokeWidth={1.5} />
                  SVG
                </button>
              ) : undefined
            }
          />
          {inspectModel?.metrics.confusionMatrix ? (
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
                  {inspectModel.metrics.confusionMatrix.map((row, rIdx) => (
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
              Upload a Colab JSON model containing{' '}
              <code className="font-mono">confusionMatrix</code> to inspect per-class counts here.
            </div>
          )}
        </Panel>
      </div>

      {/* Recorded Autonomous Path Log */}
      {simRuns.length > 0 ? (
        <Panel>
          <PanelHeader
            title={`Autonomous Path History (${simRuns.length})`}
            actions={
              <button
                type="button"
                onClick={() => void clearSimRuns()}
                className="text-[11px] text-[var(--text-dim)] hover:text-[var(--bad)]"
              >
                Clear History
              </button>
            }
          />
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[12px]">
              <thead>
                <tr className="border-b border-[var(--border)] text-[10px] uppercase tracking-[0.08em] text-[var(--text-dim)]">
                  <th className="px-3 py-2">Technique</th>
                  <th className="px-2 py-2">Path</th>
                  <th className="px-2 py-2">Outcome</th>
                  <th className="px-2 py-2 text-right">Laps</th>
                  <th className="px-2 py-2 text-right">Collisions</th>
                  <th className="px-3 py-2 text-right">Score</th>
                </tr>
              </thead>
              <tbody>
                {simRuns.slice(0, 15).map((r) => (
                  <tr key={r.id} className="border-b border-[var(--border)] last:border-b-0">
                    <td className="px-3 py-1.5 font-medium text-[var(--text)]">
                      {r.techniqueName}
                    </td>
                    <td className="px-2 py-1.5 font-mono text-[11px] uppercase text-[var(--text-dim)]">
                      {r.difficulty}
                    </td>
                    <td className="px-2 py-1.5">
                      <Badge variant={r.status === 'success' ? 'ok' : 'bad'}>{r.status}</Badge>
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono tabular-nums text-[var(--text)]">
                      {r.laps.toFixed(2)}
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono tabular-nums text-[var(--text-dim)]">
                      {r.collisions}
                    </td>
                    <td className="px-3 py-1.5 text-right font-mono tabular-nums text-[var(--text)]">
                      {r.score}/100
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : null}
    </div>
  );
}
