import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ARC_PRESETS,
  UCI_EXPECTED_CLASS_COUNTS,
  UCI_EXPECTED_ROWS,
  computeDatasetStats,
  createStratifiedKFoldSplit,
  createTimeBlockSplit,
  deriveFrom24,
  parseDatasetCsv,
  previewCsvText,
  validateDerivedAgainstShipped,
} from '@/core/dataset';

const DATA_DIR = path.resolve(process.cwd(), 'public', 'data');

function readUciFile(filename: string): string {
  return fs.readFileSync(path.join(DATA_DIR, filename), 'utf8');
}

describe('UCI dataset parser, derive, validate, split, and stats', () => {
  const ds24 = parseDatasetCsv(readUciFile('sensor_readings_24.data'), {
    id: 'uci-24',
    name: 'UCI 24',
    source: 'uci-24',
  });
  const ds4 = parseDatasetCsv(readUciFile('sensor_readings_4.data'), {
    id: 'uci-4',
    name: 'UCI 4',
    source: 'uci-4',
  });
  const ds2 = parseDatasetCsv(readUciFile('sensor_readings_2.data'), {
    id: 'uci-2',
    name: 'UCI 2',
    source: 'uci-2',
  });

  it('parses all three UCI files with exact 5,456 rows and expected class distribution', () => {
    expect(ds24.rows).toBe(UCI_EXPECTED_ROWS);
    expect(ds24.numFeatures).toBe(24);
    expect(ds4.rows).toBe(UCI_EXPECTED_ROWS);
    expect(ds4.numFeatures).toBe(4);
    expect(ds2.rows).toBe(UCI_EXPECTED_ROWS);
    expect(ds2.numFeatures).toBe(2);

    const stats24 = computeDatasetStats(ds24);
    const stats4 = computeDatasetStats(ds4);
    const stats2 = computeDatasetStats(ds2);

    expect(stats24.classCounts).toEqual(UCI_EXPECTED_CLASS_COUNTS);
    expect(stats4.classCounts).toEqual(UCI_EXPECTED_CLASS_COUNTS);
    expect(stats2.classCounts).toEqual(UCI_EXPECTED_CLASS_COUNTS);
    expect(stats24.globalMin).toBeCloseTo(0.34, 4);
    expect(stats24.globalMax).toBeCloseTo(5.087, 4);
    expect(stats4.globalMax).toBeCloseTo(5.0, 4);
  });

  it('derives 4- and 2-sensor datasets matching shipped UCI files with 0.0000 MAD', () => {
    const derived4 = deriveFrom24(ds24, ARC_PRESETS['shipped-exact'], 'uci-4');
    expect(derived4.rows).toBe(ds4.rows);
    expect(derived4.numFeatures).toBe(4);

    const report4 = validateDerivedAgainstShipped(ds24, ds4, ARC_PRESETS['shipped-exact']);
    expect(report4.exactMatch).toBe(true);
    expect(report4.overallMad).toBe(0);
    expect(report4.totalMismatches).toBe(0);

    const report2 = validateDerivedAgainstShipped(ds24, ds2, ARC_PRESETS['shipped-exact']);
    expect(report2.exactMatch).toBe(true);
    expect(report2.overallMad).toBe(0);
    expect(report2.totalMismatches).toBe(0);

    const reportLiteral = validateDerivedAgainstShipped(ds24, ds4, ARC_PRESETS['names-literal']);
    expect(reportLiteral.exactMatch).toBe(false);
    expect(reportLiteral.overallMad).toBeGreaterThan(0.3);
    expect(reportLiteral.sampleDiffs.length).toBeGreaterThan(0);
  });

  it('generates deterministic zero-overlap P2 stratified and P3 contiguous time-block splits', () => {
    const p2A = createStratifiedKFoldSplit(ds24.y, 10, 42, 'P2');
    const p2B = createStratifiedKFoldSplit(ds24.y, 10, 42, 'P2');
    const p2Diff = createStratifiedKFoldSplit(ds24.y, 10, 99, 'P2');

    expect(p2A.overlapCount).toBe(0);
    expect(p2A.folds).toHaveLength(10);
    expect(Array.from(p2A.folds[0]!.testIdx)).toEqual(Array.from(p2B.folds[0]!.testIdx));
    expect(Array.from(p2A.folds[0]!.testIdx)).not.toEqual(Array.from(p2Diff.folds[0]!.testIdx));

    const seenP2 = new Set<number>();
    for (const fold of p2A.folds) {
      expect(fold.trainIdx.length + fold.testIdx.length).toBe(ds24.rows);
      for (const idx of fold.testIdx) seenP2.add(idx);
      expect(fold.testClassCounts[3]).toBeGreaterThanOrEqual(32);
      expect(fold.testClassCounts[3]).toBeLessThanOrEqual(33);
    }
    expect(seenP2.size).toBe(ds24.rows);

    const p3 = createTimeBlockSplit(ds24.y, 10, 42);
    expect(p3.overlapCount).toBe(0);
    expect(p3.folds).toHaveLength(10);

    const seenP3 = new Set<number>();
    for (const fold of p3.folds) {
      expect(fold.trainIdx.length + fold.testIdx.length).toBe(ds24.rows);
      for (let k = 1; k < fold.testIdx.length; k += 1) {
        expect(fold.testIdx[k]).toBe(fold.testIdx[k - 1]! + 1);
      }
      for (const idx of fold.testIdx) seenP3.add(idx);
    }
    expect(seenP3.size).toBe(ds24.rows);
  });

  it('parses custom delimited CSVs with header mapping and rejects malformed labels', () => {
    const customCsv = [
      'ignored_id;s1;s2;action',
      'a;1.5;0.5;Move-Forward',
      'b;0.9;0.4;Slight-Right-Turn',
      'c;0.5;0.7;Sharp-Right-Turn',
      'd;1.8;1.2;Slight-Left-Turn',
    ].join('\n');

    const preview = previewCsvText(customCsv, ';', 3);
    expect(preview.numColumns).toBe(4);
    expect(preview.headers).toEqual(['ignored_id', 's1', 's2', 'action']);

    const parsed = parseDatasetCsv(customCsv, {
      id: 'custom-1',
      name: 'custom.csv',
      source: 'upload',
      hasHeader: true,
      delimiter: ';',
      featureIndices: [1, 2],
      labelIndex: 3,
    });
    expect(parsed.rows).toBe(4);
    expect(parsed.numFeatures).toBe(2);
    expect(parsed.featureNames).toEqual(['s1', 's2']);
    expect(Array.from(parsed.y)).toEqual([0, 1, 2, 3]);

    expect(() =>
      parseDatasetCsv('1.0,2.0,Unknown-Label', {
        id: 'bad',
        name: 'bad.csv',
        source: 'upload',
      }),
    ).toThrow(/unknown class label/i);
  });

  it('computes symmetric 24x24 correlation matrix with unit diagonal', () => {
    const stats24 = computeDatasetStats(ds24);
    expect(stats24.correlationMatrix).not.toBeNull();
    const m = stats24.correlationMatrix!;
    expect(m.length).toBe(24 * 24);
    for (let i = 0; i < 24; i += 1) {
      expect(m[i * 24 + i]).toBeCloseTo(1, 8);
      for (let j = 0; j < 24; j += 1) {
        const val = m[i * 24 + j]!;
        expect(val).toBeGreaterThanOrEqual(-1);
        expect(val).toBeLessThanOrEqual(1);
        expect(val).toBeCloseTo(m[j * 24 + i]!, 10);
      }
    }
    // Adjacent left sensors US18 & US19 correlate positively and peak neighbor corr exceeds 0.5
    expect(m[17 * 24 + 18]).toBeGreaterThan(0.3);
    const adjacentCorrs = Array.from({ length: 24 }, (_, k) => m[k * 24 + ((k + 1) % 24)]!);
    expect(Math.max(...adjacentCorrs)).toBeGreaterThan(0.5);
  });
});
