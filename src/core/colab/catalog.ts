export type TechniqueId =
  | 'linear_regression'
  | 'multiple_regression'
  | 'logistic_regression'
  | 'mle'
  | 'pca'
  | 'random_forest'
  | 'decision_tree'
  | 'knn'
  | 'naive_bayes'
  | 'paper_m1_knn'
  | 'paper_m2_cnn'
  | 'paper_m3_cnn_cfs';

export const BASE_PAPER_COLAB_URL =
  'https://colab.research.google.com/drive/1FX2Afh9ti7Attqzf3JIpF1TxUwf-H93d#scrollTo=AaUnPgT9fgVx';

export interface TechniqueCatalogItem {
  id: TechniqueId;
  order: number;
  name: string;
  shortName: string;
  family: string;
  summary: string;
  isBasePaper?: boolean;
  paperStage?: 1 | 2 | 3;
}

export const BASE_PAPER_MODELS: readonly TechniqueCatalogItem[] = [
  {
    id: 'paper_m1_knn',
    order: 10,
    paperStage: 1,
    isBasePaper: true,
    name: '1st Model · Standard KNN (Full Dataset)',
    shortName: 'Paper M1 (KNN)',
    family: 'Base Paper #1',
    summary:
      'Madi & Baba-Ali Table 2 & 3 baseline: full 5,456-row KNN (k=1) with MinMax scaling. High accuracy (98.8% / 97.2% / 88.17%) but slowest test time (3.91s / 4.05s / 6.88s).',
  },
  {
    id: 'paper_m2_cnn',
    order: 11,
    paperStage: 2,
    isBasePaper: true,
    name: '2nd Model · KNN + Hart CNN (Set Reduction)',
    shortName: 'Paper M2 (CNN)',
    family: 'Base Paper #2',
    summary:
      'Table 3 row-reduced KNN using Hart (1968) Condensed Nearest Neighbor (keeps 169 / 369 / 952 rows): up to 19x speedup with 97.58% / 96.04% / 90.52% accuracy.',
  },
  {
    id: 'paper_m3_cnn_cfs',
    order: 12,
    paperStage: 3,
    isBasePaper: true,
    name: '3rd Model · KNN + CNN + CFS (Proposed Champion)',
    shortName: 'Paper M3 (CNN+CFS)',
    family: 'Base Paper #3',
    summary:
      'Table 5 combined improvement: Hart CNN set reduction + WEKA CFS attribute selection (2 of 4 or 7 of 24 attrs) achieving 98.69% (12x) and 92.57% (8x).',
  },
] as const;

export const TECHNIQUES_CATALOG: readonly TechniqueCatalogItem[] = [
  {
    id: 'linear_regression',
    order: 1,
    name: 'Linear Regression',
    shortName: 'Linear Reg',
    family: 'Regression',
    summary: 'Fits linear score boundaries over ultrasonic readings (one-vs-rest argmax).',
  },
  {
    id: 'multiple_regression',
    order: 2,
    name: 'Multiple Regression',
    shortName: 'Multi Reg',
    family: 'Regression',
    summary:
      'Multi-input linear predictor weighing all sensors simultaneously with regularization.',
  },
  {
    id: 'logistic_regression',
    order: 3,
    name: 'Logistic Regression',
    shortName: 'Logistic Reg',
    family: 'Linear Classifier',
    summary: 'Multinomial softmax classifier learning calibrated turn probabilities.',
  },
  {
    id: 'mle',
    order: 4,
    name: 'Maximum Likelihood Estimation',
    shortName: 'MLE',
    family: 'Statistical',
    summary:
      'Estimates class-conditional sensor likelihood parameters to pick highest-likelihood turns.',
  },
  {
    id: 'pca',
    order: 5,
    name: 'Principal Component Analysis',
    shortName: 'PCA',
    family: 'Dimensionality',
    summary: 'Projects correlated 24-ray scans onto top orthogonal axes before classification.',
  },
  {
    id: 'random_forest',
    order: 6,
    name: 'Random Forest',
    shortName: 'Random Forest',
    family: 'Ensemble',
    summary: 'Bagged ensemble of decision trees voting robustly across curved walls and corners.',
  },
  {
    id: 'decision_tree',
    order: 7,
    name: 'Decision Trees',
    shortName: 'Decision Tree',
    family: 'Tree',
    summary: 'Axis-aligned if-then distance thresholds (matches WEKA J48 / CART style).',
  },
  {
    id: 'knn',
    order: 8,
    name: 'K-Nearest Neighbors (KNN)',
    shortName: 'KNN',
    family: 'Instance',
    summary: 'Classifies live sensor scans directly against nearest memorized training examples.',
  },
  {
    id: 'naive_bayes',
    order: 9,
    name: 'Naive Bayes',
    shortName: 'Naive Bayes',
    family: 'Probabilistic',
    summary:
      'Fast independent Gaussian sensor model for lightweight probabilistic turn prediction.',
  },
  ...BASE_PAPER_MODELS,
] as const;

export interface PaperBenchmarkRow {
  stage: 1 | 2 | 3 | null;
  method: string;
  dataset: '2 Sensors' | '4 Sensors' | '24 Sensors';
  accuracyPct: number;
  trainTimeSec: number;
  testTimeSec: number;
  reducedRows?: number;
  selectedAttrs?: string;
  speedup?: string;
}

export const PAPER_PUBLISHED_BENCHMARKS: readonly PaperBenchmarkRow[] = [
  {
    stage: 1,
    method: '1st Model · KNN (Full Dataset)',
    dataset: '2 Sensors',
    accuracyPct: 98.8,
    trainTimeSec: 0.01,
    testTimeSec: 3.91,
    reducedRows: 5456,
    selectedAttrs: '2 of 2',
  },
  {
    stage: 1,
    method: '1st Model · KNN (Full Dataset)',
    dataset: '4 Sensors',
    accuracyPct: 97.2,
    trainTimeSec: 0.01,
    testTimeSec: 4.05,
    reducedRows: 5456,
    selectedAttrs: '4 of 4',
  },
  {
    stage: 1,
    method: '1st Model · KNN (Full Dataset)',
    dataset: '24 Sensors',
    accuracyPct: 88.17,
    trainTimeSec: 0.01,
    testTimeSec: 6.88,
    reducedRows: 5456,
    selectedAttrs: '24 of 24',
  },
  {
    stage: 2,
    method: '2nd Model · KNN + CNN (Set Reduction)',
    dataset: '2 Sensors',
    accuracyPct: 97.58,
    trainTimeSec: 0,
    testTimeSec: 0.2,
    reducedRows: 169,
    selectedAttrs: '2 of 2',
    speedup: '19x',
  },
  {
    stage: 2,
    method: '2nd Model · KNN + CNN (Set Reduction)',
    dataset: '4 Sensors',
    accuracyPct: 96.04,
    trainTimeSec: 0,
    testTimeSec: 0.44,
    reducedRows: 369,
    selectedAttrs: '4 of 4',
    speedup: '9x',
  },
  {
    stage: 2,
    method: '2nd Model · KNN + CNN (Set Reduction)',
    dataset: '24 Sensors',
    accuracyPct: 90.52,
    trainTimeSec: 0.01,
    testTimeSec: 2.18,
    reducedRows: 952,
    selectedAttrs: '24 of 24',
    speedup: '3x',
  },
  {
    stage: 3,
    method: '3rd Model · KNN + CNN + CFS (Champion)',
    dataset: '4 Sensors',
    accuracyPct: 98.69,
    trainTimeSec: 0,
    testTimeSec: 0.34,
    reducedRows: 369,
    selectedAttrs: '2 of 4',
    speedup: '12x',
  },
  {
    stage: 3,
    method: '3rd Model · KNN + CNN + CFS (Champion)',
    dataset: '24 Sensors',
    accuracyPct: 92.57,
    trainTimeSec: 0,
    testTimeSec: 0.88,
    reducedRows: 952,
    selectedAttrs: '7 of 24',
    speedup: '8x',
  },
];
