import type { ClassId } from '@/core/dataset/types';
import type { ActionTable } from '@/core/ml/types';

export const DEFAULT_ACTION_TABLE: ActionTable = {
  v: [0.35, 0.25, 0.05, 0.25],
  w: [0.0, -0.35, -1.0, 0.35],
};

export function cloneActionTable(table?: ActionTable | null): ActionTable {
  if (!table) {
    return {
      v: [...DEFAULT_ACTION_TABLE.v],
      w: [...DEFAULT_ACTION_TABLE.w],
    };
  }
  return {
    v: [table.v[0], table.v[1], table.v[2], table.v[3]],
    w: [table.w[0], table.w[1], table.w[2], table.w[3]],
  };
}

export function actionForClass(table: ActionTable, classId: ClassId): { v: number; w: number } {
  return {
    v: table.v[classId],
    w: table.w[classId],
  };
}

export function applySafetyShield(
  raw24: Float64Array,
  cmd: { v: number; w: number },
  minFrontClearance = 0.35,
): { cmd: { v: number; w: number }; intervened: boolean } {
  // Check front arc sensors US11..US15 (indices 10..14)
  let minFront = Infinity;
  for (let i = 10; i <= 14; i += 1) {
    const d = raw24[i] ?? 5.0;
    if (d < minFront) minFront = d;
  }
  if (minFront < minFrontClearance && cmd.v > 0.05) {
    return {
      cmd: { v: 0.02, w: cmd.w < 0 ? cmd.w : -0.95 },
      intervened: true,
    };
  }
  return { cmd, intervened: false };
}
