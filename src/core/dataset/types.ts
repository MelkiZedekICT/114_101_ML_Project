import type { ClassId } from '@/lib/tokens';

export type { ClassId };

export const CLASS_NAMES = [
  'Move-Forward',
  'Slight-Right-Turn',
  'Sharp-Right-Turn',
  'Slight-Left-Turn',
] as const;

export const UCI_EXPECTED_ROWS = 5456;

export const UCI_EXPECTED_CLASS_COUNTS: readonly [number, number, number, number] = [
  2205, // Move-Forward
  826, // Slight-Right-Turn
  2097, // Sharp-Right-Turn
  328, // Slight-Left-Turn
];

/**
 * Angles from UCI `Wall-following.names` for US1..US24 (index 0..23).
 * Note: Numerical validation against shipped _4/_2 shows US13 (0 deg) acts as Front,
 * US19 (+90 deg) as Left, US7 (-90 deg) as Right, and US1 (180 deg) as Back.
 */
export const UCI_24_SENSOR_ANGLES_DEG: readonly number[] = [
  180, -165, -150, -135, -120, -105, -90, -75, -60, -45, -30, -15, 0, 15, 30, 45, 60, 75, 90, 105,
  120, 135, 150, 165,
];

export const UCI_24_FEATURE_NAMES: readonly string[] = Array.from(
  { length: 24 },
  (_, i) => `US${i + 1}`,
);

export const UCI_4_FEATURE_NAMES = ['SD_front', 'SD_left', 'SD_right', 'SD_back'] as const;
export const UCI_2_FEATURE_NAMES = ['SD_front', 'SD_left'] as const;

export type DatasetSource = 'uci-24' | 'uci-4' | 'uci-2' | 'upload';

export interface Dataset {
  id: string;
  name: string;
  source: DatasetSource;
  features: Float64Array;
  y: Uint8Array;
  rows: number;
  numFeatures: number;
  featureNames: readonly string[];
  sensorAnglesDeg: readonly number[];
}

export type ArcRegion = 'front' | 'left' | 'right' | 'back';
export type ArcPresetId = 'shipped-exact' | 'symmetric-front0' | 'names-literal' | 'custom';

export interface ArcConfig {
  preset: ArcPresetId;
  label: string;
  description: string;
  clampMax: number | null;
  arcs: Record<ArcRegion, readonly number[]>;
}

export interface ColumnDiffSummary {
  name: string;
  mad: number;
  maxAbsDiff: number;
  mismatchCount: number;
  meanDerived: number;
  meanShipped: number;
}

export interface ValidationRowSample {
  row: number;
  column: string;
  derived: number;
  shipped: number;
  absDiff: number;
}

export interface ValidationReport {
  preset: ArcPresetId;
  target: 'uci-4' | 'uci-2';
  rowsCompared: number;
  tolerance: number;
  overallMad: number;
  maxAbsDiff: number;
  totalMismatches: number;
  exactMatch: boolean;
  columns: readonly ColumnDiffSummary[];
  sampleDiffs: readonly ValidationRowSample[];
}

export type SplitProtocol = 'P1' | 'P2' | 'P3';

export interface SplitFold {
  foldIndex: number;
  trainIdx: Int32Array;
  testIdx: Int32Array;
  trainClassCounts: [number, number, number, number];
  testClassCounts: [number, number, number, number];
}

export interface SplitResult {
  protocol: SplitProtocol;
  label: string;
  numFolds: number;
  seed: number;
  folds: readonly SplitFold[];
  overlapCount: number;
}

export interface SensorBoxStats {
  index: number;
  name: string;
  angleDeg: number | null;
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
  mean: number;
  std: number;
}

export interface SequenceSegment {
  startRow: number;
  endRow: number;
  dominantClass: ClassId;
  purity: number;
}

export interface ClassRunStats {
  classId: ClassId;
  count: number;
  sharePct: number;
  meanRunLength: number;
  maxRunLength: number;
}

export interface DatasetStats {
  rows: number;
  numFeatures: number;
  classCounts: [number, number, number, number];
  globalMin: number;
  globalMax: number;
  boxStats: readonly SensorBoxStats[];
  polarClassMeans: readonly [
    readonly number[],
    readonly number[],
    readonly number[],
    readonly number[],
  ];
  correlationMatrix: Float64Array | null;
  sequenceSegments: readonly SequenceSegment[];
  classRunStats: readonly ClassRunStats[];
}
