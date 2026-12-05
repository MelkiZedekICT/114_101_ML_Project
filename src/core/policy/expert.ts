import type { ClassId } from '@/core/dataset/types';
import { ARC_PRESETS } from '@/core/dataset/derive';
import type { ActionTable } from '@/core/ml/types';
import {
  ARENA_A1,
  DEFAULT_CONTROL_HZ,
  DEFAULT_ROBOT_PARAMS,
  DEFAULT_SENSOR_MODEL,
  PHYSICS_HZ,
  TARGET_LAPS,
  createSimState,
  stepSimTick,
  type ArenaDef,
  type SimState,
} from '@/core/sim';
import { actionForClass, DEFAULT_ACTION_TABLE } from './actionTable';

/**
 * Hand-written 4-action wall-follower used strictly to calibrate and verify
 * the simulator's discrete ActionTable (Calibration Gate). Never used as a
 * hidden fallback for user ML models.
 */
export function decideExpertClass(raw24: Float64Array): ClassId {
  const arcs = ARC_PRESETS['shipped-exact'].arcs;
  let sdFront = Infinity;
  for (const idx of arcs.front) {
    const val = raw24[idx] ?? 5.0;
    if (val < sdFront) sdFront = val;
  }
  let sdLeft = Infinity;
  for (const idx of arcs.left) {
    const val = raw24[idx] ?? 5.0;
    if (val < sdLeft) sdLeft = val;
  }

  if (sdFront < 0.92) return 2; // Sharp-Right-Turn
  if (sdLeft < 0.56) return 1; // Slight-Right-Turn
  if (sdLeft > 0.86) return 3; // Slight-Left-Turn
  return 0; // Move-Forward
}

export interface CalibrationGateResult {
  passed: boolean;
  laps: number;
  collisions: number;
  status: SimState['status'];
  timeSim: number;
  steps: number;
}

export function runCalibrationGate(
  arena: ArenaDef = ARENA_A1,
  actionTable: ActionTable = DEFAULT_ACTION_TABLE,
  seed = 42,
  controlHz = DEFAULT_CONTROL_HZ,
): CalibrationGateResult {
  const { state: initState, rng } = createSimState(
    arena,
    seed,
    DEFAULT_SENSOR_MODEL,
    DEFAULT_ROBOT_PARAMS,
  );
  let state = initState;
  const controlStride = Math.max(1, Math.round(PHYSICS_HZ / controlHz));
  let cmd = actionForClass(actionTable, 0);
  const maxTicks = 120 * PHYSICS_HZ;

  for (let t = 0; t < maxTicks && state.status === 'running'; t += 1) {
    if (t % controlStride === 0) {
      const cls = decideExpertClass(state.raw24);
      cmd = actionForClass(actionTable, cls);
    }
    state = stepSimTick(state, arena, cmd, rng, DEFAULT_ROBOT_PARAMS, DEFAULT_SENSOR_MODEL, 120);
  }

  return {
    passed: state.status === 'success' && state.laps >= TARGET_LAPS && state.collisions === 0,
    laps: state.laps,
    collisions: state.collisions,
    status: state.status,
    timeSim: state.timeSim,
    steps: state.tick,
  };
}
