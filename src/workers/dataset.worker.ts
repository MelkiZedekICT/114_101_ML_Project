import {
  computeDatasetStats,
  generateSplit,
  parseDatasetCsv,
  validateDerivedAgainstShipped,
  type ArcConfig,
  type Dataset,
  type DatasetStats,
  type ParseCsvOptions,
  type SplitProtocol,
  type SplitResult,
  type ValidationReport,
} from '@/core/dataset';

export type DatasetWorkerRequest =
  | {
      id: number;
      type: 'parse-and-stats';
      text: string;
      options: ParseCsvOptions;
    }
  | {
      id: number;
      type: 'validate-derive';
      dataset24: Dataset;
      shipped: Dataset;
      arcConfig: ArcConfig;
    }
  | {
      id: number;
      type: 'split';
      y: Uint8Array;
      protocol: SplitProtocol;
      numFolds: number;
      seed: number;
    };

export type DatasetWorkerResponse =
  | {
      id: number;
      ok: true;
      type: 'parse-and-stats';
      dataset: Dataset;
      stats: DatasetStats;
    }
  | {
      id: number;
      ok: true;
      type: 'validate-derive';
      report: ValidationReport;
    }
  | {
      id: number;
      ok: true;
      type: 'split';
      split: SplitResult;
    }
  | {
      id: number;
      ok: false;
      error: string;
    };

self.onmessage = (event: MessageEvent<DatasetWorkerRequest>) => {
  const msg = event.data;
  try {
    if (msg.type === 'parse-and-stats') {
      const dataset = parseDatasetCsv(msg.text, msg.options);
      const stats = computeDatasetStats(dataset);
      const reply: DatasetWorkerResponse = {
        id: msg.id,
        ok: true,
        type: 'parse-and-stats',
        dataset,
        stats,
      };
      self.postMessage(reply);
      return;
    }

    if (msg.type === 'validate-derive') {
      const report = validateDerivedAgainstShipped(msg.dataset24, msg.shipped, msg.arcConfig);
      const reply: DatasetWorkerResponse = {
        id: msg.id,
        ok: true,
        type: 'validate-derive',
        report,
      };
      self.postMessage(reply);
      return;
    }

    if (msg.type === 'split') {
      const split = generateSplit(msg.y, msg.protocol, msg.numFolds, msg.seed);
      const reply: DatasetWorkerResponse = {
        id: msg.id,
        ok: true,
        type: 'split',
        split,
      };
      self.postMessage(reply);
    }
  } catch (err) {
    const reply: DatasetWorkerResponse = {
      id: msg.id,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
    self.postMessage(reply);
  }
};
