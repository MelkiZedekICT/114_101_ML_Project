import {
  UCI_2_FEATURE_NAMES,
  UCI_4_FEATURE_NAMES,
  type ArcConfig,
  type ArcPresetId,
  type Dataset,
} from './types';

export const ARC_PRESETS: Record<Exclude<ArcPresetId, 'custom'>, ArcConfig> = {
  'shipped-exact': {
    preset: 'shipped-exact',
    label: 'Shipped UCI Exact (0.0000 MAD)',
    description:
      'Matches shipped sensor_readings_4 / _2 with 0.0000 MAD: US11..15 front (0 deg), US18..20 left (+90 deg), US5..9 right (-90 deg), US23..24 back (180 deg), clamped at 5.0 m.',
    clampMax: 5.0,
    arcs: {
      front: [10, 11, 12, 13, 14], // US11..US15
      left: [17, 18, 19], // US18..US20
      right: [4, 5, 6, 7, 8], // US5..US9
      back: [22, 23], // US23..US24
    },
  },
  'symmetric-front0': {
    preset: 'symmetric-front0',
    label: 'Symmetric 60 deg (US13 = 0 deg Front)',
    description:
      'Uniform 5-sensor (+/-30 deg) arcs centered on US13 (0 deg front), US19 (+90 deg left), US7 (-90 deg right), US1 (180 deg back), clamped at 5.0 m.',
    clampMax: 5.0,
    arcs: {
      front: [10, 11, 12, 13, 14], // US11..US15
      left: [16, 17, 18, 19, 20], // US17..US21
      right: [4, 5, 6, 7, 8], // US5..US9
      back: [22, 23, 0, 1, 2], // US23, US24, US1, US2, US3
    },
  },
  'names-literal': {
    preset: 'names-literal',
    label: 'Literal .names Text (US1 = 180 deg Front)',
    description:
      'Follows Wall-following.names prose literally (US1 front, US13 back, +/-30 deg arcs). Demonstrates large MAD mismatch against the shipped _4/_2 files.',
    clampMax: 5.0,
    arcs: {
      front: [22, 23, 0, 1, 2], // US23..US3 around US1
      left: [16, 17, 18, 19, 20], // US17..US21 around US19
      right: [4, 5, 6, 7, 8], // US5..US9 around US7
      back: [10, 11, 12, 13, 14], // US11..US15 around US13
    },
  },
};

export function getArcIndicesByAngles(
  sensorAnglesDeg: readonly number[],
  centerDeg: number,
  halfWidthDeg: number,
): number[] {
  const indices: number[] = [];
  for (let i = 0; i < sensorAnglesDeg.length; i += 1) {
    const angle = sensorAnglesDeg[i]!;
    let diff = Math.abs(angle - centerDeg) % 360;
    if (diff > 180) diff = 360 - diff;
    if (diff <= halfWidthDeg + 1e-9) {
      indices.push(i);
    }
  }
  return indices;
}

export function deriveFrom24(
  dataset24: Dataset,
  arcConfig: ArcConfig,
  target: 'uci-4' | 'uci-2',
): Dataset {
  if (dataset24.numFeatures !== 24) {
    throw new Error(`deriveFrom24 requires a 24-sensor dataset; got ${dataset24.numFeatures}.`);
  }

  const regions: Array<'front' | 'left' | 'right' | 'back'> =
    target === 'uci-4' ? ['front', 'left', 'right', 'back'] : ['front', 'left'];
  const outCols = regions.length;
  const outFeatures = new Float64Array(dataset24.rows * outCols);

  for (const region of regions) {
    if (arcConfig.arcs[region].length === 0) {
      throw new Error(`Arc region "${region}" must contain at least one sensor index.`);
    }
  }

  for (let r = 0; r < dataset24.rows; r += 1) {
    const inBase = r * 24;
    const outBase = r * outCols;
    for (let c = 0; c < outCols; c += 1) {
      const idxs = arcConfig.arcs[regions[c]!]!;
      let minVal = Infinity;
      for (let k = 0; k < idxs.length; k += 1) {
        const sIdx = idxs[k]!;
        if (sIdx < 0 || sIdx >= 24) {
          throw new Error(`Invalid sensor index ${sIdx} in arc "${regions[c]}".`);
        }
        const val = dataset24.features[inBase + sIdx]!;
        if (val < minVal) minVal = val;
      }
      if (arcConfig.clampMax !== null && minVal > arcConfig.clampMax) {
        minVal = arcConfig.clampMax;
      }
      outFeatures[outBase + c] = minVal;
    }
  }

  return {
    id: `${dataset24.id}-derived-${outCols}-${arcConfig.preset}`,
    name: `${dataset24.name} (derived ${outCols})`,
    source: dataset24.source,
    features: outFeatures,
    y: new Uint8Array(dataset24.y),
    rows: dataset24.rows,
    numFeatures: outCols,
    featureNames: target === 'uci-4' ? UCI_4_FEATURE_NAMES : UCI_2_FEATURE_NAMES,
    sensorAnglesDeg: target === 'uci-4' ? [0, 90, -90, 180] : [0, 90],
  };
}
