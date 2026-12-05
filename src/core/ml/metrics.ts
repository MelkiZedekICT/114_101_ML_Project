import { CLASS_NAMES, type ClassId } from '@/core/dataset/types';
import type { ClassMetricRow, EvalMetrics } from './types';

function percentile(sorted: Float64Array, p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor((sorted.length - 1) * p)));
  return sorted[idx]!;
}

export function computeEvalMetrics(
  yTrue: Uint8Array | readonly number[],
  yPred: Uint8Array | readonly number[],
  sampleLatenciesMs: readonly number[] = [],
): EvalMetrics {
  const n = yTrue.length;
  if (yPred.length !== n) {
    throw new Error(`yTrue (${n}) and yPred (${yPred.length}) lengths must match.`);
  }

  const cm: [
    [number, number, number, number],
    [number, number, number, number],
    [number, number, number, number],
    [number, number, number, number],
  ] = [
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ];

  let correct = 0;
  for (let i = 0; i < n; i += 1) {
    const t = yTrue[i]! as ClassId;
    const p = yPred[i]! as ClassId;
    if (t < 4 && p < 4) {
      cm[t]![p] = cm[t]![p]! + 1;
    }
    if (t === p) correct += 1;
  }

  const perClass: ClassMetricRow[] = ([0, 1, 2, 3] as const).map((cls) => {
    const tp = cm[cls]![cls]!;
    let fn = 0;
    let fp = 0;
    for (let j = 0; j < 4; j += 1) {
      if (j !== cls) {
        fn += cm[cls]![j]!;
        fp += cm[j]![cls]!;
      }
    }
    const support = tp + fn;
    const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
    const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
    const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
    return {
      classId: cls,
      name: CLASS_NAMES[cls],
      support,
      precision,
      recall,
      f1,
    };
  });

  const activeClasses = perClass.filter((r) => r.support > 0);
  const macroF1 =
    activeClasses.length > 0
      ? activeClasses.reduce((s, r) => s + r.f1, 0) / activeClasses.length
      : 0;
  const balancedAccuracy =
    activeClasses.length > 0
      ? activeClasses.reduce((s, r) => s + r.recall, 0) / activeClasses.length
      : 0;

  const sortedLat = Float64Array.from(sampleLatenciesMs).sort();

  return {
    accuracy: n > 0 ? correct / n : 0,
    macroF1,
    balancedAccuracy,
    perClass,
    confusionMatrix: cm,
    latencyMs: {
      p50: percentile(sortedLat, 0.5),
      p95: percentile(sortedLat, 0.95),
    },
  };
}
