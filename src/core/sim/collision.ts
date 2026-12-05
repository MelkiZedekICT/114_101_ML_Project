import { clamp } from '@/lib/utils';
import type { Pose, Segment } from './types';

export function pointToSegmentDistance(px: number, py: number, seg: Segment): number {
  const vx = seg.x2 - seg.x1;
  const vy = seg.y2 - seg.y1;
  const lenSq = vx * vx + vy * vy;
  if (lenSq < 1e-12) {
    return Math.hypot(px - seg.x1, py - seg.y1);
  }
  const t = clamp(((px - seg.x1) * vx + (py - seg.y1) * vy) / lenSq, 0, 1);
  const cx = seg.x1 + t * vx;
  const cy = seg.y1 + t * vy;
  return Math.hypot(px - cx, py - cy);
}

export function circleIntersectsSegment(
  cx: number,
  cy: number,
  radius: number,
  seg: Segment,
): boolean {
  return pointToSegmentDistance(cx, cy, seg) <= radius;
}

export function checkArenaCollision(
  pose: Pose,
  bodyRadius: number,
  walls: readonly Segment[],
): { collided: boolean; minWallDist: number } {
  let minWallDist = Infinity;
  let collided = false;
  for (let i = 0; i < walls.length; i += 1) {
    const d = pointToSegmentDistance(pose.x, pose.y, walls[i]!);
    if (d < minWallDist) minWallDist = d;
    if (d <= bodyRadius) collided = true;
  }
  return { collided, minWallDist };
}
