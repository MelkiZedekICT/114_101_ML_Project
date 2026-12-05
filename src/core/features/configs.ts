import { ARC_PRESETS } from '@/core/dataset/derive';
import {
  UCI_2_FEATURE_NAMES,
  UCI_4_FEATURE_NAMES,
  UCI_24_FEATURE_NAMES,
  type ArcConfig,
  type Dataset,
} from '@/core/dataset/types';

export type FeatureConfigKind = 'raw24' | 'arc4' | 'arc2' | 'custom';

export interface FeatureConfig {
  id: string;
  label: string;
  kind: FeatureConfigKind;
  sensorIdx: readonly number[];
  arcConfig?: ArcConfig;
}

export const FEATURE_PRESETS: Record<'raw24' | 'arc4' | 'arc2', FeatureConfig> = {
  raw24: {
    id: 'raw24',
    label: '24 Raw Sensors',
    kind: 'raw24',
    sensorIdx: Array.from({ length: 24 }, (_, i) => i),
  },
  arc4: {
    id: 'arc4',
    label: '4 Min-Pooled Arcs',
    kind: 'arc4',
    sensorIdx: Array.from({ length: 24 }, (_, i) => i),
    arcConfig: ARC_PRESETS['shipped-exact'],
  },
  arc2: {
    id: 'arc2',
    label: '2 Min-Pooled Arcs (Front, Left)',
    kind: 'arc2',
    sensorIdx: Array.from({ length: 24 }, (_, i) => i),
    arcConfig: ARC_PRESETS['shipped-exact'],
  },
};

export function createCustomFeatureConfig(sensorIndices: readonly number[]): FeatureConfig {
  const uniqueSorted = [...new Set(sensorIndices)]
    .filter((i) => i >= 0 && i < 24)
    .sort((a, b) => a - b);
  return {
    id: `custom-${uniqueSorted.length}`,
    label: `Custom (${uniqueSorted.length} sensors)`,
    kind: 'custom',
    sensorIdx: uniqueSorted.length > 0 ? uniqueSorted : [12, 18],
  };
}

export function getFeatureNames(config: FeatureConfig): readonly string[] {
  if (config.kind === 'raw24') return UCI_24_FEATURE_NAMES;
  if (config.kind === 'arc4') return UCI_4_FEATURE_NAMES;
  if (config.kind === 'arc2') return UCI_2_FEATURE_NAMES;
  return config.sensorIdx.map((idx) => UCI_24_FEATURE_NAMES[idx] ?? `US${idx + 1}`);
}

export function getFeatureCount(config: FeatureConfig): number {
  if (config.kind === 'raw24') return 24;
  if (config.kind === 'arc4') return 4;
  if (config.kind === 'arc2') return 2;
  return config.sensorIdx.length;
}

function minPoolRegion(
  raw24: Float64Array | readonly number[],
  offset: number,
  indices: readonly number[],
  clampMax: number | null,
): number {
  let minVal = Infinity;
  for (let i = 0; i < indices.length; i += 1) {
    const val = raw24[offset + indices[i]!]!;
    if (val < minVal) minVal = val;
  }
  if (clampMax !== null && minVal > clampMax) return clampMax;
  return minVal;
}

export function extractFeatureVector(
  raw24: Float64Array | readonly number[],
  config: FeatureConfig,
  out?: Float64Array,
): Float64Array {
  const count = getFeatureCount(config);
  const target = out && out.length === count ? out : new Float64Array(count);

  if (config.kind === 'raw24') {
    for (let i = 0; i < 24; i += 1) target[i] = raw24[i]!;
    return target;
  }

  if (config.kind === 'arc4' || config.kind === 'arc2') {
    const arcs = config.arcConfig ?? ARC_PRESETS['shipped-exact'];
    target[0] = minPoolRegion(raw24, 0, arcs.arcs.front, arcs.clampMax);
    target[1] = minPoolRegion(raw24, 0, arcs.arcs.left, arcs.clampMax);
    if (config.kind === 'arc4') {
      target[2] = minPoolRegion(raw24, 0, arcs.arcs.right, arcs.clampMax);
      target[3] = minPoolRegion(raw24, 0, arcs.arcs.back, arcs.clampMax);
    }
    return target;
  }

  for (let i = 0; i < config.sensorIdx.length; i += 1) {
    target[i] = raw24[config.sensorIdx[i]!]!;
  }
  return target;
}

export function extractFeatureMatrix(
  dataset24: Dataset,
  config: FeatureConfig,
): {
  features: Float64Array;
  numFeatures: number;
  featureNames: readonly string[];
} {
  if (dataset24.numFeatures !== 24) {
    throw new Error(
      `extractFeatureMatrix requires a 24-sensor dataset; got ${dataset24.numFeatures}.`,
    );
  }
  const numFeatures = getFeatureCount(config);
  const featureNames = getFeatureNames(config);
  const features = new Float64Array(dataset24.rows * numFeatures);

  if (config.kind === 'raw24') {
    features.set(dataset24.features);
    return { features, numFeatures, featureNames };
  }

  const arcs = config.arcConfig ?? ARC_PRESETS['shipped-exact'];

  for (let r = 0; r < dataset24.rows; r += 1) {
    const inOff = r * 24;
    const outOff = r * numFeatures;
    if (config.kind === 'arc4' || config.kind === 'arc2') {
      features[outOff] = minPoolRegion(dataset24.features, inOff, arcs.arcs.front, arcs.clampMax);
      features[outOff + 1] = minPoolRegion(
        dataset24.features,
        inOff,
        arcs.arcs.left,
        arcs.clampMax,
      );
      if (config.kind === 'arc4') {
        features[outOff + 2] = minPoolRegion(
          dataset24.features,
          inOff,
          arcs.arcs.right,
          arcs.clampMax,
        );
        features[outOff + 3] = minPoolRegion(
          dataset24.features,
          inOff,
          arcs.arcs.back,
          arcs.clampMax,
        );
      }
    } else {
      for (let i = 0; i < numFeatures; i += 1) {
        features[outOff + i] = dataset24.features[inOff + config.sensorIdx[i]!]!;
      }
    }
  }

  return { features, numFeatures, featureNames };
}
