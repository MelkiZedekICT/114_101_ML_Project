import { create } from 'zustand';
import {
  FEATURE_PRESETS,
  createCustomFeatureConfig,
  type FeatureConfig,
} from '@/core/features/configs';

interface FeatureStoreState {
  config: FeatureConfig;
  setPreset: (preset: 'raw24' | 'arc4' | 'arc2') => void;
  toggleSensor: (sensorIndex: number) => void;
  setCustomSensors: (indices: readonly number[]) => void;
}

export const useFeatureStore = create<FeatureStoreState>((set, get) => ({
  config: FEATURE_PRESETS.raw24,

  setPreset: (preset) => set({ config: FEATURE_PRESETS[preset] }),

  toggleSensor: (sensorIndex) => {
    const current = get().config;
    const baseIndices =
      current.kind === 'raw24'
        ? Array.from({ length: 24 }, (_, i) => i)
        : current.kind === 'arc4'
          ? [10, 11, 12, 13, 14, 17, 18, 19, 4, 5, 6, 7, 8, 22, 23]
          : current.kind === 'arc2'
            ? [10, 11, 12, 13, 14, 17, 18, 19]
            : [...current.sensorIdx];

    const has = baseIndices.includes(sensorIndex);
    if (has && baseIndices.length <= 1) return;
    const next = has ? baseIndices.filter((i) => i !== sensorIndex) : [...baseIndices, sensorIndex];
    set({ config: createCustomFeatureConfig(next) });
  },

  setCustomSensors: (indices) => set({ config: createCustomFeatureConfig(indices) }),
}));
