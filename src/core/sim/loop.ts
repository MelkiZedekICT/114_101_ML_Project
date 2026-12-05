import { checkArenaCollision } from './collision';
import { centroidAngle, updateWindingLaps } from './laps';
import { stepKinematics } from './robot';
import { SimRng } from './rng';
import { senseUltrasonicRing } from './sensors';
import {
  DEFAULT_ROBOT_PARAMS,
  DEFAULT_SENSOR_MODEL,
  type ArenaDef,
  type Pose,
  type RobotParams,
  type SensorModelConfig,
  type SimState,
  type SimStatus,
  type TelemetryFrame,
} from './types';

export const PHYSICS_HZ = 60;
export const PHYSICS_DT = 1 / PHYSICS_HZ;
export const DEFAULT_CONTROL_HZ = 9;
export const TARGET_LAPS = 2.0;
export const DEFAULT_TIMEOUT_SEC = 300;
export const STUCK_WINDOW_TICKS = 20 * PHYSICS_HZ;
export const STUCK_MIN_DISPLACEMENT = 0.3;

export function createSimState(
  arena: ArenaDef,
  seed: number,
  sensorModel: SensorModelConfig = DEFAULT_SENSOR_MODEL,
  robotParams: RobotParams = DEFAULT_ROBOT_PARAMS,
  startPoseOverride?: Pose,
): { state: SimState; rng: SimRng } {
  const rng = new SimRng(seed);
  const startPose = startPoseOverride ? { ...startPoseOverride } : { ...arena.startPose };
  const raw24 = senseUltrasonicRing(startPose, arena.walls, sensorModel, rng);
  const col = checkArenaCollision(startPose, robotParams.bodyRadius, arena.walls);
  const initAngle = centroidAngle(arena.centroid, startPose);

  const state: SimState = {
    seed,
    tick: 0,
    timeSim: 0,
    pose: startPose,
    v: 0,
    w: 0,
    raw24,
    status: col.collided ? 'crashed' : 'running',
    collisions: col.collided ? 1 : 0,
    crashPose: col.collided ? { ...startPose } : null,
    crashTick: col.collided ? 0 : null,
    laps: 0,
    accumulatedAngle: 0,
    prevCentroidAngle: initAngle,
    minWallDist: col.minWallDist,
    wallErrSum: 0,
    wallErrSamples: 0,
    checkpointPose: { ...startPose },
    checkpointTick: 0,
    trail: [{ x: startPose.x, y: startPose.y }],
  };

  return { state, rng };
}

export function stepSimTick(
  state: SimState,
  arena: ArenaDef,
  command: { v: number; w: number },
  rng: SimRng,
  robotParams: RobotParams = DEFAULT_ROBOT_PARAMS,
  sensorModel: SensorModelConfig = DEFAULT_SENSOR_MODEL,
  timeoutSec = DEFAULT_TIMEOUT_SEC,
): SimState {
  if (state.status !== 'running') {
    return state;
  }

  const nextTick = state.tick + 1;
  const nextTime = nextTick * PHYSICS_DT;

  const kin = stepKinematics(
    state.pose,
    state.v,
    state.w,
    command.v,
    command.w,
    PHYSICS_DT,
    robotParams,
    rng,
  );

  const col = checkArenaCollision(kin.pose, robotParams.bodyRadius, arena.walls);
  const lapUpdate = updateWindingLaps(
    state.prevCentroidAngle,
    state.accumulatedAngle,
    arena.centroid,
    kin.pose,
  );
  const reachedGoal =
    arena.goalZone !== undefined &&
    Math.hypot(kin.pose.x - arena.goalZone.x, kin.pose.y - arena.goalZone.y) <=
      arena.goalZone.radius;
  const raw24 = senseUltrasonicRing(kin.pose, arena.walls, sensorModel, rng);

  let status: SimStatus = state.status;
  let collisions = state.collisions;
  let crashPose = state.crashPose;
  let crashTick = state.crashTick;
  let checkpointPose = state.checkpointPose;
  let checkpointTick = state.checkpointTick;

  if (col.collided) {
    status = 'crashed';
    collisions += 1;
    crashPose = { ...kin.pose };
    crashTick = nextTick;
  } else if (reachedGoal) {
    status = 'success';
  } else if (!arena.goalZone && lapUpdate.laps >= TARGET_LAPS) {
    status = 'success';
  } else if (nextTime >= timeoutSec) {
    status = 'timeout';
  } else if (nextTick - state.checkpointTick >= STUCK_WINDOW_TICKS) {
    const disp = Math.hypot(
      kin.pose.x - state.checkpointPose.x,
      kin.pose.y - state.checkpointPose.y,
    );
    if (disp < STUCK_MIN_DISPLACEMENT) {
      status = 'stuck';
    } else {
      checkpointPose = { ...kin.pose };
      checkpointTick = nextTick;
    }
  }

  const trail =
    nextTick % 6 === 0
      ? [...state.trail.slice(-450), { x: kin.pose.x, y: kin.pose.y }]
      : state.trail;

  return {
    ...state,
    tick: nextTick,
    timeSim: nextTime,
    pose: kin.pose,
    v: kin.v,
    w: kin.w,
    raw24,
    status,
    collisions,
    crashPose,
    crashTick,
    laps: lapUpdate.laps,
    accumulatedAngle: lapUpdate.accumulatedAngle,
    prevCentroidAngle: lapUpdate.angle,
    minWallDist: col.minWallDist,
    wallErrSum: state.wallErrSum + Math.abs(col.minWallDist - 0.65),
    wallErrSamples: state.wallErrSamples + 1,
    checkpointPose,
    checkpointTick,
    trail,
  };
}

export function runHeadlessEpisode(params: {
  arena: ArenaDef;
  seed: number;
  controlHz?: number;
  maxTicks?: number;
  robotParams?: RobotParams;
  sensorModel?: SensorModelConfig;
  decide: (raw24: Float64Array, tick: number, timeSim: number) => { v: number; w: number };
}): { finalState: SimState; telemetry: TelemetryFrame[] } {
  const controlHz = params.controlHz ?? DEFAULT_CONTROL_HZ;
  const maxTicks = params.maxTicks ?? DEFAULT_TIMEOUT_SEC * PHYSICS_HZ;
  const robotParams = params.robotParams ?? DEFAULT_ROBOT_PARAMS;
  const sensorModel = params.sensorModel ?? DEFAULT_SENSOR_MODEL;

  const { state: initState, rng } = createSimState(
    params.arena,
    params.seed,
    sensorModel,
    robotParams,
  );
  let state = initState;
  const telemetry: TelemetryFrame[] = [];

  const controlStep = Math.max(1, Math.round(PHYSICS_HZ / controlHz));
  let heldCmd = params.decide(state.raw24, 0, 0);

  for (let t = 0; t < maxTicks && state.status === 'running'; t += 1) {
    if (t > 0 && t % controlStep === 0) {
      heldCmd = params.decide(state.raw24, state.tick, state.timeSim);
    }
    state = stepSimTick(state, params.arena, heldCmd, rng, robotParams, sensorModel);
    telemetry.push({
      tick: state.tick,
      timeSim: state.timeSim,
      pose: state.pose,
      v: state.v,
      w: state.w,
      raw24: new Float64Array(state.raw24),
      laps: state.laps,
      status: state.status,
      minWallDist: state.minWallDist,
    });
  }

  return { finalState: state, telemetry };
}
