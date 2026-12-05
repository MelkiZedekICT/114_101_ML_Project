import { create } from 'zustand';

export interface ExperimentSummary {
  id: string;
  label: string;
  configLabel: string;
  protocol: 'P1' | 'P2' | 'P3';
  seed: number;
}

export const PRESET_EXPERIMENTS: readonly ExperimentSummary[] = [
  {
    id: 'exp-001',
    label: 'EXP-001 · UCI-24 BASELINE',
    configLabel: '24-RAW · P2',
    protocol: 'P2',
    seed: 42,
  },
  {
    id: 'exp-002',
    label: 'EXP-002 · PAPER-KNN REPRO',
    configLabel: 'Z02 CNN+CFS · P1',
    protocol: 'P1',
    seed: 42,
  },
  {
    id: 'exp-003',
    label: 'EXP-003 · 4-ARC ABLATION',
    configLabel: '4-ARC · P2',
    protocol: 'P2',
    seed: 101,
  },
  {
    id: 'exp-004',
    label: 'EXP-004 · TIME-BLOCK P3',
    configLabel: '28-ZOO · P3',
    protocol: 'P3',
    seed: 7,
  },
] as const;

export type EngineStatus = 'IDLE' | 'READY' | 'BUSY';

interface AppState {
  activeExperimentId: string;
  engineStatus: EngineStatus;
  runCounter: number;
  commandPaletteOpen: boolean;
  lastStatusNote: string;
  setActiveExperiment: (id: string) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  recordIntentRun: (note: string) => void;
}

export const useAppStore = create<AppState>((set) => ({
  activeExperimentId: PRESET_EXPERIMENTS[0]!.id,
  engineStatus: 'READY',
  runCounter: 0,
  commandPaletteOpen: false,
  lastStatusNote: 'Phase 0 shell active',
  setActiveExperiment: (id) =>
    set((state) => ({
      activeExperimentId: PRESET_EXPERIMENTS.some((e) => e.id === id)
        ? id
        : state.activeExperimentId,
    })),
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
  recordIntentRun: (note) =>
    set((state) => ({
      runCounter: state.runCounter + 1,
      lastStatusNote: note,
    })),
}));
