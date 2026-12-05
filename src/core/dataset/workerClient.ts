import type {
  ArcConfig,
  Dataset,
  DatasetStats,
  SplitProtocol,
  SplitResult,
  ValidationReport,
} from './types';
import type { ParseCsvOptions } from './parse';
import type { DatasetWorkerRequest, DatasetWorkerResponse } from '@/workers/dataset.worker';

type PendingEntry = {
  resolve: (value: DatasetWorkerResponse) => void;
  reject: (reason: Error) => void;
};

class DatasetWorkerClient {
  private worker: Worker | null = null;
  private nextId = 1;
  private pending = new Map<number, PendingEntry>();

  private ensureWorker(): Worker {
    if (typeof Worker === 'undefined') {
      throw new Error('Web Workers are unavailable in this environment.');
    }
    if (!this.worker) {
      this.worker = new Worker(new URL('../../workers/dataset.worker.ts', import.meta.url));
      this.worker.onmessage = (ev: MessageEvent<DatasetWorkerResponse>) => {
        const res = ev.data;
        const entry = this.pending.get(res.id);
        if (!entry) return;
        this.pending.delete(res.id);
        if (!res.ok) {
          entry.reject(new Error(res.error));
        } else {
          entry.resolve(res);
        }
      };
      this.worker.onerror = (err) => {
        const error = new Error(err.message || 'Dataset worker crashed.');
        for (const [, entry] of this.pending) {
          entry.reject(error);
        }
        this.pending.clear();
        this.worker?.terminate();
        this.worker = null;
      };
    }
    return this.worker;
  }

  private call(
    req: Omit<DatasetWorkerRequest, 'id'> & Record<string, unknown>,
  ): Promise<DatasetWorkerResponse> {
    const worker = this.ensureWorker();
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      worker.postMessage({ ...req, id });
    });
  }

  async parseAndStats(
    text: string,
    options: ParseCsvOptions,
  ): Promise<{ dataset: Dataset; stats: DatasetStats }> {
    const res = await this.call({ type: 'parse-and-stats', text, options });
    if (!res.ok || res.type !== 'parse-and-stats') {
      throw new Error('Unexpected worker response for parse-and-stats');
    }
    return { dataset: res.dataset, stats: res.stats };
  }

  async validateDerive(
    dataset24: Dataset,
    shipped: Dataset,
    arcConfig: ArcConfig,
  ): Promise<ValidationReport> {
    const res = await this.call({ type: 'validate-derive', dataset24, shipped, arcConfig });
    if (!res.ok || res.type !== 'validate-derive') {
      throw new Error('Unexpected worker response for validate-derive');
    }
    return res.report;
  }

  async computeSplit(
    y: Uint8Array,
    protocol: SplitProtocol,
    numFolds: number,
    seed: number,
  ): Promise<SplitResult> {
    const res = await this.call({ type: 'split', y, protocol, numFolds, seed });
    if (!res.ok || res.type !== 'split') {
      throw new Error('Unexpected worker response for split');
    }
    return res.split;
  }
}

export const datasetWorker = new DatasetWorkerClient();
