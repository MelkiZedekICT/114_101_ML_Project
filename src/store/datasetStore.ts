import { create } from 'zustand';
import {
  type ArcConfig,
  type ArcPresetId,
  type ArcRegion,
  type Dataset,
  type DatasetSource,
  type DatasetStats,
  type SplitProtocol,
  type SplitResult,
  type ValidationReport,
} from '@/core/dataset/types';
import { ARC_PRESETS } from '@/core/dataset/derive';
import type { ParseCsvOptions } from '@/core/dataset/parse';
import { datasetWorker } from '@/core/dataset/workerClient';

interface DatasetSlot {
  dataset: Dataset;
  stats: DatasetStats;
}

interface DatasetStoreState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  error: string | null;
  activeSource: DatasetSource;
  slots: Partial<Record<DatasetSource, DatasetSlot>>;

  arcConfig: ArcConfig;
  validationTarget: 'uci-4' | 'uci-2';
  validationReport: ValidationReport | null;

  splitProtocol: SplitProtocol;
  numFolds: number;
  splitSeed: number;
  splitResult: SplitResult | null;

  loadBundledUci: () => Promise<void>;
  setActiveSource: (source: DatasetSource) => Promise<void>;
  setArcPreset: (preset: Exclude<ArcPresetId, 'custom'>) => Promise<void>;
  toggleCustomArcSensor: (region: ArcRegion, sensorIndex: number) => Promise<void>;
  setArcClampMax: (clampMax: number | null) => Promise<void>;
  setValidationTarget: (target: 'uci-4' | 'uci-2') => Promise<void>;
  setSplitConfig: (params: {
    protocol?: SplitProtocol;
    numFolds?: number;
    seed?: number;
  }) => Promise<void>;
  loadUploadedCsv: (text: string, options: ParseCsvOptions) => Promise<void>;
}

const UCI_FILES: Array<{
  source: 'uci-24' | 'uci-4' | 'uci-2';
  url: string;
  id: string;
  name: string;
}> = [
  {
    source: 'uci-24',
    url: '/data/sensor_readings_24.data',
    id: 'uci-24',
    name: 'UCI sensor_readings_24.data',
  },
  {
    source: 'uci-4',
    url: '/data/sensor_readings_4.data',
    id: 'uci-4',
    name: 'UCI sensor_readings_4.data',
  },
  {
    source: 'uci-2',
    url: '/data/sensor_readings_2.data',
    id: 'uci-2',
    name: 'UCI sensor_readings_2.data',
  },
];

let loadPromise: Promise<void> | null = null;

export const useDatasetStore = create<DatasetStoreState>((set, get) => {
  async function refreshDerivedAndSplit(override?: {
    source?: DatasetSource;
    arcConfig?: ArcConfig;
    validationTarget?: 'uci-4' | 'uci-2';
    splitProtocol?: SplitProtocol;
    numFolds?: number;
    splitSeed?: number;
  }) {
    const state = get();
    const activeSource = override?.source ?? state.activeSource;
    const arcConfig = override?.arcConfig ?? state.arcConfig;
    const validationTarget = override?.validationTarget ?? state.validationTarget;
    const splitProtocol = override?.splitProtocol ?? state.splitProtocol;
    const numFolds = override?.numFolds ?? state.numFolds;
    const splitSeed = override?.splitSeed ?? state.splitSeed;

    const uci24 = state.slots['uci-24']?.dataset;
    const targetDataset = state.slots[validationTarget]?.dataset;
    const activeDataset = state.slots[activeSource]?.dataset;
    const effectiveFolds =
      activeDataset && activeDataset.rows >= 2
        ? Math.max(2, Math.min(numFolds, activeDataset.rows))
        : null;

    const [validationReport, splitResult] = await Promise.all([
      uci24 && targetDataset
        ? datasetWorker.validateDerive(uci24, targetDataset, arcConfig)
        : Promise.resolve(null),
      activeDataset && effectiveFolds !== null
        ? datasetWorker.computeSplit(activeDataset.y, splitProtocol, effectiveFolds, splitSeed)
        : Promise.resolve(null),
    ]);

    set({
      validationReport,
      splitResult,
      ...(effectiveFolds !== null && effectiveFolds !== numFolds
        ? { numFolds: effectiveFolds }
        : {}),
    });
  }

  return {
    status: 'idle',
    error: null,
    activeSource: 'uci-24',
    slots: {},

    arcConfig: ARC_PRESETS['shipped-exact'],
    validationTarget: 'uci-4',
    validationReport: null,

    splitProtocol: 'P2',
    numFolds: 10,
    splitSeed: 42,
    splitResult: null,

    loadBundledUci: async () => {
      const state = get();
      if (state.status === 'ready' && state.slots['uci-24']) return;
      if (loadPromise) return loadPromise;

      set({ status: 'loading', error: null });
      loadPromise = (async () => {
        try {
          const parsedEntries = await Promise.all(
            UCI_FILES.map(async (item) => {
              const resp = await fetch(item.url);
              if (!resp.ok) {
                throw new Error(`Failed to fetch ${item.url} (${resp.status})`);
              }
              const text = await resp.text();
              const slot = await datasetWorker.parseAndStats(text, {
                id: item.id,
                name: item.name,
                source: item.source,
                hasHeader: false,
              });
              return [item.source, slot] as const;
            }),
          );

          const slots: Partial<Record<DatasetSource, DatasetSlot>> = { ...get().slots };
          for (const [source, slot] of parsedEntries) {
            slots[source] = slot;
          }
          set({ slots, status: 'ready' });
          await refreshDerivedAndSplit();
        } catch (err) {
          set({
            status: 'error',
            error: err instanceof Error ? err.message : String(err),
          });
        } finally {
          loadPromise = null;
        }
      })();
      return loadPromise;
    },

    setActiveSource: async (source) => {
      if (!get().slots[source]) return;
      set({ activeSource: source });
      await refreshDerivedAndSplit({ source });
    },

    setArcPreset: async (preset) => {
      const arcConfig = ARC_PRESETS[preset];
      set({ arcConfig });
      await refreshDerivedAndSplit({ arcConfig });
    },

    toggleCustomArcSensor: async (region, sensorIndex) => {
      const current = get().arcConfig;
      const existing = current.arcs[region];
      const has = existing.includes(sensorIndex);
      if (has && existing.length <= 1) return; // keep at least 1 sensor per region
      const nextRegion = has
        ? existing.filter((i) => i !== sensorIndex)
        : [...existing, sensorIndex].sort((a, b) => a - b);

      const arcConfig: ArcConfig = {
        preset: 'custom',
        label: 'Custom Sensor Subset Arcs',
        description: 'User-customized sensor indices per directional arc.',
        clampMax: current.clampMax,
        arcs: {
          ...current.arcs,
          [region]: nextRegion,
        },
      };
      set({ arcConfig });
      await refreshDerivedAndSplit({ arcConfig });
    },

    setArcClampMax: async (clampMax) => {
      const current = get().arcConfig;
      const arcConfig: ArcConfig = {
        ...current,
        preset: 'custom',
        label: 'Custom Sensor Subset Arcs',
        clampMax,
      };
      set({ arcConfig });
      await refreshDerivedAndSplit({ arcConfig });
    },

    setValidationTarget: async (validationTarget) => {
      set({ validationTarget });
      await refreshDerivedAndSplit({ validationTarget });
    },

    setSplitConfig: async ({ protocol, numFolds, seed }) => {
      const state = get();
      const splitProtocol = protocol ?? state.splitProtocol;
      const nextFolds = numFolds ?? state.numFolds;
      const splitSeed = seed ?? state.splitSeed;
      set({ splitProtocol, numFolds: nextFolds, splitSeed });
      await refreshDerivedAndSplit({ splitProtocol, numFolds: nextFolds, splitSeed });
    },

    loadUploadedCsv: async (text, options) => {
      set({ status: 'loading', error: null });
      try {
        const slot = await datasetWorker.parseAndStats(text, options);
        const slots = { ...get().slots, upload: slot };
        set({ slots, activeSource: 'upload', status: 'ready' });
        await refreshDerivedAndSplit({ source: 'upload' });
      } catch (err) {
        set({
          status: 'error',
          error: err instanceof Error ? err.message : String(err),
        });
        throw err;
      }
    },
  };
});
