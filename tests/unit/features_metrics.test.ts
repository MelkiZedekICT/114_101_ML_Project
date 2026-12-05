import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseDatasetCsv } from '@/core/dataset';
import {
  FEATURE_PRESETS,
  createCustomFeatureConfig,
  extractFeatureMatrix,
  extractFeatureVector,
} from '@/core/features';
import { computeEvalMetrics } from '@/core/ml';

const DATA_DIR = path.resolve(process.cwd(), 'public', 'data');

describe('feature configs and extraction', () => {
  it('extracts 4-arc matrix matching UCI sensor_readings_4.data exactly', () => {
    const ds24 = parseDatasetCsv(
      fs.readFileSync(path.join(DATA_DIR, 'sensor_readings_24.data'), 'utf8'),
      { id: 'uci-24', name: 'UCI 24', source: 'uci-24' },
    );
    const ds4 = parseDatasetCsv(
      fs.readFileSync(path.join(DATA_DIR, 'sensor_readings_4.data'), 'utf8'),
      { id: 'uci-4', name: 'UCI 4', source: 'uci-4' },
    );

    const extracted = extractFeatureMatrix(ds24, FEATURE_PRESETS.arc4);
    expect(extracted.numFeatures).toBe(4);
    expect(extracted.featureNames).toEqual(['SD_front', 'SD_left', 'SD_right', 'SD_back']);
    expect(extracted.features.length).toBe(ds4.features.length);

    for (let i = 0; i < ds4.features.length; i += 1) {
      expect(extracted.features[i]).toBeCloseTo(ds4.features[i]!, 8);
    }
  });

  it('extracts single custom sensor vectors deterministically', () => {
    const raw = Array.from({ length: 24 }, (_, i) => i + 1);
    const custom = createCustomFeatureConfig([18, 12, 12]);
    expect(custom.sensorIdx).toEqual([12, 18]);

    const vec = extractFeatureVector(raw, custom);
    expect(Array.from(vec)).toEqual([13, 19]);
  });
});

describe('evaluation metrics computation', () => {
  it('computes accuracy, macro-F1, balanced accuracy, confusion matrix, and latency quantiles', () => {
    // 2 samples per class (8 total), 1 mistake on class 3 predicted as class 0
    const yTrue = Uint8Array.from([0, 0, 1, 1, 2, 2, 3, 3]);
    const yPred = Uint8Array.from([0, 0, 1, 1, 2, 2, 3, 0]);
    const lats = [0.1, 0.2, 0.3, 0.4, 0.8, 1.2, 2.0, 5.0];

    const m = computeEvalMetrics(yTrue, yPred, lats);
    expect(m.accuracy).toBeCloseTo(7 / 8, 8);
    expect(m.confusionMatrix[0]).toEqual([2, 0, 0, 0]);
    expect(m.confusionMatrix[3]).toEqual([1, 0, 0, 1]);
    expect(m.perClass[3]!.recall).toBeCloseTo(0.5, 8);
    expect(m.perClass[0]!.precision).toBeCloseTo(2 / 3, 8);
    expect(m.balancedAccuracy).toBeCloseTo((1 + 1 + 1 + 0.5) / 4, 8);
    expect(m.macroF1).toBeLessThan(1);
    expect(m.latencyMs.p50).toBeGreaterThanOrEqual(0.4);
    expect(m.latencyMs.p95).toBeGreaterThanOrEqual(m.latencyMs.p50);
  });
});
