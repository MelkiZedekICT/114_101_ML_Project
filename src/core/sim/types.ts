export interface Pose {
  x: number;
  y: number;
  theta: number;
}

export interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export type ArenaId = 'A1' | 'A2' | 'A3' | 'A4' | 'A5' | 'A6';

export interface ArenaDef {
  id: ArenaId;
  name: string;
  purpose: string;
  oodWarning?: string;
  width: number;
  height: number;
  centroid: { x: number; y: number };
  startPose: Pose;
  goalZone?: { x: number; y: number; radius: number };
  walls: readonly Segment[];
}

export interface RobotParams {
  bodyRadius: number;
  vMax: number;
  wMax: number;
  accelV: number;
  accelW: number;
  wheelSlipSigma: number;
}

export const DEFAULT_ROBOT_PARAMS: RobotParams = {
  bodyRadius: 0.25,
  vMax: 0.5,
  wMax: 1.5,
  accelV: 1.0,
  accelW: 4.0,
  wheelSlipSigma: 0.0,
};

export interface SensorModelConfig {
  minRange: number;
  maxRange: number;
  coneRays: number;
  coneHalfAngleDeg: number;
  sigma0: number;
  sigma1: number;
  dropoutProb: number;
  grazingAngleDeg: number;
}

export const DEFAULT_SENSOR_MODEL: SensorModelConfig = {
  minRange: 0.05,
  maxRange: 5.0,
  coneRays: 3,
  coneHalfAngleDeg: 10,
  sigma0: 0.005,
  sigma1: 0.01,
  dropoutProb: 0.01,
  grazingAngleDeg: 65,
};

export type SimStatus = 'running' | 'success' | 'crashed' | 'timeout' | 'stuck';

export interface TelemetryFrame {
  tick: number;
  timeSim: number;
  pose: Pose;
  v: number;
  w: number;
  raw24: Float64Array;
  laps: number;
  status: SimStatus;
  minWallDist: number;
}

export interface SimState {
  seed: number;
  tick: number;
  timeSim: number;
  pose: Pose;
  v: number;
  w: number;
  raw24: Float64Array;
  status: SimStatus;
  collisions: number;
  crashPose: Pose | null;
  crashTick: number | null;
  laps: number;
  accumulatedAngle: number;
  prevCentroidAngle: number;
  minWallDist: number;
  wallErrSum: number;
  wallErrSamples: number;
  checkpointPose: Pose;
  checkpointTick: number;
  trail: Array<{ x: number; y: number }>;
}
