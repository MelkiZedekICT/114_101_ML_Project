import type { ClassId, SplitProtocol } from '@/core/dataset/types';
import type { FeatureConfig } from '@/core/features/configs';

export type ParamSpec =
  | {
      type: 'int' | 'float';
      min: number;
      max: number;
      step?: number;
      default: number;
    }
  | {
      type: 'choice';
      options: readonly string[];
      default: string;
    }
  | {
      type: 'bool';
      default: boolean;
    };

export type ParamValues = Record<string, number | string | boolean>;

export interface ClassMetricRow {
  classId: ClassId;
  name: string;
  support: number;
  precision: number;
  recall: number;
  f1: number;
}

export interface EvalMetrics {
  accuracy: number;
  macroF1: number;
  balancedAccuracy: number;
  perClass: readonly ClassMetricRow[];
  confusionMatrix: readonly [
    readonly [number, number, number, number],
    readonly [number, number, number, number],
    readonly [number, number, number, number],
    readonly [number, number, number, number],
  ];
  latencyMs: { p50: number; p95: number };
}

export interface ActionTable {
  v: [number, number, number, number];
  w: [number, number, number, number];
}

export interface ModelSpec {
  id: string;
  name: string;
  methodTag: string;
  engine: 'pyodide' | 'js' | 'bundle';
  params: ParamValues;
  paramSchema: Record<string, ParamSpec>;
  code: string;
  featureConfig: FeatureConfig;
  protocol: SplitProtocol;
  seed: number;
}

export interface ModelSlot {
  spec: ModelSpec;
  metrics: EvalMetrics;
  trainTimeMs: number;
  trainedAtIso: string;
  actionTable?: ActionTable;
}

export interface TrainJob {
  id: string;
  spec: ModelSpec;
  datasetId: string;
  numFolds: number;
}

export type JobEvent =
  | { type: 'log'; message: string }
  | { type: 'progress'; completedFolds: number; totalFolds: number }
  | { type: 'error'; message: string };

export interface TrainResult {
  slot: ModelSlot;
}

export interface JobHandle {
  events(): AsyncIterable<JobEvent>;
  result(): Promise<TrainResult>;
  cancel(): void;
}

export interface ComputeBackend {
  id: 'browser';
  capabilities: {
    maxParallel: number;
    python: boolean;
    streaming: boolean;
    needsAuth: boolean;
  };
  submit(job: TrainJob): JobHandle;
}
