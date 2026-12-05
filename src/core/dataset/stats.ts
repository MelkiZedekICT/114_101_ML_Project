import type {
  ClassId,
  ClassRunStats,
  Dataset,
  DatasetStats,
  SensorBoxStats,
  SequenceSegment,
} from './types';

function quantileSorted(sorted: Float64Array, q: number): number {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  const weight = pos - lo;
  return sorted[lo]! * (1 - weight) + sorted[hi]! * weight;
}

export function computeDatasetStats(dataset: Dataset): DatasetStats {
  const { rows, numFeatures, features, y, featureNames, sensorAnglesDeg } = dataset;
  const classCounts: [number, number, number, number] = [0, 0, 0, 0];

  const classSums: [Float64Array, Float64Array, Float64Array, Float64Array] = [
    new Float64Array(numFeatures),
    new Float64Array(numFeatures),
    new Float64Array(numFeatures),
    new Float64Array(numFeatures),
  ];

  let globalMin = Infinity;
  let globalMax = -Infinity;

  for (let r = 0; r < rows; r += 1) {
    const cls = y[r]! as ClassId;
    classCounts[cls] = classCounts[cls]! + 1;
    const base = r * numFeatures;
    for (let f = 0; f < numFeatures; f += 1) {
      const val = features[base + f]!;
      if (val < globalMin) globalMin = val;
      if (val > globalMax) globalMax = val;
      classSums[cls][f] = classSums[cls][f]! + val;
    }
  }

  const polarClassMeans: [number[], number[], number[], number[]] = [[], [], [], []];
  for (let c = 0; c < 4; c += 1) {
    const cnt = classCounts[c]!;
    for (let f = 0; f < numFeatures; f += 1) {
      polarClassMeans[c]!.push(cnt > 0 ? classSums[c]![f]! / cnt : 0);
    }
  }

  const boxStats: SensorBoxStats[] = [];
  const colMeans = new Float64Array(numFeatures);
  const colStds = new Float64Array(numFeatures);
  const scratchCol = new Float64Array(rows);

  for (let f = 0; f < numFeatures; f += 1) {
    let sum = 0;
    for (let r = 0; r < rows; r += 1) {
      const val = features[r * numFeatures + f]!;
      scratchCol[r] = val;
      sum += val;
    }
    const mean = rows > 0 ? sum / rows : 0;
    let sq = 0;
    for (let r = 0; r < rows; r += 1) {
      const d = scratchCol[r]! - mean;
      sq += d * d;
    }
    const std = rows > 1 ? Math.sqrt(sq / (rows - 1)) : 0;
    colMeans[f] = mean;
    colStds[f] = std;

    scratchCol.sort();
    boxStats.push({
      index: f,
      name: featureNames[f] ?? `F${f + 1}`,
      angleDeg: sensorAnglesDeg[f] ?? null,
      min: scratchCol[0] ?? 0,
      q1: quantileSorted(scratchCol, 0.25),
      median: quantileSorted(scratchCol, 0.5),
      q3: quantileSorted(scratchCol, 0.75),
      max: scratchCol[rows - 1] ?? 0,
      mean,
      std,
    });
  }

  let correlationMatrix: Float64Array | null = null;
  if (numFeatures === 24 && rows > 1) {
    correlationMatrix = new Float64Array(24 * 24);
    for (let i = 0; i < 24; i += 1) {
      correlationMatrix[i * 24 + i] = 1;
      for (let j = i + 1; j < 24; j += 1) {
        let cov = 0;
        const mi = colMeans[i]!;
        const mj = colMeans[j]!;
        for (let r = 0; r < rows; r += 1) {
          const base = r * 24;
          cov += (features[base + i]! - mi) * (features[base + j]! - mj);
        }
        const denom = (rows - 1) * colStds[i]! * colStds[j]!;
        const corr = denom > 1e-12 ? Math.max(-1, Math.min(1, cov / denom)) : 0;
        correlationMatrix[i * 24 + j] = corr;
        correlationMatrix[j * 24 + i] = corr;
      }
    }
  }

  // Downsample time-series strip to ~180 contiguous bins for crisp terminal plotting
  const targetBins = Math.min(180, rows);
  const sequenceSegments: SequenceSegment[] = [];
  if (rows > 0) {
    const binSize = rows / targetBins;
    for (let b = 0; b < targetBins; b += 1) {
      const startRow = Math.floor(b * binSize);
      const endRow = Math.min(rows, Math.floor((b + 1) * binSize));
      const counts = [0, 0, 0, 0];
      for (let r = startRow; r < endRow; r += 1) {
        const cls = y[r]!;
        counts[cls] = (counts[cls] ?? 0) + 1;
      }
      let bestCls: ClassId = 0;
      let bestCnt = -1;
      for (let c = 0; c < 4; c += 1) {
        if (counts[c]! > bestCnt) {
          bestCnt = counts[c]!;
          bestCls = c as ClassId;
        }
      }
      const len = Math.max(1, endRow - startRow);
      sequenceSegments.push({
        startRow,
        endRow: Math.max(startRow, endRow - 1),
        dominantClass: bestCls,
        purity: bestCnt / len,
      });
    }
  }

  // Compute consecutive run-length statistics per class (shows 9 Hz temporal autocorrelation)
  const runTotals = [0, 0, 0, 0];
  const runCounts = [0, 0, 0, 0];
  const maxRuns = [0, 0, 0, 0];
  if (rows > 0) {
    let curCls = y[0]!;
    let curLen = 1;
    for (let r = 1; r <= rows; r += 1) {
      if (r < rows && y[r] === curCls) {
        curLen += 1;
      } else {
        runTotals[curCls] = runTotals[curCls]! + curLen;
        runCounts[curCls] = runCounts[curCls]! + 1;
        if (curLen > maxRuns[curCls]!) maxRuns[curCls] = curLen;
        if (r < rows) {
          curCls = y[r]!;
          curLen = 1;
        }
      }
    }
  }

  const classRunStats: ClassRunStats[] = ([0, 1, 2, 3] as const).map((classId) => ({
    classId,
    count: classCounts[classId]!,
    sharePct: rows > 0 ? (classCounts[classId]! / rows) * 100 : 0,
    meanRunLength: runCounts[classId]! > 0 ? runTotals[classId]! / runCounts[classId]! : 0,
    maxRunLength: maxRuns[classId]!,
  }));

  return {
    rows,
    numFeatures,
    classCounts,
    globalMin: Number.isFinite(globalMin) ? globalMin : 0,
    globalMax: Number.isFinite(globalMax) ? globalMax : 0,
    boxStats,
    polarClassMeans,
    correlationMatrix,
    sequenceSegments,
    classRunStats,
  };
}
