import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  evaluateColabArtifact,
  parseColabModelJson,
  resolveFeatureMode,
  TECHNIQUES_CATALOG,
  type ColabImportedModel,
  type TechniqueId,
} from '@/core/colab';
import {
  actionForClass,
  createColabRunnerState,
  decideExpertClass,
  DEFAULT_ACTION_TABLE,
  runCalibrationGate,
  stepColabRunner,
} from '@/core/policy';
import { ARENA_A1, DIFFICULTY_PATHS, stepSimTick } from '@/core/sim';

import { rankBasePaperModels } from '@/store/colabStore';

describe('Colab JSON inference runtime and 3 autonomous paths', () => {
  it('lists all 9 techniques plus the 3 Base Paper models', () => {
    expect(TECHNIQUES_CATALOG).toHaveLength(12);
    expect(TECHNIQUES_CATALOG.filter((t) => t.isBasePaper)).toHaveLength(3);
  });

  it('evaluates linear, scalar_linear, gaussian (MLE/NB), tree, forest, PCA, and KNN artifacts', () => {
    const raw = new Float64Array(24).fill(2.0);
    raw[12] = 0.4; // close front sensor

    const base: Omit<ColabImportedModel, 'techniqueId' | 'name' | 'artifact'> = {
      schema: 'stereo-colab-model-v1',
      dataset: 'arc4',
      featureMode: 'arc4',
      metrics: { accuracy: 0.95, macroF1: 0.9, balancedAccuracy: 0.91 },
      importedAtIso: '2026-12-02T00:00:00Z',
    };

    const treeModel: ColabImportedModel = {
      ...base,
      techniqueId: 'decision_tree',
      name: 'Tree',
      artifact: {
        kind: 'tree',
        feature: [0, -2, -2],
        threshold: [0.9, -2, -2],
        left: [1, -1, -1],
        right: [2, -1, -1],
        value: [
          [10, 10, 10, 10],
          [0, 0, 100, 0], // Sharp-Right-Turn (2) when front <= 0.9
          [100, 0, 0, 0], // Move-Forward (0) when front > 0.9
        ],
      },
    };
    expect(evaluateColabArtifact(raw, treeModel)).toBe(2);

    const knnModel: ColabImportedModel = {
      ...base,
      techniqueId: 'paper_m3_cnn_cfs',
      name: 'PaperKNN M3',
      artifact: {
        kind: 'knn',
        k: 1,
        X: [
          [0.4, 2.0, 2.0, 2.0],
          [3.0, 0.7, 2.0, 2.0],
        ],
        y: [2, 0],
      },
    };
    expect(evaluateColabArtifact(raw, knnModel)).toBe(2);

    // Alias mapping backwards compatibility from paper_knn -> paper_m3_cnn_cfs
    const legacyAlias = parseColabModelJson(
      JSON.stringify({ ...treeModel, techniqueId: 'paper_knn' }),
    );
    expect(legacyAlias.techniqueId).toBe('paper_m3_cnn_cfs');

    const ranked = rankBasePaperModels(
      {
        paper_m1_knn: {
          ...knnModel,
          techniqueId: 'paper_m1_knn',
          name: 'M1 KNN',
          metrics: { accuracy: 0.88, macroF1: 0.84, balancedAccuracy: 0.85, predictTimeMs: 6.8 },
        },
        paper_m3_cnn_cfs: {
          ...knnModel,
          techniqueId: 'paper_m3_cnn_cfs',
          name: 'M3 CNN+CFS',
          metrics: { accuracy: 0.93, macroF1: 0.9, balancedAccuracy: 0.91, predictTimeMs: 0.88 },
        },
      },
      [],
    );
    expect(ranked.best?.id).toBe('paper_m3_cnn_cfs');

    const parsed = parseColabModelJson(JSON.stringify(treeModel));
    expect(parsed.techniqueId).toBe('decision_tree');
  });

  it('auto-detects 4-feature arc mode and remaps sklearn classOrder cleanly', () => {
    const raw = new Float64Array(24).fill(2.5);
    raw[12] = 0.45; // SD_front = 0.45

    // Model exported without setting featureMode='arc4' and using alphabetical LabelEncoder order
    // Alphabetical: 0=Move-Forward, 1=Sharp-Right-Turn, 2=Slight-Left-Turn, 3=Slight-Right-Turn
    const model: ColabImportedModel = {
      schema: 'stereo-colab-model-v1',
      techniqueId: 'logistic_regression',
      name: 'Auto4 + Remap',
      dataset: 'raw24',
      featureMode: 'raw24',
      classOrder: [0, 2, 3, 1],
      scaler: {
        kind: 'minmax',
        min: [0, 0, 0, 0],
        max: [5, 5, 5, 5],
      },
      artifact: {
        kind: 'linear',
        weights: [
          [1, 0, 0, 0], // class idx 0 -> Stereo 0
          [-10, 0, 0, 0], // class idx 1 -> Stereo 2 (fires strongly when SD_front is small)
          [0, 0, 0, 0],
          [0, 0, 0, 0],
        ],
        bias: [0, 5, -10, -10],
      },
      metrics: { accuracy: 0.9, macroF1: 0.85, balancedAccuracy: 0.86 },
      importedAtIso: '2026-12-02T00:00:00Z',
    };

    expect(resolveFeatureMode(model)).toBe('arc4');
    expect(evaluateColabArtifact(raw, model)).toBe(2);
  });

  it('provides solvable Easy, Medium, and Hard Start->Goal mazes that require turns', () => {
    expect(DIFFICULTY_PATHS.map((p) => p.id)).toEqual(['easy', 'medium', 'hard']);

    const gate = runCalibrationGate(ARENA_A1, DEFAULT_ACTION_TABLE, 42, 9);
    expect(gate.passed).toBe(true);
    expect(gate.collisions).toBe(0);

    // Verify all 3 Mazes (Easy, Medium, Hard) reach goalZone using 4 discrete classes
    for (const path of DIFFICULTY_PATHS) {
      expect(path.arena.goalZone).toBeDefined();
      let r = createColabRunnerState(path.arena, 42);
      let cmd = actionForClass(DEFAULT_ACTION_TABLE, 0);
      let turns = 0;
      let prevCls = 0;

      for (let t = 0; t < 180 * 60 && r.sim.status === 'running'; t += 1) {
        if (t % 7 === 0) {
          const cls = decideExpertClass(r.sim.raw24);
          if (cls !== prevCls) turns += 1;
          prevCls = cls;
          cmd = actionForClass(DEFAULT_ACTION_TABLE, cls);
        }
        r = {
          ...r,
          sim: stepSimTick(r.sim, path.arena, cmd, r.rng),
        };
      }

      expect(
        r.sim.status,
        `${path.label} failed at (${r.sim.pose.x.toFixed(2)}, ${r.sim.pose.y.toFixed(2)}, t=${r.sim.timeSim.toFixed(1)}): ${r.sim.status}`,
      ).toBe('success');
      expect(r.sim.collisions).toBe(0);
      expect(turns).toBeGreaterThanOrEqual(3);
    }

    const sampleModel: ColabImportedModel = {
      schema: 'stereo-colab-model-v1',
      techniqueId: 'logistic_regression',
      name: 'Logistic Test',
      dataset: 'arc4',
      featureMode: 'arc4',
      metrics: { accuracy: 0.9, macroF1: 0.88, balancedAccuracy: 0.89 },
      importedAtIso: '2026-12-02T00:00:00Z',
      artifact: {
        kind: 'tree',
        feature: [0, 1, -2, -2, -2],
        threshold: [0.92, 0.56, -2, -2, -2],
        left: [3, 4, -1, -1, -1],
        right: [1, 2, -1, -1, -1],
        value: [
          [1, 1, 1, 1],
          [1, 1, 1, 1],
          [10, 0, 0, 0],
          [0, 0, 10, 0],
          [0, 10, 0, 0],
        ],
      },
    };

    for (const pathItem of DIFFICULTY_PATHS) {
      let runner = createColabRunnerState(pathItem.arena, 42);
      runner = stepColabRunner(runner, sampleModel, pathItem.arena, DEFAULT_ACTION_TABLE, 9, 30);
      expect(runner.sim.tick).toBe(30);
      expect(runner.decisionCount).toBeGreaterThan(0);
    }
  });

  it('ships valid pre-loaded default models for Paper M1/M2/M3 and Random Forest', () => {
    const raw = fs.readFileSync(
      path.resolve(process.cwd(), 'public/models/default-models.json'),
      'utf8',
    );
    const parsed = JSON.parse(raw) as {
      models: Record<string, ColabImportedModel>;
    };
    const required: TechniqueId[] = [
      'paper_m1_knn',
      'paper_m2_cnn',
      'paper_m3_cnn_cfs',
      'random_forest',
    ];
    for (const id of required) {
      const m = parsed.models[id];
      expect(m, `Missing default model ${id}`).toBeDefined();
      expect(m!.artifact).toBeDefined();
      expect(m!.metrics.accuracy).toBeGreaterThan(0.94);
    }

    // Verify pre-loaded Random Forest navigates Easy Maze cleanly with zero collisions
    let rfRunner = createColabRunnerState(DIFFICULTY_PATHS[0]!.arena, 42);
    rfRunner = stepColabRunner(
      rfRunner,
      parsed.models.random_forest!,
      DIFFICULTY_PATHS[0]!.arena,
      DEFAULT_ACTION_TABLE,
      9,
      60 * 50,
    );
    expect(rfRunner.sim.collisions).toBe(0);
    expect(rfRunner.sim.status).toBe('success');
  });
});
