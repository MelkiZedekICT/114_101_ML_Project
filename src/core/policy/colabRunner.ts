import type { TechniqueId } from '@/core/colab/catalog';
import {
  evaluateColabArtifact,
  extractInputForColabModel,
  type ColabImportedModel,
} from '@/core/colab/inference';
import type { ClassId } from '@/core/dataset/types';
import type { ActionTable } from '@/core/ml/types';
import {
  DEFAULT_CONTROL_HZ,
  DEFAULT_ROBOT_PARAMS,
  DEFAULT_SENSOR_MODEL,
  PHYSICS_HZ,
  TARGET_LAPS,
  createSimState,
  stepSimTick,
  type ArenaDef,
  type DifficultyId,
  type SimState,
} from '@/core/sim';
import type { SimRng } from '@/core/sim/rng';
import { actionForClass, DEFAULT_ACTION_TABLE } from './actionTable';

export interface ColabRunnerState {
  sim: SimState;
  rng: SimRng;
  lastClass: ClassId;
  lastCmd: { v: number; w: number };
  lastFeatures: number[];
  lastLatencyMs: number;
  actionSwitches: number;
  decisionCount: number;
  decisionLog: Array<{
    tick: number;
    timeSim: number;
    classId: ClassId;
    v: number;
    w: number;
    latencyMs: number;
  }>;
}

export interface ColabSimRunRecord {
  id: string;
  timestampIso: string;
  techniqueId: TechniqueId;
  techniqueName: string;
  difficulty: DifficultyId;
  arenaId: string;
  seed: number;
  status: SimState['status'];
  laps: number;
  collisions: number;
  timeSim: number;
  meanWallErr: number;
  switchRate: number;
  score: number;
}

export function createColabRunnerState(arena: ArenaDef, seed = 42): ColabRunnerState {
  const { state, rng } = createSimState(arena, seed, DEFAULT_SENSOR_MODEL, DEFAULT_ROBOT_PARAMS);
  return {
    sim: state,
    rng,
    lastClass: 0,
    lastCmd: { v: 0, w: 0 },
    lastFeatures: [],
    lastLatencyMs: 0,
    actionSwitches: 0,
    decisionCount: 0,
    decisionLog: [],
  };
}

export function stepColabRunner(
  runner: ColabRunnerState,
  model: ColabImportedModel,
  arena: ArenaDef,
  actionTable: ActionTable = DEFAULT_ACTION_TABLE,
  controlHz = DEFAULT_CONTROL_HZ,
  substeps = 1,
): ColabRunnerState {
  const controlStride = Math.max(1, Math.round(PHYSICS_HZ / Math.max(2, controlHz)));
  const next: ColabRunnerState = {
    ...runner,
    decisionLog: runner.decisionLog.slice(),
  };

  for (let s = 0; s < substeps; s += 1) {
    if (next.sim.status !== 'running') break;

    if (next.sim.tick % controlStride === 0) {
      const t0 = performance.now();
      const features = extractInputForColabModel(next.sim.raw24, model);
      const pred = evaluateColabArtifact(next.sim.raw24, model);
      const latencyMs = Math.max(0.01, performance.now() - t0);

      if (next.decisionCount > 0 && pred !== next.lastClass) {
        next.actionSwitches += 1;
      }
      next.decisionCount += 1;
      next.lastClass = pred;
      next.lastFeatures = features;
      next.lastLatencyMs = latencyMs;
      next.lastCmd = actionForClass(actionTable, pred);

      next.decisionLog.unshift({
        tick: next.sim.tick,
        timeSim: next.sim.timeSim,
        classId: pred,
        v: next.lastCmd.v,
        w: next.lastCmd.w,
        latencyMs,
      });
      if (next.decisionLog.length > 35) next.decisionLog.length = 35;
    }

    next.sim = stepSimTick(
      next.sim,
      arena,
      next.lastCmd,
      next.rng,
      DEFAULT_ROBOT_PARAMS,
      DEFAULT_SENSOR_MODEL,
    );
  }

  return next;
}

export function computePathScore(sim: SimState, arena?: ArenaDef): number {
  const safetyPts = sim.collisions === 0 ? 25 : Math.max(0, 25 - sim.collisions * 12);
  const meanErr = sim.wallErrSamples > 0 ? sim.wallErrSum / sim.wallErrSamples : 1.0;
  const stabilityPts = Math.max(0, 15 * (1 - Math.min(1, meanErr / 1.5)));

  if (arena?.goalZone) {
    const startDist = Math.hypot(
      arena.startPose.x - arena.goalZone.x,
      arena.startPose.y - arena.goalZone.y,
    );
    const curDist = Math.hypot(sim.pose.x - arena.goalZone.x, sim.pose.y - arena.goalZone.y);
    const progress = startDist > 0 ? Math.max(0, Math.min(1, 1 - curDist / startDist)) : 0;
    const goalPts = sim.status === 'success' ? 60 : 45 * progress;
    return Math.round(goalPts + safetyPts + stabilityPts);
  }

  const lapFrac = Math.min(1, sim.laps / TARGET_LAPS);
  const completionPts = sim.status === 'success' ? 60 : 40 * lapFrac;
  return Math.round(completionPts + safetyPts + stabilityPts);
}

export function buildColabRunRecord(
  runner: ColabRunnerState,
  model: ColabImportedModel,
  difficulty: DifficultyId,
  arena: ArenaDef,
  seed: number,
): ColabSimRunRecord {
  const meanWallErr =
    runner.sim.wallErrSamples > 0 ? runner.sim.wallErrSum / runner.sim.wallErrSamples : 0;
  const switchRate = runner.sim.timeSim > 0 ? runner.actionSwitches / runner.sim.timeSim : 0;

  return {
    id: `${model.techniqueId}-${difficulty}-${Date.now()}`,
    timestampIso: new Date().toISOString(),
    techniqueId: model.techniqueId,
    techniqueName: model.name,
    difficulty,
    arenaId: arena.id,
    seed,
    status: runner.sim.status,
    laps: runner.sim.laps,
    collisions: runner.sim.collisions,
    timeSim: runner.sim.timeSim,
    meanWallErr,
    switchRate,
    score: computePathScore(runner.sim, arena),
  };
}
