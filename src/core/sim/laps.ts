import type { Pose } from './types';

export function normalizeAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
}

export function centroidAngle(centroid: { x: number; y: number }, pose: Pose): number {
  return Math.atan2(pose.y - centroid.y, pose.x - centroid.x);
}

export function updateWindingLaps(
  prevAngle: number,
  accumulatedAngle: number,
  centroid: { x: number; y: number },
  pose: Pose,
): { angle: number; accumulatedAngle: number; laps: number } {
  const nextAngle = centroidAngle(centroid, pose);
  const delta = normalizeAngle(nextAngle - prevAngle);
  const nextAccum = accumulatedAngle + delta;
  // Clockwise wall-following decreases polar angle around centroid; measure positive clockwise progress
  const laps = Math.abs(nextAccum) / (2 * Math.PI);
  return {
    angle: nextAngle,
    accumulatedAngle: nextAccum,
    laps,
  };
}
