import {
  CLASS_NAMES,
  UCI_2_FEATURE_NAMES,
  UCI_4_FEATURE_NAMES,
  UCI_24_FEATURE_NAMES,
  UCI_24_SENSOR_ANGLES_DEG,
  type ClassId,
  type Dataset,
  type DatasetSource,
} from './types';

const LABEL_MAP = new Map<string, ClassId>([
  ['Move-Forward', 0],
  ['Slight-Right-Turn', 1],
  ['Sharp-Right-Turn', 2],
  ['Slight-Left-Turn', 3],
  ['0', 0],
  ['1', 1],
  ['2', 2],
  ['3', 3],
]);

export interface ParseCsvOptions {
  id: string;
  name: string;
  source: DatasetSource;
  hasHeader?: boolean;
  delimiter?: string;
  featureIndices?: readonly number[];
  labelIndex?: number;
  featureNames?: readonly string[];
}

export interface CsvPreview {
  headers: readonly string[];
  sampleRows: readonly (readonly string[])[];
  numColumns: number;
  totalLines: number;
}

export function parseClassLabel(raw: string): ClassId | null {
  const trimmed = raw.trim();
  return LABEL_MAP.get(trimmed) ?? null;
}

export function previewCsvText(text: string, delimiter = ',', maxRows = 5): CsvPreview {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) {
    throw new Error('CSV text is empty.');
  }
  const parsed = lines
    .slice(0, maxRows + 1)
    .map((line) => line.split(delimiter).map((c) => c.trim()));
  const numColumns = parsed[0]?.length ?? 0;
  const firstRowNumeric = (parsed[0] ?? [])
    .slice(0, -1)
    .every((cell) => Number.isFinite(Number(cell)));
  const headers = firstRowNumeric
    ? Array.from({ length: numColumns }, (_, i) =>
        i === numColumns - 1 ? 'label' : `col_${i + 1}`,
      )
    : (parsed[0] ?? []);

  return {
    headers,
    sampleRows: parsed.slice(0, maxRows),
    numColumns,
    totalLines: lines.length,
  };
}

function defaultNamesForCount(numFeatures: number): {
  featureNames: readonly string[];
  sensorAnglesDeg: readonly number[];
} {
  if (numFeatures === 24) {
    return {
      featureNames: UCI_24_FEATURE_NAMES,
      sensorAnglesDeg: UCI_24_SENSOR_ANGLES_DEG,
    };
  }
  if (numFeatures === 4) {
    return {
      featureNames: UCI_4_FEATURE_NAMES,
      sensorAnglesDeg: [0, 90, -90, 180],
    };
  }
  if (numFeatures === 2) {
    return {
      featureNames: UCI_2_FEATURE_NAMES,
      sensorAnglesDeg: [0, 90],
    };
  }
  return {
    featureNames: Array.from({ length: numFeatures }, (_, i) => `F${i + 1}`),
    sensorAnglesDeg: [],
  };
}

export function parseDatasetCsv(text: string, options: ParseCsvOptions): Dataset {
  const delimiter = options.delimiter ?? ',';
  const rawLines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (rawLines.length === 0) {
    throw new Error(`Dataset "${options.name}" contains no rows.`);
  }

  let startLine = 0;
  let headerCells: string[] | null = null;
  if (options.hasHeader) {
    headerCells = rawLines[0]!.split(delimiter).map((c) => c.trim());
    startLine = 1;
  }

  const dataLines = rawLines.slice(startLine);
  if (dataLines.length === 0) {
    throw new Error(`Dataset "${options.name}" contains no data rows after header.`);
  }

  const firstCells = dataLines[0]!.split(delimiter);
  const totalCols = firstCells.length;
  if (totalCols < 2) {
    throw new Error(`Expected at least 2 columns in "${options.name}", got ${totalCols}.`);
  }

  const labelIdx = options.labelIndex ?? totalCols - 1;
  const featureIdxs =
    options.featureIndices ??
    Array.from({ length: totalCols }, (_, i) => i).filter((i) => i !== labelIdx);

  if (featureIdxs.length === 0) {
    throw new Error('At least one feature column must be mapped.');
  }

  const rows = dataLines.length;
  const numFeatures = featureIdxs.length;
  const features = new Float64Array(rows * numFeatures);
  const y = new Uint8Array(rows);

  for (let r = 0; r < rows; r += 1) {
    const cells = dataLines[r]!.split(delimiter);
    if (cells.length !== totalCols) {
      throw new Error(
        `Row ${r + 1 + startLine} has ${cells.length} columns; expected ${totalCols}.`,
      );
    }

    const labelRaw = cells[labelIdx] ?? '';
    const classId = parseClassLabel(labelRaw);
    if (classId === null) {
      throw new Error(
        `Row ${r + 1 + startLine} has unknown class label "${labelRaw}". Expected one of ${CLASS_NAMES.join(', ')} or 0..3.`,
      );
    }
    y[r] = classId;

    const baseOffset = r * numFeatures;
    for (let f = 0; f < numFeatures; f += 1) {
      const colIdx = featureIdxs[f]!;
      const rawVal = cells[colIdx]?.trim() ?? '';
      const numVal = Number(rawVal);
      if (!rawVal || !Number.isFinite(numVal)) {
        throw new Error(
          `Row ${r + 1 + startLine}, column ${colIdx + 1} has non-numeric value "${rawVal}".`,
        );
      }
      features[baseOffset + f] = numVal;
    }
  }

  const defaults = defaultNamesForCount(numFeatures);
  const featureNames =
    options.featureNames ??
    (headerCells
      ? featureIdxs.map((idx, i) => headerCells[idx] || defaults.featureNames[i] || `F${i + 1}`)
      : defaults.featureNames);

  return {
    id: options.id,
    name: options.name,
    source: options.source,
    features,
    y,
    rows,
    numFeatures,
    featureNames,
    sensorAnglesDeg: defaults.sensorAnglesDeg,
  };
}
