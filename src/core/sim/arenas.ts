import type { ArenaDef, ArenaId, Segment } from './types';

export function polygonToSegments(
  points: ReadonlyArray<{ x: number; y: number }>,
  closed = true,
): Segment[] {
  const segs: Segment[] = [];
  const limit = closed ? points.length : points.length - 1;
  for (let i = 0; i < limit; i += 1) {
    const a = points[i]!;
    const b = points[(i + 1) % points.length]!;
    segs.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y });
  }
  return segs;
}

function rectSegments(x: number, y: number, w: number, h: number): Segment[] {
  return polygonToSegments([
    { x, y },
    { x: x + w, y },
    { x: x + w, y: y + h },
    { x, y: y + h },
  ]);
}

// Baseline open rectangle preserved for unit tests & calibration gate
export const ARENA_A1: ArenaDef = {
  id: 'A1',
  name: 'A1 Rectangle Room',
  purpose: 'Baseline clockwise wall-follower perimeter loop.',
  width: 6.0,
  height: 4.0,
  centroid: { x: 3.0, y: 2.0 },
  startPose: { x: 1.5, y: 3.35, theta: 0.0 },
  walls: rectSegments(0, 0, 6.0, 4.0),
};

export const ARENA_MAZE_EASY: ArenaDef = {
  id: 'A1',
  name: 'Easy Maze · Single Baffle Start -> Goal',
  purpose: 'Start on top-left, turn down around divider, left-turn the tip, and reach Goal.',
  width: 6.4,
  height: 5.2,
  centroid: { x: 3.2, y: 2.6 },
  startPose: { x: 1.0, y: 4.55, theta: 0.0 },
  goalZone: { x: 5.2, y: 4.45, radius: 0.75 },
  walls: [...rectSegments(0, 0, 6.4, 5.2), ...rectSegments(2.6, 2.55, 0.4, 2.65)],
};

export const ARENA_MAZE_MEDIUM: ArenaDef = {
  id: 'A2',
  name: 'Medium Maze · Double Baffle S-Corridor',
  purpose: 'Navigates two hanging maze dividers with U-turns and chamfered turns to Goal.',
  width: 7.8,
  height: 5.2,
  centroid: { x: 3.9, y: 2.6 },
  startPose: { x: 0.9, y: 4.55, theta: 0.0 },
  goalZone: { x: 6.75, y: 3.75, radius: 0.78 },
  walls: [
    ...polygonToSegments([
      { x: 0, y: 0 },
      { x: 7.8, y: 0 },
      { x: 7.8, y: 4.2 },
      { x: 6.8, y: 5.2 },
      { x: 0, y: 5.2 },
    ]),
    ...rectSegments(2.3, 2.55, 0.4, 2.65),
    ...rectSegments(4.7, 2.55, 0.4, 2.65),
  ],
};

export const ARENA_MAZE_HARD: ArenaDef = {
  id: 'A3',
  name: 'Hard Maze · Triple Baffle Winding Path',
  purpose:
    'Long winding maze with 3 alternating corridor turns around baffles to bottom-right Goal.',
  width: 8.8,
  height: 5.2,
  centroid: { x: 4.4, y: 2.6 },
  startPose: { x: 0.9, y: 4.55, theta: 0.0 },
  goalZone: { x: 7.85, y: 1.25, radius: 0.78 },
  walls: [
    ...rectSegments(0, 0, 8.8, 5.2),
    ...rectSegments(2.2, 2.55, 0.4, 2.65),
    ...rectSegments(4.2, 2.55, 0.4, 2.65),
    ...rectSegments(6.2, 2.55, 0.4, 2.65),
  ],
};

export const ARENA_A2: ArenaDef = ARENA_MAZE_MEDIUM;
export const ARENA_A3: ArenaDef = ARENA_MAZE_HARD;

export const ARENA_A4: ArenaDef = {
  id: 'A4',
  name: 'A4 L-Shaped Room',
  purpose: 'Contains a reflex corner requiring a left turn around the inner protrusion.',
  width: 7.0,
  height: 5.5,
  centroid: { x: 2.8, y: 2.8 },
  startPose: { x: 1.5, y: 4.85, theta: 0.0 },
  walls: polygonToSegments([
    { x: 0, y: 0 },
    { x: 3.5, y: 0 },
    { x: 3.5, y: 2.6 },
    { x: 7.0, y: 2.6 },
    { x: 7.0, y: 5.5 },
    { x: 0, y: 5.5 },
  ]),
};

export const ARENA_A5: ArenaDef = {
  id: 'A5',
  name: 'A5 Corridor Loop',
  purpose: 'Narrow 1.5 m perimeter corridor with high front-sensor sensitivity.',
  width: 7.5,
  height: 5.0,
  centroid: { x: 3.75, y: 2.5 },
  startPose: { x: 1.8, y: 4.3, theta: 0.0 },
  walls: [...rectSegments(0, 0, 7.5, 5.0), ...rectSegments(1.6, 1.5, 4.3, 2.0)],
};

export const ARENA_A6_DEFAULT: ArenaDef = {
  id: 'A6',
  name: 'A6 Custom Arena',
  purpose: 'Custom perimeter.',
  width: 6.0,
  height: 4.0,
  centroid: { x: 3.0, y: 2.0 },
  startPose: { x: 1.5, y: 3.35, theta: 0.0 },
  walls: rectSegments(0, 0, 6.0, 4.0),
};

export type DifficultyId = 'easy' | 'medium' | 'hard';

export const DIFFICULTY_PATHS: ReadonlyArray<{
  id: DifficultyId;
  label: string;
  arenaId: ArenaId;
  arena: ArenaDef;
  difficultyNote: string;
}> = [
    {
      id: 'easy',
      label: 'Easy Maze',
      arenaId: 'A1',
      arena: ARENA_MAZE_EASY,
      difficultyNote: '1 divider · Right turn + Left U-turn to Goal',
    },
    {
      id: 'medium',
      label: 'Medium Maze',
      arenaId: 'A2',
      arena: ARENA_MAZE_MEDIUM,
      difficultyNote: '2 dividers + angled corner · 4+ turns to Goal',
    },
    {
      id: 'hard',
      label: 'Hard Maze',
      arenaId: 'A3',
      arena: ARENA_MAZE_HARD,
      difficultyNote: '3 winding dividers · 6+ turns to Goal',
    },
  ];

export const PRESET_ARENAS: Record<ArenaId, ArenaDef> = {
  A1: ARENA_MAZE_EASY,
  A2: ARENA_MAZE_MEDIUM,
  A3: ARENA_MAZE_HARD,
  A4: ARENA_A4,
  A5: ARENA_A5,
  A6: ARENA_A6_DEFAULT,
};

export const ARENA_LIST: readonly ArenaDef[] = [
  ARENA_MAZE_EASY,
  ARENA_MAZE_MEDIUM,
  ARENA_MAZE_HARD,
];
