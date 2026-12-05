import type { SplitFold, SplitProtocol, SplitResult } from './types';

export function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) | 0;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleInPlace(arr: number[], rng: () => number): void {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
}

function countClasses(indices: Int32Array, y: Uint8Array): [number, number, number, number] {
  const counts: [number, number, number, number] = [0, 0, 0, 0];
  for (let i = 0; i < indices.length; i += 1) {
    const label = y[indices[i]!]!;
    if (label < 4) counts[label] = counts[label]! + 1;
  }
  return counts;
}

export function countFoldOverlaps(folds: readonly SplitFold[]): number {
  let overlaps = 0;
  for (const fold of folds) {
    const trainSet = new Set<number>(fold.trainIdx);
    for (let i = 0; i < fold.testIdx.length; i += 1) {
      if (trainSet.has(fold.testIdx[i]!)) overlaps += 1;
    }
  }
  return overlaps;
}

export function createStratifiedKFoldSplit(
  y: Uint8Array,
  numFolds = 10,
  seed = 42,
  protocol: SplitProtocol = 'P2',
): SplitResult {
  if (numFolds < 2 || numFolds > y.length) {
    throw new Error(`numFolds must be between 2 and ${y.length}; got ${numFolds}.`);
  }

  const buckets: [number[], number[], number[], number[]] = [[], [], [], []];
  for (let i = 0; i < y.length; i += 1) {
    const cls = y[i]!;
    if (cls < 4) buckets[cls]!.push(i);
  }

  for (let c = 0; c < 4; c += 1) {
    shuffleInPlace(buckets[c]!, mulberry32(seed + c * 997 + 17));
  }

  const foldTests: number[][] = Array.from({ length: numFolds }, () => []);
  let cursor = 0;
  for (let c = 0; c < 4; c += 1) {
    for (const rowIdx of buckets[c]!) {
      foldTests[cursor % numFolds]!.push(rowIdx);
      cursor += 1;
    }
  }

  const folds: SplitFold[] = foldTests.map((testArr, foldIndex) => {
    const sortedTest = [...testArr].sort((a, b) => a - b);
    const testSet = new Set(sortedTest);
    const trainArr: number[] = [];
    for (let i = 0; i < y.length; i += 1) {
      if (!testSet.has(i)) trainArr.push(i);
    }
    const trainIdx = Int32Array.from(trainArr);
    const testIdx = Int32Array.from(sortedTest);
    return {
      foldIndex,
      trainIdx,
      testIdx,
      trainClassCounts: countClasses(trainIdx, y),
      testClassCounts: countClasses(testIdx, y),
    };
  });

  return {
    protocol,
    label:
      protocol === 'P1' ? 'P1 Paper (10-fold CV baseline)' : 'P2 Strict Random (stratified k-fold)',
    numFolds,
    seed,
    folds,
    overlapCount: countFoldOverlaps(folds),
  };
}

export function createTimeBlockSplit(y: Uint8Array, numFolds = 10, seed = 42): SplitResult {
  const n = y.length;
  if (numFolds < 2 || numFolds > n) {
    throw new Error(`numFolds must be between 2 and ${n}; got ${numFolds}.`);
  }

  const baseSize = Math.floor(n / numFolds);
  const remainder = n % numFolds;

  const folds: SplitFold[] = [];
  let offset = 0;
  for (let f = 0; f < numFolds; f += 1) {
    const size = baseSize + (f < remainder ? 1 : 0);
    const start = offset;
    const end = offset + size;
    offset = end;

    const testArr: number[] = [];
    const trainArr: number[] = [];
    for (let i = 0; i < n; i += 1) {
      if (i >= start && i < end) {
        testArr.push(i);
      } else {
        trainArr.push(i);
      }
    }
    const trainIdx = Int32Array.from(trainArr);
    const testIdx = Int32Array.from(testArr);
    folds.push({
      foldIndex: f,
      trainIdx,
      testIdx,
      trainClassCounts: countClasses(trainIdx, y),
      testClassCounts: countClasses(testIdx, y),
    });
  }

  return {
    protocol: 'P3',
    label: 'P3 Strict Time-Block (contiguous temporal folds)',
    numFolds,
    seed,
    folds,
    overlapCount: countFoldOverlaps(folds),
  };
}

export function generateSplit(
  y: Uint8Array,
  protocol: SplitProtocol,
  numFolds = 10,
  seed = 42,
): SplitResult {
  if (protocol === 'P3') {
    return createTimeBlockSplit(y, numFolds, seed);
  }
  return createStratifiedKFoldSplit(y, numFolds, seed, protocol);
}
