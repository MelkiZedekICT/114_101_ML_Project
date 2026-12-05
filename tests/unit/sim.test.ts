import { describe, expect, it } from 'vitest';
import {
  ARENA_A1,
  DEFAULT_ROBOT_PARAMS,
  DEFAULT_SENSOR_MODEL,
  PHYSICS_DT,
  checkArenaCollision,
  circleIntersectsSegment,
  createSimState,
  raySegmentIntersection,
  runHeadlessEpisode,
  senseUltrasonicRing,
  stepKinematics,
  stepSimTick,
} from '@/core/sim';
import { SimRng } from '@/core/sim/rng';

describe('simulator geometry and sensors', () => {
  it('computes ray-segment intersection for hit, miss, parallel, and endpoint', () => {
    const wall = { x1: 2, y1: -1, x2: 2, y2: 1 };

    const hit = raySegmentIntersection(0, 0, 1, 0, wall);
    expect(hit).not.toBeNull();
    expect(hit!.dist).toBeCloseTo(2, 6);
    expect(hit!.cosIncidence).toBeCloseTo(1, 6);

    const miss = raySegmentIntersection(0, 0, -1, 0, wall);
    expect(miss).toBeNull();

    const parallel = raySegmentIntersection(0, 0, 0, 1, wall);
    expect(parallel).toBeNull();

    const endpoint = raySegmentIntersection(0, 1, 1, 0, wall);
    expect(endpoint).not.toBeNull();
    expect(endpoint!.dist).toBeCloseTo(2, 6);
  });

  it('detects circle-segment collision and aligns UCI 24-sensor ring orientation', () => {
    const seg = { x1: 0, y1: 4, x2: 6, y2: 4 };
    expect(circleIntersectsSegment(1.5, 3.8, 0.25, seg)).toBe(true);
    expect(circleIntersectsSegment(1.5, 3.35, 0.25, seg)).toBe(false);

    const noNoiseSensors = {
      ...DEFAULT_SENSOR_MODEL,
      coneRays: 1,
      sigma0: 0,
      sigma1: 0,
      dropoutProb: 0,
    };
    const readings = senseUltrasonicRing(ARENA_A1.startPose, ARENA_A1.walls, noNoiseSensors);
    // At (1.5, 3.35, theta=0) in 6x4 box: US13 (idx 12, front) -> 4.5m, US19 (idx 18, left) -> 0.65m, US7 (idx 6, right) -> 3.35m, US1 (idx 0, back) -> 1.5m
    expect(readings[12]).toBeCloseTo(4.5, 4);
    expect(readings[18]).toBeCloseTo(0.65, 4);
    expect(readings[6]).toBeCloseTo(3.35, 4);
    expect(readings[0]).toBeCloseTo(1.5, 4);

    const col = checkArenaCollision(ARENA_A1.startPose, 0.25, ARENA_A1.walls);
    expect(col.collided).toBe(false);
    expect(col.minWallDist).toBeCloseTo(0.65, 4);
  });
});

describe('simulator kinematics, laps, and determinism', () => {
  it('integrates straight line, pure rotation, circular arc r = v/w, and acceleration limits', () => {
    const noLimits = { ...DEFAULT_ROBOT_PARAMS, accelV: 1000, accelW: 1000 };

    // Straight line
    let pose = { x: 0, y: 0, theta: 0 };
    let v = 0;
    let w = 0;
    for (let i = 0; i < 60; i += 1) {
      const res = stepKinematics(pose, v, w, 0.5, 0, PHYSICS_DT, noLimits);
      pose = res.pose;
      v = res.v;
      w = res.w;
    }
    expect(pose.x).toBeCloseTo(0.5, 5);
    expect(pose.y).toBeCloseTo(0, 5);

    // Pure rotation
    pose = { x: 0, y: 0, theta: 0 };
    v = 0;
    w = 0;
    for (let i = 0; i < 60; i += 1) {
      const res = stepKinematics(pose, v, w, 0, 1.0, PHYSICS_DT, noLimits);
      pose = res.pose;
      v = res.v;
      w = res.w;
    }
    expect(pose.x).toBeCloseTo(0, 5);
    expect(pose.y).toBeCloseTo(0, 5);
    expect(pose.theta).toBeCloseTo(1.0, 5);

    // Circular arc: v = 0.4, w = 0.8 -> r = 0.5 m
    pose = { x: 0, y: 0, theta: 0 };
    v = 0.4;
    w = 0.8;
    const stepsFullCircle = Math.round((2 * Math.PI) / (0.8 * PHYSICS_DT));
    let maxY = -Infinity;
    for (let i = 0; i < stepsFullCircle; i += 1) {
      const res = stepKinematics(pose, v, w, 0.4, 0.8, PHYSICS_DT, noLimits);
      pose = res.pose;
      if (pose.y > maxY) maxY = pose.y;
    }
    // Diameter = 2 * r = 1.0 m
    expect(maxY).toBeCloseTo(1.0, 2);

    // Acceleration limiting
    const limited = stepKinematics(
      { x: 0, y: 0, theta: 0 },
      0,
      0,
      0.5,
      1.5,
      PHYSICS_DT,
      DEFAULT_ROBOT_PARAMS,
    );
    expect(limited.v).toBeCloseTo(DEFAULT_ROBOT_PARAMS.accelV * PHYSICS_DT, 6);
    expect(limited.w).toBeCloseTo(DEFAULT_ROBOT_PARAMS.accelW * PHYSICS_DT, 6);
  });

  it('produces byte-identical telemetry for the same seed and diverges only via noise for different seeds', () => {
    const runA = runHeadlessEpisode({
      arena: ARENA_A1,
      seed: 42,
      maxTicks: 180,
      decide: () => ({ v: 0.3, w: 0.0 }),
    });
    const runB = runHeadlessEpisode({
      arena: ARENA_A1,
      seed: 42,
      maxTicks: 180,
      decide: () => ({ v: 0.3, w: 0.0 }),
    });
    const runDiff = runHeadlessEpisode({
      arena: ARENA_A1,
      seed: 777,
      maxTicks: 180,
      decide: () => ({ v: 0.3, w: 0.0 }),
    });

    expect(runA.telemetry.length).toBe(runB.telemetry.length);
    for (let i = 0; i < runA.telemetry.length; i += 1) {
      expect(runA.telemetry[i]!.pose).toEqual(runB.telemetry[i]!.pose);
      expect(Array.from(runA.telemetry[i]!.raw24)).toEqual(Array.from(runB.telemetry[i]!.raw24));
    }

    // Different seed produces identical deterministic kinematics (slip=0) but different sensor noise
    expect(runA.telemetry[10]!.pose).toEqual(runDiff.telemetry[10]!.pose);
    expect(Array.from(runA.telemetry[10]!.raw24)).not.toEqual(
      Array.from(runDiff.telemetry[10]!.raw24),
    );
  });

  it('tracks winding laps to 2.0 success and ends crashed on wall contact', () => {
    // Drive simple open-loop clockwise orbit inside A1? Even cleaner: test crash on straight wall hit
    const crashRun = runHeadlessEpisode({
      arena: ARENA_A1,
      seed: 42,
      maxTicks: 2000,
      decide: () => ({ v: 0.4, w: 0 }),
    });
    expect(crashRun.finalState.status).toBe('crashed');
    expect(crashRun.finalState.collisions).toBe(1);
    expect(crashRun.finalState.crashPose).not.toBeNull();

    // Test 2-lap winding success using a tiny deterministic wall-hugging step loop around A1 centroid
    const { state: initState, rng } = createSimState(ARENA_A1, 42);
    let s = initState;
    for (let t = 0; t < 10_000 && s.status === 'running'; t += 1) {
      const f = Math.min(s.raw24[11]!, s.raw24[12]!, s.raw24[13]!);
      const l = s.raw24[18]!;
      const cmd =
        f < 0.7
          ? { v: 0.1, w: -1.1 }
          : l > 0.75
            ? { v: 0.35, w: 0.35 }
            : l < 0.55
              ? { v: 0.35, w: -0.35 }
              : { v: 0.4, w: 0 };
      s = stepSimTick(s, ARENA_A1, cmd, rng);
    }
    expect(s.status).toBe('success');
    expect(s.laps).toBeGreaterThanOrEqual(2.0);
  });

  it('SimRng reproduces identical uniform and Gaussian sequences', () => {
    const a = new SimRng(12345);
    const b = new SimRng(12345);
    for (let i = 0; i < 20; i += 1) {
      expect(a.next()).toBe(b.next());
      expect(a.nextGaussian(0, 0.1)).toBe(b.nextGaussian(0, 0.1));
    }
  });
});
