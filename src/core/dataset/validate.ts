import { deriveFrom24 } from './derive';
import type {
  ArcConfig,
  ColumnDiffSummary,
  Dataset,
  ValidationReport,
  ValidationRowSample,
} from './types';

export function validateDerivedAgainstShipped(
  dataset24: Dataset,
  shipped: Dataset,
  arcConfig: ArcConfig,
  tolerance = 1e-6,
): ValidationReport {
  const target: 'uci-4' | 'uci-2' = shipped.numFeatures === 2 ? 'uci-2' : 'uci-4';
  if (shipped.numFeatures !== 4 && shipped.numFeatures !== 2) {
    throw new Error(`Expected shipped 4- or 2-feature dataset; got ${shipped.numFeatures}.`);
  }

  const derived = deriveFrom24(dataset24, arcConfig, target);
  const rows = Math.min(derived.rows, shipped.rows);
  const cols = shipped.numFeatures;

  const sumAbs = new Float64Array(cols);
  const maxAbs = new Float64Array(cols);
  const mismatches = new Int32Array(cols);
  const sumDerived = new Float64Array(cols);
  const sumShipped = new Float64Array(cols);
  const sampleDiffs: ValidationRowSample[] = [];

  for (let r = 0; r < rows; r += 1) {
    const base = r * cols;
    for (let c = 0; c < cols; c += 1) {
      const dv = derived.features[base + c]!;
      const sv = shipped.features[base + c]!;
      const diff = Math.abs(dv - sv);
      sumDerived[c] = sumDerived[c]! + dv;
      sumShipped[c] = sumShipped[c]! + sv;
      sumAbs[c] = sumAbs[c]! + diff;
      if (diff > maxAbs[c]!) maxAbs[c] = diff;
      if (diff > tolerance) {
        mismatches[c] = mismatches[c]! + 1;
        if (sampleDiffs.length < 12) {
          sampleDiffs.push({
            row: r,
            column: shipped.featureNames[c] ?? `col_${c}`,
            derived: Number(dv.toFixed(4)),
            shipped: Number(sv.toFixed(4)),
            absDiff: Number(diff.toFixed(4)),
          });
        }
      }
    }
  }

  let totalSumAbs = 0;
  let globalMax = 0;
  let totalMismatches = 0;

  const columns: ColumnDiffSummary[] = [];
  for (let c = 0; c < cols; c += 1) {
    totalSumAbs += sumAbs[c]!;
    if (maxAbs[c]! > globalMax) globalMax = maxAbs[c]!;
    totalMismatches += mismatches[c]!;
    columns.push({
      name: shipped.featureNames[c] ?? `col_${c}`,
      mad: rows > 0 ? sumAbs[c]! / rows : 0,
      maxAbsDiff: maxAbs[c]!,
      mismatchCount: mismatches[c]!,
      meanDerived: rows > 0 ? sumDerived[c]! / rows : 0,
      meanShipped: rows > 0 ? sumShipped[c]! / rows : 0,
    });
  }

  const overallMad = rows > 0 ? totalSumAbs / (rows * cols) : 0;

  return {
    preset: arcConfig.preset,
    target,
    rowsCompared: rows,
    tolerance,
    overallMad,
    maxAbsDiff: globalMax,
    totalMismatches,
    exactMatch: totalMismatches === 0,
    columns,
    sampleDiffs,
  };
}
