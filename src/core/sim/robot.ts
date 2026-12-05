import { clamp } from '@/lib/utils';
import type { SimRng } from './rng';
import type { Pose, RobotParams } from './types';

function moveToward(current: number, target: number, maxDelta: number): number {
  const diff = target - current;
  if (Math.abs(diff) <= maxDelta) return target;
  return current + Math.sign(diff) * maxDelta;
}

export function stepKinematics(
  pose: Pose,
  vCur: number,
  wCur: number,
  vTarget: number,
  wTarget: number,
  dt: number,
  params: RobotParams,
  rng?: SimRng,
): { pose: Pose; v: number; w: number } {
  const vClipped = clamp(vTarget, -params.vMax, params.vMax);
  const wClipped = clamp(wTarget, -params.wMax, params.wMax);

  const vNext = moveToward(vCur, vClipped, params.accelV * dt);
  const wNext = moveToward(wCur, wClipped, params.accelW * dt);

  let vEff = vNext;
  let wEff = wNext;
  if (rng && params.wheelSlipSigma > 0) {
    vEff *= 1 + rng.nextGaussian(0, params.wheelSlipSigma);
    wEff *= 1 + rng.nextGaussian(0, params.wheelSlipSigma);
  }

  const nextTheta = pose.theta + wEff * dt;
  const nextX = pose.x + vEff * Math.cos(pose.theta) * dt;
  const nextY = pose.y + vEff * Math.sin(pose.theta) * dt;

  return {
    pose: { x: nextX, y: nextY, theta: nextTheta },
    v: vNext,
    w: wNext,
  };
}
