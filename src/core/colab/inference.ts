import { ARC_PRESETS } from '@/core/dataset/derive';
import type { ClassId } from '@/core/dataset/types';
import type { TechniqueId } from './catalog';

export type FeatureMode = 'raw24' | 'arc4' | 'arc2' | 'custom';

export type ScalerSpec =
  | { kind: 'minmax'; min: number[]; max: number[] }
  | { kind: 'standard'; mean: number[]; std: number[] };

export interface PcaSpec {
  mean: number[];
  components: number[][];
}

export interface TreeArtifact {
  kind: 'tree';
  feature: number[];
  threshold: number[];
  left: number[];
  right: number[];
  value: number[][];
}

export type ClassifierArtifact =
  | { kind: 'linear'; weights: number[][]; bias: number[] }
  | { kind: 'scalar_linear'; weights: number[]; bias: number }
  | { kind: 'gaussian'; priors: number[]; means: number[][]; vars: number[][] }
  | TreeArtifact
  | { kind: 'forest'; trees: Array<Omit<TreeArtifact, 'kind'>> }
  | { kind: 'knn'; X: number[][]; y: number[]; k: number; metric?: 'euclidean' | 'manhattan' };

export interface ColabModelMetrics {
  accuracy: number;
  macroF1: number;
  balancedAccuracy: number;
  confusionMatrix?: number[][];
  perClassF1?: [number, number, number, number];
  trainTimeMs?: number;
  predictTimeMs?: number;
  reducedRows?: number;
  selectedFeatures?: number;
  notes?: string;
}

export interface ColabImportedModel {
  schema: 'stereo-colab-model-v1';
  techniqueId: TechniqueId;
  name: string;
  dataset: string;
  featureMode: FeatureMode;
  featureIndices?: number[];
  classOrder?: number[];
  scaler?: ScalerSpec;
  pca?: PcaSpec;
  artifact?: ClassifierArtifact;
  metrics: ColabModelMetrics;
  importedAtIso: string;
  colabUrl?: string;
}

const CLASS_LABEL_MAP: Record<string, ClassId> = {
  'move-forward': 0,
  'slight-right-turn': 1,
  'sharp-right-turn': 2,
  'slight-left-turn': 3,
};

function parseClassLabel(raw: number | string | undefined): ClassId {
  if (typeof raw === 'number' && Number.isInteger(raw) && raw >= 0 && raw <= 3) {
    return raw as ClassId;
  }
  if (typeof raw === 'string') {
    const key = raw.trim().toLowerCase();
    if (key in CLASS_LABEL_MAP) return CLASS_LABEL_MAP[key]!;
    const n = Number(key);
    if (Number.isInteger(n) && n >= 0 && n <= 3) return n as ClassId;
  }
  return 0;
}

export function inferExpectedInputDim(model: ColabImportedModel): number | null {
  if (model.scaler) {
    return model.scaler.kind === 'minmax' ? model.scaler.min.length : model.scaler.mean.length;
  }
  if (model.pca) return model.pca.mean.length;
  const art = model.artifact;
  if (!art) return null;
  if (art.kind === 'knn' && art.X[0]) return art.X[0].length;
  if (art.kind === 'linear' && art.weights[0]) return art.weights[0].length;
  if (art.kind === 'scalar_linear') return art.weights.length;
  if (art.kind === 'gaussian' && art.means[0]) return art.means[0].length;
  return null;
}

export function resolveFeatureMode(model: ColabImportedModel): FeatureMode {
  if (model.featureMode === 'arc2' || model.featureMode === 'arc4') {
    return model.featureMode;
  }
  if (model.featureIndices && model.featureIndices.length > 0) {
    const maxIdx = Math.max(...model.featureIndices);
    if (maxIdx < 24 && (model.dataset === 'uci-4' || model.dataset === 'arc4')) return 'arc4';
    if (maxIdx < 24 && (model.dataset === 'uci-2' || model.dataset === 'arc2')) return 'arc2';
  }
  const dim = inferExpectedInputDim(model);
  if (dim === 4 && (!model.featureIndices || model.featureIndices.length !== 4)) return 'arc4';
  if (dim === 2 && (!model.featureIndices || model.featureIndices.length !== 2)) return 'arc2';
  if (model.dataset === 'uci-4' || model.dataset === 'arc4') return 'arc4';
  if (model.dataset === 'uci-2' || model.dataset === 'arc2') return 'arc2';
  return model.featureMode;
}

function minPool(raw24: Float64Array, indices: readonly number[], clampMax: number | null): number {
  let m = Infinity;
  for (let i = 0; i < indices.length; i += 1) {
    const v = raw24[indices[i]!] ?? 5.0;
    if (v < m) m = v;
  }
  return clampMax !== null && m > clampMax ? clampMax : m;
}

export function extractInputForColabModel(
  raw24: Float64Array,
  model: ColabImportedModel,
): number[] {
  const arcs = ARC_PRESETS['shipped-exact'];
  const mode = resolveFeatureMode(model);
  let base: number[];

  if (mode === 'arc2') {
    base = [
      minPool(raw24, arcs.arcs.front, arcs.clampMax),
      minPool(raw24, arcs.arcs.left, arcs.clampMax),
    ];
  } else if (mode === 'arc4') {
    base = [
      minPool(raw24, arcs.arcs.front, arcs.clampMax),
      minPool(raw24, arcs.arcs.left, arcs.clampMax),
      minPool(raw24, arcs.arcs.right, arcs.clampMax),
      minPool(raw24, arcs.arcs.back, arcs.clampMax),
    ];
  } else {
    base = Array.from(raw24);
  }

  if (model.featureIndices && model.featureIndices.length > 0) {
    return model.featureIndices.map((idx) => base[idx] ?? 0);
  }
  return base;
}

function applyPreprocess(vec: number[], model: ColabImportedModel): number[] {
  let out = vec;
  if (model.scaler) {
    if (model.scaler.kind === 'minmax') {
      const { min, max } = model.scaler;
      out = out.map((v, i) => {
        const span = (max[i] ?? 1) - (min[i] ?? 0);
        return span === 0 ? 0 : (v - (min[i] ?? 0)) / span;
      });
    } else {
      const { mean, std } = model.scaler;
      out = out.map((v, i) => {
        const s = std[i] ?? 1;
        return s === 0 ? 0 : (v - (mean[i] ?? 0)) / s;
      });
    }
  }

  if (model.pca) {
    const centered = out.map((v, i) => v - (model.pca!.mean[i] ?? 0));
    out = model.pca.components.map((comp) => {
      let sum = 0;
      for (let i = 0; i < comp.length; i += 1) {
        sum += (centered[i] ?? 0) * (comp[i] ?? 0);
      }
      return sum;
    });
  }

  return out;
}

function predictSingleTree(x: number[], tree: Omit<TreeArtifact, 'kind'>): number[] {
  let node = 0;
  let guard = 0;
  while (guard < 512) {
    const feat = tree.feature[node] ?? -1;
    const left = tree.left[node] ?? -1;
    const right = tree.right[node] ?? -1;
    if (feat < 0 || left < 0 || right < 0) {
      return tree.value[node] ?? [1, 0, 0, 0];
    }
    const thresh = tree.threshold[node] ?? 0;
    node = (x[feat] ?? 0) <= thresh ? left : right;
    guard += 1;
  }
  return tree.value[0] ?? [1, 0, 0, 0];
}

function argmaxClass(scores: readonly number[], classOrder?: readonly number[]): ClassId {
  let best = 0;
  let bestVal = -Infinity;
  for (let c = 0; c < scores.length; c += 1) {
    const val = scores[c] ?? -Infinity;
    if (val > bestVal) {
      bestVal = val;
      best = c;
    }
  }
  if (classOrder && classOrder[best] !== undefined) {
    return Math.max(0, Math.min(3, classOrder[best]!)) as ClassId;
  }
  return Math.max(0, Math.min(3, best)) as ClassId;
}

export function evaluateColabArtifact(raw24: Float64Array, model: ColabImportedModel): ClassId {
  if (!model.artifact) {
    throw new Error(
      `Model "${model.name}" was imported with metrics only. Re-export using the Colab JSON helper with weights enabled to drive the robot.`,
    );
  }

  const x = applyPreprocess(extractInputForColabModel(raw24, model), model);
  const art = model.artifact;

  if (art.kind === 'scalar_linear') {
    let val = art.bias;
    for (let i = 0; i < art.weights.length; i += 1) {
      val += (art.weights[i] ?? 0) * (x[i] ?? 0);
    }
    const clamped = Math.max(0, Math.min(3, Math.round(val)));
    return clamped as ClassId;
  }

  if (art.kind === 'linear') {
    const numC = art.weights.length;
    const scores = Array.from({ length: numC }, (_, c) => {
      const row = art.weights[c] ?? [];
      let sum = art.bias[c] ?? 0;
      for (let i = 0; i < row.length; i += 1) {
        sum += (row[i] ?? 0) * (x[i] ?? 0);
      }
      return sum;
    });
    return argmaxClass(scores, model.classOrder);
  }

  if (art.kind === 'gaussian') {
    const numC = art.means.length;
    const scores = Array.from({ length: numC }, (_, c) => {
      const prior = Math.max(1e-9, art.priors[c] ?? 0.25);
      const mu = art.means[c] ?? [];
      const vr = art.vars[c] ?? [];
      let logLik = Math.log(prior);
      for (let i = 0; i < x.length; i += 1) {
        const v = Math.max(1e-6, vr[i] ?? 1.0);
        const diff = (x[i] ?? 0) - (mu[i] ?? 0);
        logLik += -0.5 * (Math.log(2 * Math.PI * v) + (diff * diff) / v);
      }
      return logLik;
    });
    return argmaxClass(scores, model.classOrder);
  }

  if (art.kind === 'tree') {
    return argmaxClass(predictSingleTree(x, art), model.classOrder);
  }

  if (art.kind === 'forest') {
    const firstCounts = predictSingleTree(x, art.trees[0]!);
    const numC = Math.max(4, firstCounts.length);
    const totals = new Array<number>(numC).fill(0);
    for (const tree of art.trees) {
      const counts = predictSingleTree(x, tree);
      const sum = counts.reduce((a, b) => a + b, 0) || 1;
      for (let c = 0; c < numC; c += 1) {
        totals[c] = totals[c]! + (counts[c] ?? 0) / sum;
      }
    }
    return argmaxClass(totals, model.classOrder);
  }

  // KNN / PaperKNN prototype evaluation
  const k = Math.max(1, Math.min(art.k || 1, art.X.length));
  const useManhattan = art.metric === 'manhattan';
  const top: Array<{ d: number; y: ClassId }> = [];

  for (let r = 0; r < art.X.length; r += 1) {
    const row = art.X[r]!;
    let d = 0;
    for (let j = 0; j < x.length; j += 1) {
      const diff = (x[j] ?? 0) - (row[j] ?? 0);
      d += useManhattan ? Math.abs(diff) : diff * diff;
    }
    const cls = parseClassLabel(art.y[r] as number | string | undefined);
    if (top.length < k) {
      top.push({ d, y: cls });
      top.sort((a, b) => a.d - b.d);
    } else if (d < top[top.length - 1]!.d) {
      top[top.length - 1] = { d, y: cls };
      top.sort((a, b) => a.d - b.d);
    }
  }

  const votes = [0, 0, 0, 0];
  for (const nb of top) {
    votes[nb.y] = votes[nb.y]! + 1;
  }
  return argmaxClass(votes);
}

function normalizeTechniqueId(
  rawId: string | undefined,
  overrideId?: TechniqueId,
): TechniqueId | null {
  if (overrideId) return overrideId;
  if (!rawId) return null;
  if (rawId === 'paper_knn') return 'paper_m3_cnn_cfs';
  return rawId as TechniqueId;
}

export function parseColabModelJson(
  rawText: string,
  overrideTechniqueId?: TechniqueId,
): ColabImportedModel {
  let obj: unknown;
  try {
    obj = JSON.parse(rawText);
  } catch {
    throw new Error('Uploaded file is not valid JSON.');
  }
  if (!obj || typeof obj !== 'object') {
    throw new Error('JSON file must contain an object.');
  }
  const rec = obj as Partial<ColabImportedModel> & { techniqueId?: string };
  const resolvedId = normalizeTechniqueId(rec.techniqueId, overrideTechniqueId);
  if (!resolvedId || typeof rec.name !== 'string' || !rec.metrics) {
    throw new Error(
      'Missing required fields: techniqueId, name, and metrics. Use the Stereo Colab export helper.',
    );
  }
  return {
    schema: 'stereo-colab-model-v1',
    techniqueId: resolvedId,
    name: rec.name,
    dataset: rec.dataset ?? 'uci-24',
    featureMode: rec.featureMode ?? 'raw24',
    featureIndices: rec.featureIndices,
    classOrder: rec.classOrder,
    scaler: rec.scaler,
    pca: rec.pca,
    artifact: rec.artifact,
    metrics: {
      accuracy: Number(rec.metrics.accuracy) || 0,
      macroF1: Number(rec.metrics.macroF1) || 0,
      balancedAccuracy: Number(rec.metrics.balancedAccuracy) || 0,
      confusionMatrix: rec.metrics.confusionMatrix,
      perClassF1: rec.metrics.perClassF1,
      trainTimeMs: rec.metrics.trainTimeMs,
      predictTimeMs: rec.metrics.predictTimeMs,
      reducedRows: rec.metrics.reducedRows,
      selectedFeatures: rec.metrics.selectedFeatures,
      notes: rec.metrics.notes,
    },
    importedAtIso: rec.importedAtIso ?? new Date().toISOString(),
    colabUrl: rec.colabUrl,
  };
}
