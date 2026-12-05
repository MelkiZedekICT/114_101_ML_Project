import { UCI_24_SENSOR_ANGLES_DEG } from '@/core/dataset/types';
import { clamp } from '@/lib/utils';
import type { SimRng } from './rng';
import type { Pose, Segment, SensorModelConfig } from './types';

export interface RayHit {
  dist: number;
  cosIncidence: number;
}

export function raySegmentIntersection(
  ox: number,
  oy: number,
  dx: number,
  dy: number,
  seg: Segment,
): RayHit | null {
  const sx = seg.x2 - seg.x1;
  const sy = seg.y2 - seg.y1;
  const denom = dx * sy - dy * sx;
  if (Math.abs(denom) < 1e-10) return null;

  const qpx = seg.x1 - ox;
  const qpy = seg.y1 - oy;
  const t = (qpx * sy - qpy * sx) / denom;
  const u = (qpx * dy - qpy * dx) / denom;
  if (t >= 0 && u >= -1e-9 && u <= 1 + 1e-9) {
    const segLen = Math.hypot(sx, sy);
    if (segLen < 1e-10) return null;
    // Wall normal unit vector (-sy/L, sx/L); cos(incidence) = |dot(rayDir, normal)|
    const nx = -sy / segLen;
    const ny = sx / segLen;
    const cosIncidence = Math.min(1, Math.abs(dx * nx + dy * ny));
    return { dist: t, cosIncidence };
  }
  return null;
}

function castClosestWallHit(
  ox: number,
  oy: number,
  angleRad: number,
  walls: readonly Segment[],
  maxRange: number,
): RayHit {
  const dx = Math.cos(angleRad);
  const dy = Math.sin(angleRad);
  let bestDist = maxRange;
  let bestCos = 1.0;

  for (let i = 0; i < walls.length; i += 1) {
    const hit = raySegmentIntersection(ox, oy, dx, dy, walls[i]!);
    if (hit !== null && hit.dist < bestDist) {
      bestDist = hit.dist;
      bestCos = hit.cosIncidence;
    }
  }
  return { dist: bestDist, cosIncidence: bestCos };
}

export function senseSingleBeam(
  pose: Pose,
  relAngleRad: number,
  walls: readonly Segment[],
  config: SensorModelConfig,
  rng?: SimRng,
): number {
  const nRays = Math.max(1, config.coneRays);
  const halfRad = (config.coneHalfAngleDeg * Math.PI) / 180;
  let minHit: RayHit = { dist: config.maxRange, cosIncidence: 1.0 };

  if (nRays === 1) {
    minHit = castClosestWallHit(pose.x, pose.y, pose.theta + relAngleRad, walls, config.maxRange);
  } else {
    for (let k = 0; k < nRays; k += 1) {
      const frac = -1 + (2 * k) / (nRays - 1);
      const a = pose.theta + relAngleRad + frac * halfRad;
      const hit = castClosestWallHit(pose.x, pose.y, a, walls, config.maxRange);
      if (hit.dist < minHit.dist) {
        minHit = hit;
      }
    }
  }

  let reading = minHit.dist;
  if (reading >= config.maxRange) {
    return config.maxRange;
  }

  if (rng) {
    // Grazing-angle miss: incidence > grazingAngleDeg returns maxRange with rising probability
    const incidenceDeg = (Math.acos(clamp(minHit.cosIncidence, 0, 1)) * 180) / Math.PI;
    if (incidenceDeg > config.grazingAngleDeg && config.grazingAngleDeg < 90) {
      const pMiss = clamp(
        (incidenceDeg - config.grazingAngleDeg) / (90 - config.grazingAngleDeg),
        0,
        1,
      );
      if (rng.next() < pMiss) {
        return config.maxRange;
      }
    }

    if (config.dropoutProb > 0 && rng.next() < config.dropoutProb) {
      return config.maxRange;
    }

    const sigma = config.sigma0 + config.sigma1 * reading;
    if (sigma > 0) {
      reading += rng.nextGaussian(0, sigma);
    }
  }

  return clamp(reading, config.minRange, config.maxRange);
}

/**
 * Computes 24 ultrasonic beam readings matching the verified UCI index-to-angle mapping:
 * US13 (index 12) = 0 deg (front), US19 (index 18) = +90 deg (left), US7 (index 6) = -90 deg (right), US1 (index 0) = 180 deg (back).
 */
export function senseUltrasonicRing(
  pose: Pose,
  walls: readonly Segment[],
  config: SensorModelConfig,
  rng?: SimRng,
  out?: Float64Array,
): Float64Array {
  const readings = out && out.length === 24 ? out : new Float64Array(24);
  for (let i = 0; i < 24; i += 1) {
    const relRad = (UCI_24_SENSOR_ANGLES_DEG[i]! * Math.PI) / 180;
    readings[i] = senseSingleBeam(pose, relRad, walls, config, rng);
  }
  return readings;
}
