export type RouteIconName =
  | 'Terminal'
  | 'Database'
  | 'Radar'
  | 'Layers'
  | 'Code2'
  | 'FileCheck2'
  | 'BarChart3'
  | 'Compass'
  | 'Gauge'
  | 'Trophy'
  | 'Download'
  | 'Palette';

export interface RouteMeta {
  path: string;
  label: string;
  shortLabel: string;
  phase: string;
  description: string;
  deliverables: readonly string[];
  icon: RouteIconName;
  shortcut?: string;
  hidden?: boolean;
}

export const ROUTES: readonly RouteMeta[] = [
  {
    path: '/',
    label: 'Overview',
    shortLabel: 'HOME',
    phase: 'Home',
    description:
      'Stereo workspace for importing Google Colab navigation models and simulating them autonomously.',
    deliverables: ['4 focused workspace tabs', 'Colab JSON model upload', '3-path simulator'],
    icon: 'Terminal',
    shortcut: '0',
    hidden: true,
  },
  {
    path: '/techniques',
    label: '1. Techniques & Sim',
    shortLabel: 'TECH',
    phase: 'Tab 1',
    description:
      'Import your 9 Colab-trained models and test autonomous robot navigation across Easy, Medium, and Hard paths.',
    deliverables: [
      'Colab link & JSON model importer',
      '9 techniques (Regression, Logistic, MLE, PCA, RF, Trees, KNN, NB)',
      'Autonomous 3-path simulator (Easy, Medium, Hard)',
    ],
    icon: 'Code2',
    shortcut: '1',
  },
  {
    path: '/paper',
    label: '2. Base Paper Comparison',
    shortLabel: 'PAPER',
    phase: 'Tab 2',
    description:
      'Compare Madi & Baba-Ali (2019) published CNN + CFS + KNN numbers directly against your Base Paper Colab run.',
    deliverables: [
      'Exact published Tables 2-5 benchmarks (2/4/24 sensors)',
      'Side-by-side comparison with your PaperKNN Colab model',
      'Autonomous robot run for Base Paper policy',
    ],
    icon: 'FileCheck2',
    shortcut: '2',
  },
  {
    path: '/differences',
    label: '3. What We Did Differently',
    shortLabel: 'DIFF',
    phase: 'Tab 3',
    description:
      'Clear breakdown of how our 9-technique Colab pipeline, leakage-free validation, and 3-path simulator improve on the base paper.',
    deliverables: [
      '9 techniques vs 5 classical WEKA classifiers',
      'Strict CV & rare Slight-Left-Turn Macro-F1 evaluation',
      'Closed-loop Easy / Medium / Hard simulation testing',
    ],
    icon: 'Layers',
    shortcut: '3',
  },
  {
    path: '/comparison',
    label: '4. Full Comparison',
    shortLabel: 'COMP',
    phase: 'Tab 4',
    description:
      'Full comparison between all 9 techniques, Base Paper targets, autonomous path scores, and CSV/JSON result exports.',
    deliverables: [
      'Unified leaderboard: Ours (9 methods) vs Base Paper',
      'Confusion matrix breakdown & accuracy/F1 chart',
      'Export comparison CSV, path runs CSV, and session JSON',
    ],
    icon: 'BarChart3',
    shortcut: '4',
  },
] as const;

export const PRIMARY_NAV_ROUTES = ROUTES.filter((r) => !r.hidden);

export function getRouteMeta(pathname: string): RouteMeta {
  const normalized = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  return ROUTES.find((r) => r.path === normalized) ?? ROUTES[0]!;
}
