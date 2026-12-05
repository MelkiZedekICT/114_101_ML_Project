'use client';

import * as React from 'react';
import { Pause, Play, RotateCcw, Save, StepForward } from 'lucide-react';
import { TECHNIQUES_CATALOG, type ColabImportedModel, type TechniqueId } from '@/core/colab';
import { CLASS_NAMES, type ClassId } from '@/core/dataset/types';
import {
  DEFAULT_ACTION_TABLE,
  buildColabRunRecord,
  cloneActionTable,
  computePathScore,
  createColabRunnerState,
  stepColabRunner,
  type ColabRunnerState,
} from '@/core/policy';
import {
  DEFAULT_CONTROL_HZ,
  DEFAULT_ROBOT_PARAMS,
  DEFAULT_SENSOR_MODEL,
  DIFFICULTY_PATHS,
  PHYSICS_DT,
  type DifficultyId,
} from '@/core/sim';
import { useAppStore } from '@/store/appStore';
import { useColabStore } from '@/store/colabStore';
import {
  Badge,
  ClassBadge,
  Panel,
  PanelHeader,
  SegmentedControl,
  Slider,
  StatTile,
} from '@/components/primitives';
import { SimCanvas } from '@/components/sim/SimCanvas';

const SPEED_OPTIONS = [
  { value: '1', label: '1x' },
  { value: '2', label: '2x' },
  { value: '4', label: '4x' },
  { value: '8', label: '8x' },
] as const;

export interface AutonomousSimPanelProps {
  fixedTechniqueId?: TechniqueId;
  title?: string;
}

export function AutonomousSimPanel({
  fixedTechniqueId,
  title = 'Autonomous Robot Simulation · 3 Paths (Easy / Medium / Hard)',
}: AutonomousSimPanelProps) {
  const models = useColabStore((s) => s.models);
  const actionTables = useColabStore((s) => s.actionTables);
  const selectedTechniqueId = useColabStore((s) => s.selectedTechniqueId);
  const setSelectedTechniqueId = useColabStore((s) => s.setSelectedTechniqueId);
  const updateActionTable = useColabStore((s) => s.updateActionTable);
  const resetActionTable = useColabStore((s) => s.resetActionTable);
  const recordSimRun = useColabStore((s) => s.recordSimRun);
  const simRuns = useColabStore((s) => s.simRuns);
  const recordIntentRun = useAppStore((s) => s.recordIntentRun);

  const activeTechId: TechniqueId = fixedTechniqueId ?? selectedTechniqueId;
  const activeModel: ColabImportedModel | null = models[activeTechId] ?? null;
  const activeCatalog = TECHNIQUES_CATALOG.find((t) => t.id === activeTechId)!;
  const activeTable = cloneActionTable(actionTables[activeTechId] ?? DEFAULT_ACTION_TABLE);

  const [difficulty, setDifficulty] = React.useState<DifficultyId>('easy');
  const [seed, setSeed] = React.useState<number>(42);
  const [controlHz, setControlHz] = React.useState<number>(DEFAULT_CONTROL_HZ);
  const [speedMult, setSpeedMult] = React.useState<string>('2');
  const [playing, setPlaying] = React.useState<boolean>(false);
  const [simError, setSimError] = React.useState<string | null>(null);

  const pathDef = DIFFICULTY_PATHS.find((p) => p.id === difficulty) ?? DIFFICULTY_PATHS[0]!;
  const arena = pathDef.arena;

  const [runner, setRunner] = React.useState<ColabRunnerState>(() =>
    createColabRunnerState(arena, seed),
  );
  const runnerRef = React.useRef<ColabRunnerState>(runner);
  const savedAutoRef = React.useRef<boolean>(false);

  const resetRunner = React.useCallback(
    (nextArena = arena, nextSeed = seed) => {
      const fresh = createColabRunnerState(nextArena, nextSeed);
      runnerRef.current = fresh;
      savedAutoRef.current = false;
      setRunner(fresh);
      setPlaying(false);
      setSimError(null);
    },
    [arena, seed],
  );

  const handleSelectDifficulty = (nextDiff: DifficultyId) => {
    setDifficulty(nextDiff);
    const nextPath = DIFFICULTY_PATHS.find((p) => p.id === nextDiff) ?? DIFFICULTY_PATHS[0]!;
    resetRunner(nextPath.arena, seed);
  };

  const handleSaveScore = React.useCallback(
    (snap: ColabRunnerState) => {
      if (!activeModel) return;
      const rec = buildColabRunRecord(snap, activeModel, difficulty, arena, seed);
      void recordSimRun(rec);
      recordIntentRun(`Sim ${activeModel.name} (${difficulty})`);
    },
    [activeModel, difficulty, arena, seed, recordSimRun, recordIntentRun],
  );

  React.useEffect(() => {
    if (!playing || !activeModel) return;
    let rafId = 0;
    let lastTs = performance.now();
    let accumulator = 0;
    const mult = Number(speedMult) || 2;

    const frame = (now: number) => {
      const elapsed = Math.min(0.1, (now - lastTs) / 1000) * mult;
      lastTs = now;
      accumulator += elapsed;

      const substeps = Math.min(14, Math.floor(accumulator / PHYSICS_DT));
      if (substeps > 0) {
        accumulator -= substeps * PHYSICS_DT;
        try {
          const next = stepColabRunner(
            runnerRef.current,
            activeModel,
            arena,
            activeTable,
            controlHz,
            substeps,
          );
          runnerRef.current = next;
          setRunner(next);

          if (next.sim.status !== 'running') {
            setPlaying(false);
            if (!savedAutoRef.current) {
              savedAutoRef.current = true;
              handleSaveScore(next);
            }
            return;
          }
        } catch (err) {
          setPlaying(false);
          setSimError(err instanceof Error ? err.message : String(err));
          return;
        }
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [playing, activeModel, arena, activeTable, controlHz, speedMult, handleSaveScore]);

  const handleStep = () => {
    if (!activeModel) return;
    setPlaying(false);
    try {
      const next = stepColabRunner(
        runnerRef.current,
        activeModel,
        arena,
        activeTable,
        controlHz,
        Math.max(1, Math.round(60 / controlHz)),
      );
      runnerRef.current = next;
      setRunner(next);
    } catch (err) {
      setSimError(err instanceof Error ? err.message : String(err));
    }
  };

  const canDrive = Boolean(activeModel?.artifact);
  const pathScore = computePathScore(runner.sim, arena);
  const goalDist = arena.goalZone
    ? Math.hypot(runner.sim.pose.x - arena.goalZone.x, runner.sim.pose.y - arena.goalZone.y)
    : null;
  const recentPathRuns = simRuns.filter((r) => r.techniqueId === activeTechId).slice(0, 6);

  const statusVariant =
    runner.sim.status === 'success'
      ? 'ok'
      : runner.sim.status === 'crashed' || runner.sim.status === 'stuck'
        ? 'bad'
        : runner.sim.status === 'timeout'
          ? 'warn'
          : 'default';

  return (
    <Panel>
      <PanelHeader
        title={title}
        subtitle={pathDef.difficultyNote}
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant={statusVariant}>{runner.sim.status.toUpperCase()}</Badge>
            <ClassBadge classId={runner.lastClass} compact />
          </div>
        }
      />

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--bg)] px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl
            label="Path difficulty"
            value={difficulty}
            onValueChange={handleSelectDifficulty}
            options={DIFFICULTY_PATHS.map((p) => ({ value: p.id, label: p.label }))}
          />

          {!fixedTechniqueId ? (
            <select
              aria-label="Select technique to run in simulator"
              value={activeTechId}
              onChange={(e) => {
                setSelectedTechniqueId(e.target.value as TechniqueId);
                resetRunner(arena, seed);
              }}
              className="h-8 rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-2 text-[12px] text-[var(--text)]"
            >
              {TECHNIQUES_CATALOG.map((item) => {
                const imported = Boolean(models[item.id]);
                const runnable = Boolean(models[item.id]?.artifact);
                return (
                  <option key={item.id} value={item.id}>
                    {item.order}. {item.shortName}{' '}
                    {runnable ? '(Ready)' : imported ? '(Metrics only)' : '(Not uploaded)'}
                  </option>
                );
              })}
            </select>
          ) : (
            <Badge variant={canDrive ? 'ok' : 'warn'}>
              {activeCatalog.shortName} ·{' '}
              {canDrive ? 'Colab Model Ready' : 'Waiting for Colab JSON'}
            </Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={!canDrive}
            onClick={() => {
              setSimError(null);
              setPlaying((p) => !p);
            }}
            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--text)] bg-[var(--surface-2)] px-3 text-[12px] font-medium text-[var(--text)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {playing ? (
              <>
                <Pause className="h-3.5 w-3.5" strokeWidth={1.5} />
                Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" strokeWidth={1.5} />
                Run Self-Driving
              </>
            )}
          </button>
          <button
            type="button"
            disabled={!canDrive}
            onClick={handleStep}
            className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 text-[11px] text-[var(--text-dim)] hover:text-[var(--text)] disabled:opacity-40"
          >
            <StepForward className="h-3.5 w-3.5" strokeWidth={1.5} />
            Step
          </button>
          <button
            type="button"
            onClick={() => resetRunner()}
            className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 text-[11px] text-[var(--text-dim)] hover:text-[var(--text)]"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
            Reset
          </button>
          <button
            type="button"
            disabled={!activeModel}
            onClick={() => handleSaveScore(runnerRef.current)}
            className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 text-[11px] text-[var(--text)] disabled:opacity-40"
          >
            <Save className="h-3.5 w-3.5" strokeWidth={1.5} />
            Record Score
          </button>
          <SegmentedControl
            label="Simulation speed"
            value={speedMult}
            onValueChange={setSpeedMult}
            options={SPEED_OPTIONS}
          />
        </div>
      </div>

      {!canDrive ? (
        <div className="border-b border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-[12px] text-[var(--text-dim)]">
          {activeModel ? (
            <span>
              <strong className="text-[var(--warn)]">Metrics-only file:</strong> Re-export{' '}
              <code className="font-mono">{activeTechId}.json</code> from Colab with the Stereo
              helper cell so the robot receives trained model weights to drive on Easy / Medium /
              Hard paths.
            </span>
          ) : (
            <span>
              Upload your Colab JSON for{' '}
              <strong className="text-[var(--text)]">{activeCatalog.name}</strong> above to enable
              autonomous self-driving on the Easy, Medium, and Hard paths.
            </span>
          )}
        </div>
      ) : null}

      {simError ? (
        <div className="border-b border-[var(--border)] px-3 py-2 font-mono text-[11px] text-[var(--bad)]">
          {simError}
        </div>
      ) : null}

      {/* Main Split: Canvas + Telemetry/ActionTable */}
      <div className="grid grid-cols-1 gap-3 p-3 lg:grid-cols-12">
        <div className="flex flex-col overflow-hidden rounded-[6px] border border-[var(--border)] lg:col-span-7">
          <div className="h-[360px]">
            <SimCanvas
              arena={arena}
              simState={runner.sim}
              runners={[
                {
                  label: activeModel?.name ?? activeCatalog.shortName,
                  color: '#fafafa',
                  sim: runner.sim,
                },
              ]}
              bodyRadius={DEFAULT_ROBOT_PARAMS.bodyRadius}
              maxRange={DEFAULT_SENSOR_MODEL.maxRange}
              editMode="none"
            />
          </div>
          <div className="border-t border-[var(--border)] bg-[var(--surface)] px-3 py-2">
            <div className="mb-1 flex items-center justify-between font-mono text-[10px] text-[var(--text-dim)]">
              <span>24-RAY ULTRASONIC RING</span>
              <span>MIN WALL {runner.sim.minWallDist.toFixed(2)} m</span>
            </div>
            <div className="flex h-7 items-end gap-1">
              {Array.from({ length: 24 }, (_, idx) => {
                const val = runner.sim.raw24[idx] ?? DEFAULT_SENSOR_MODEL.maxRange;
                const pct = Math.max(4, Math.min(100, (val / DEFAULT_SENSOR_MODEL.maxRange) * 100));
                return (
                  <div
                    key={idx}
                    title={`US${idx + 1}: ${val.toFixed(2)} m`}
                    className="flex h-full flex-1 flex-col justify-end"
                  >
                    <div
                      className="w-full rounded-t-[2px] bg-[#d4d4d4]"
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-2 font-mono text-[10px] text-[var(--text-dim)]">
              <span>
                MODEL INPUT (
                {runner.lastFeatures.length || (activeModel ? activeModel.featureMode : '—')}):{' '}
                {runner.lastFeatures.length > 0
                  ? runner.lastFeatures
                      .slice(0, 6)
                      .map((v) => v.toFixed(2))
                      .join(', ') + (runner.lastFeatures.length > 6 ? ' ...' : '')
                  : 'press Run or Step'}
              </span>
              <span>
                TURNS ADAPTED: {runner.actionSwitches} switches · v={runner.lastCmd.v.toFixed(2)} w=
                {runner.lastCmd.w.toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 lg:col-span-5">
          <div className="grid grid-cols-2 gap-2">
            <StatTile label="Maze Score" value={pathScore} unit="/100" />
            {goalDist !== null ? (
              <StatTile label="Dist To Goal" value={goalDist} decimals={2} unit="m" />
            ) : (
              <StatTile label="Laps (Target 2.0)" value={runner.sim.laps} decimals={2} />
            )}
            <StatTile label="Collisions" value={runner.sim.collisions} />
            <StatTile label="Time" value={runner.sim.timeSim} decimals={1} unit="s" />
          </div>

          {/* Action Table */}
          <div className="rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-2.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--text-dim)]">
                Turn Class -&gt; Wheel Action
              </span>
              <button
                type="button"
                onClick={() => void resetActionTable(activeTechId)}
                className="font-mono text-[10px] text-[var(--text-dim)] hover:text-[var(--text)]"
              >
                Reset Defaults
              </button>
            </div>
            <table className="w-full border-collapse text-[11px]">
              <thead>
                <tr className="border-b border-[var(--border)] text-[10px] uppercase text-[var(--text-mute)]">
                  <th className="py-1 text-left">Predicted Class</th>
                  <th className="px-1 py-1 text-right">Speed v</th>
                  <th className="py-1 text-right">Turn w</th>
                </tr>
              </thead>
              <tbody>
                {CLASS_NAMES.map((_, cid) => (
                  <tr key={cid} className="border-b border-[var(--border)] last:border-b-0">
                    <td className="py-1 pr-1">
                      <ClassBadge classId={cid as ClassId} compact />
                    </td>
                    <td className="px-1 py-1 text-right">
                      <input
                        type="number"
                        step={0.05}
                        min={-0.5}
                        max={0.5}
                        value={activeTable.v[cid]!}
                        onChange={(e) => {
                          const next = cloneActionTable(activeTable);
                          next.v[cid] = Number(e.target.value) || 0;
                          void updateActionTable(activeTechId, next);
                        }}
                        className="h-6 w-20 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] px-1.5 text-right font-mono text-[11px] text-[var(--text)]"
                      />
                    </td>
                    <td className="py-1 text-right">
                      <input
                        type="number"
                        step={0.05}
                        min={-1.5}
                        max={1.5}
                        value={activeTable.w[cid]!}
                        onChange={(e) => {
                          const next = cloneActionTable(activeTable);
                          next.w[cid] = Number(e.target.value) || 0;
                          void updateActionTable(activeTechId, next);
                        }}
                        className="h-6 w-20 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] px-1.5 text-right font-mono text-[11px] text-[var(--text)]"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-2 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-2.5">
            <Slider
              label="Decision Rate"
              value={controlHz}
              min={2}
              max={20}
              step={1}
              unit="Hz"
              onValueChange={setControlHz}
            />
            <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-dim)]">
              <span className="uppercase tracking-[0.08em]">Path Seed</span>
              <input
                type="number"
                value={seed}
                onChange={(e) => {
                  const s = Number.parseInt(e.target.value, 10);
                  if (Number.isFinite(s)) {
                    setSeed(s);
                    resetRunner(arena, s);
                  }
                }}
                className="h-6 w-20 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] px-2 font-mono text-[11px] text-[var(--text)]"
              />
            </div>
          </div>

          {recentPathRuns.length > 0 ? (
            <div className="rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-2">
              <div className="mb-1 text-[10px] uppercase tracking-[0.08em] text-[var(--text-dim)]">
                Recorded Path Scores
              </div>
              <div className="flex flex-col gap-1 font-mono text-[11px]">
                {recentPathRuns.map((r) => (
                  <div key={r.id} className="flex items-center justify-between">
                    <span className="uppercase text-[var(--text-dim)]">
                      {r.difficulty} · {r.status}
                    </span>
                    <span className="text-[var(--text)]">
                      {r.laps.toFixed(2)}L · Score {r.score}/100
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </Panel>
  );
}
