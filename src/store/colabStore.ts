import { create } from 'zustand';
import {
  BASE_PAPER_COLAB_URL,
  BASE_PAPER_MODELS,
  parseColabModelJson,
  type ColabImportedModel,
  type TechniqueId,
} from '@/core/colab';
import type { ActionTable } from '@/core/ml/types';
import { cloneActionTable, DEFAULT_ACTION_TABLE, type ColabSimRunRecord } from '@/core/policy';
import { idbGet, idbSet } from '@/lib/idb';

const COLAB_STATE_KEY = 'stereo:colab-workspace:v1';

interface PersistedWorkspace {
  colabUrl: string;
  basePaperColabUrl?: string;
  models: Partial<Record<TechniqueId, ColabImportedModel>>;
  actionTables: Partial<Record<TechniqueId, ActionTable>>;
  simRuns: ColabSimRunRecord[];
}

export interface StereoSessionBundle {
  format: 'stereo-colab-session-v1';
  exportedAtIso: string;
  colabUrl: string;
  basePaperColabUrl?: string;
  models: Partial<Record<TechniqueId, ColabImportedModel>>;
  simRuns: ColabSimRunRecord[];
}

export interface PaperIntercompareEntry {
  id: TechniqueId;
  stage: 1 | 2 | 3;
  label: string;
  model: ColabImportedModel | null;
  bestPathScore: number | null;
  avgPathScore: number | null;
  compositeScore: number;
}

export function rankBasePaperModels(
  models: Partial<Record<TechniqueId, ColabImportedModel>>,
  simRuns: readonly ColabSimRunRecord[],
): {
  entries: PaperIntercompareEntry[];
  best: PaperIntercompareEntry | null;
} {
  const entries: PaperIntercompareEntry[] = BASE_PAPER_MODELS.map((meta) => {
    const model = models[meta.id] ?? null;
    const runs = simRuns.filter((r) => r.techniqueId === meta.id);
    const bestPathScore = runs.length > 0 ? Math.max(...runs.map((r) => r.score)) : null;
    const avgPathScore =
      runs.length > 0 ? runs.reduce((a, r) => a + r.score, 0) / runs.length : null;

    if (!model) {
      return {
        id: meta.id,
        stage: meta.paperStage!,
        label: meta.name,
        model: null,
        bestPathScore,
        avgPathScore,
        compositeScore: -1,
      };
    }

    // Balanced composite score weighing Accuracy (45%), Macro-F1 (25%), Speed bonus (15%), Autonomous Path (15%)
    const accPts = model.metrics.accuracy * 45;
    const f1Pts = model.metrics.macroF1 * 25;
    const predMs = model.metrics.predictTimeMs ?? 5;
    const speedPts = Math.max(0, Math.min(15, 15 * (1 - Math.min(1, predMs / 10))));
    const simPts = avgPathScore !== null ? (avgPathScore / 100) * 15 : accPts * 0.25;

    return {
      id: meta.id,
      stage: meta.paperStage!,
      label: meta.name,
      model,
      bestPathScore,
      avgPathScore,
      compositeScore: Number((accPts + f1Pts + speedPts + simPts).toFixed(2)),
    };
  });

  const uploaded = entries.filter((e) => e.model !== null);
  const best =
    uploaded.length > 0
      ? [...uploaded].sort((a, b) => b.compositeScore - a.compositeScore)[0]!
      : null;

  return { entries, best };
}

interface ColabStoreState {
  hydrated: boolean;
  colabUrl: string;
  basePaperColabUrl: string;
  models: Partial<Record<TechniqueId, ColabImportedModel>>;
  actionTables: Partial<Record<TechniqueId, ActionTable>>;
  simRuns: ColabSimRunRecord[];
  selectedTechniqueId: TechniqueId;

  hydrate: () => Promise<void>;
  setSelectedTechniqueId: (id: TechniqueId) => void;
  setColabUrl: (url: string) => Promise<void>;
  setBasePaperColabUrl: (url: string) => Promise<void>;
  importModelText: (
    rawText: string,
    overrideTechniqueId?: TechniqueId,
  ) => Promise<ColabImportedModel>;
  removeModel: (id: TechniqueId) => Promise<void>;
  updateActionTable: (id: TechniqueId, table: ActionTable) => Promise<void>;
  resetActionTable: (id: TechniqueId) => Promise<void>;
  recordSimRun: (run: ColabSimRunRecord) => Promise<void>;
  clearSimRuns: () => Promise<void>;
  importSessionBundle: (rawText: string) => Promise<number>;
}

let hydratePromise: Promise<void> | null = null;

async function persistWorkspace(state: ColabStoreState): Promise<void> {
  const payload: PersistedWorkspace = {
    colabUrl: state.colabUrl,
    basePaperColabUrl: state.basePaperColabUrl,
    models: state.models,
    actionTables: state.actionTables,
    simRuns: state.simRuns,
  };
  await idbSet(COLAB_STATE_KEY, payload);
}

export const useColabStore = create<ColabStoreState>((set, get) => ({
  hydrated: false,
  colabUrl: '',
  basePaperColabUrl: BASE_PAPER_COLAB_URL,
  models: {},
  actionTables: {},
  simRuns: [],
  selectedTechniqueId: 'random_forest',

  hydrate: async () => {
    if (get().hydrated) return;
    if (hydratePromise) return hydratePromise;
    hydratePromise = (async () => {
      let colabUrl = '';
      let basePaperColabUrl = BASE_PAPER_COLAB_URL;
      let models: Partial<Record<TechniqueId, ColabImportedModel>> = {};
      let actionTables: Partial<Record<TechniqueId, ActionTable>> = {};
      let simRuns: ColabSimRunRecord[] = [];

      try {
        const saved = await idbGet<PersistedWorkspace>(COLAB_STATE_KEY);
        if (saved && typeof saved === 'object') {
          colabUrl = typeof saved.colabUrl === 'string' ? saved.colabUrl : '';
          basePaperColabUrl =
            typeof saved.basePaperColabUrl === 'string' && saved.basePaperColabUrl
              ? saved.basePaperColabUrl
              : BASE_PAPER_COLAB_URL;
          models = { ...(saved.models ?? {}) };
          actionTables = saved.actionTables ?? {};
          simRuns = Array.isArray(saved.simRuns) ? saved.simRuns : [];
        }
      } catch {
        // IndexedDB unavailable in restricted environments; continue with static defaults
      }

      // Always ensure the 3 Base Paper models and Random Forest defaults are present if missing
      try {
        if (typeof fetch === 'function') {
          const res = await fetch('/models/default-models.json');
          if (res.ok) {
            const payload = (await res.json()) as {
              models?: Partial<Record<TechniqueId, ColabImportedModel>>;
            };
            if (payload.models && typeof payload.models === 'object') {
              for (const [k, v] of Object.entries(payload.models)) {
                const tid = k as TechniqueId;
                if (v && !models[tid]) {
                  models[tid] = v;
                }
              }
            }
          }
        }
      } catch {
        // Offline / unit-test context without HTTP server
      }

      set({
        hydrated: true,
        colabUrl,
        basePaperColabUrl,
        models,
        actionTables,
        simRuns,
      });
      hydratePromise = null;
    })();
    return hydratePromise;
  },

  setSelectedTechniqueId: (id) => set({ selectedTechniqueId: id }),

  setColabUrl: async (url) => {
    set({ colabUrl: url.trim() });
    await persistWorkspace(get());
  },

  setBasePaperColabUrl: async (url) => {
    set({ basePaperColabUrl: url.trim() || BASE_PAPER_COLAB_URL });
    await persistWorkspace(get());
  },

  importModelText: async (rawText, overrideTechniqueId) => {
    const parsed = parseColabModelJson(rawText, overrideTechniqueId);
    const nextModels = { ...get().models, [parsed.techniqueId]: parsed };
    const nextUrl = parsed.colabUrl && !get().colabUrl ? parsed.colabUrl : get().colabUrl;
    set({
      models: nextModels,
      colabUrl: nextUrl,
      selectedTechniqueId: parsed.techniqueId,
    });
    await persistWorkspace(get());
    return parsed;
  },

  removeModel: async (id) => {
    const nextModels = { ...get().models };
    delete nextModels[id];
    set({ models: nextModels });
    await persistWorkspace(get());
  },

  updateActionTable: async (id, table) => {
    const nextTables = { ...get().actionTables, [id]: cloneActionTable(table) };
    set({ actionTables: nextTables });
    await persistWorkspace(get());
  },

  resetActionTable: async (id) => {
    const nextTables = { ...get().actionTables, [id]: cloneActionTable(DEFAULT_ACTION_TABLE) };
    set({ actionTables: nextTables });
    await persistWorkspace(get());
  },

  recordSimRun: async (run) => {
    const nextRuns = [run, ...get().simRuns].slice(0, 200);
    set({ simRuns: nextRuns });
    await persistWorkspace(get());
  },

  clearSimRuns: async () => {
    set({ simRuns: [] });
    await persistWorkspace(get());
  },

  importSessionBundle: async (rawText) => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      throw new Error('Selected file is not valid JSON.');
    }
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Invalid bundle file.');
    }
    const obj = parsed as Partial<StereoSessionBundle> & Record<string, unknown>;
    // Case 1: { models: { id: model, ... }, ... }
    if (obj.models && typeof obj.models === 'object' && !Array.isArray(obj.models)) {
      const mergedModels = { ...get().models };
      let importedCount = 0;
      for (const [k, v] of Object.entries(obj.models)) {
        if (v && typeof v === 'object') {
          const normalized = parseColabModelJson(JSON.stringify(v), k as TechniqueId);
          mergedModels[normalized.techniqueId] = normalized;
          importedCount += 1;
        }
      }
      const mergedRuns = Array.isArray(obj.simRuns)
        ? [...obj.simRuns, ...get().simRuns].slice(0, 200)
        : get().simRuns;
      set({
        colabUrl: typeof obj.colabUrl === 'string' && obj.colabUrl ? obj.colabUrl : get().colabUrl,
        basePaperColabUrl:
          typeof obj.basePaperColabUrl === 'string' && obj.basePaperColabUrl
            ? obj.basePaperColabUrl
            : get().basePaperColabUrl,
        models: mergedModels,
        simRuns: mergedRuns,
      });
      await persistWorkspace(get());
      return importedCount;
    }

    // Case 2: [model1, model2, model3]
    if (Array.isArray(parsed)) {
      const mergedModels = { ...get().models };
      let importedCount = 0;
      for (const item of parsed) {
        if (item && typeof item === 'object') {
          const normalized = parseColabModelJson(JSON.stringify(item));
          mergedModels[normalized.techniqueId] = normalized;
          importedCount += 1;
        }
      }
      if (importedCount > 0) {
        set({ models: mergedModels });
        await persistWorkspace(get());
        return importedCount;
      }
    }

    // Case 3: { paper_m1_knn: {...}, paper_m2_cnn: {...} } keyed directly by techniqueId
    if (!('metrics' in obj)) {
      const mergedModels = { ...get().models };
      let importedCount = 0;
      for (const [k, v] of Object.entries(obj)) {
        if (v && typeof v === 'object' && 'metrics' in v) {
          const normalized = parseColabModelJson(JSON.stringify(v), k as TechniqueId);
          mergedModels[normalized.techniqueId] = normalized;
          importedCount += 1;
        }
      }
      if (importedCount > 0) {
        set({ models: mergedModels });
        await persistWorkspace(get());
        return importedCount;
      }
    }

    const single = await get().importModelText(rawText);
    return single ? 1 : 0;
  },
}));
