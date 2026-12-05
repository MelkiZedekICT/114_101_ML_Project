export type ClassId = 0 | 1 | 2 | 3;

export const PALETTE = {
  bg: '#000000',
  surface: '#0a0a0a',
  surface2: '#111111',
  border: '#1f1f1f',
  borderStrong: '#2e2e2e',
  text: '#fafafa',
  textDim: '#a3a3a3',
  textMute: '#6b6b6b',
  ok: '#6ee7a0',
  warn: '#f5c451',
  bad: '#ff5c5c',
  chartGrid: '#1a1a1a',
} as const;

export const SURFACE_TOKENS = ['bg', 'surface', 'surface2'] as const;
export type SurfaceToken = (typeof SURFACE_TOKENS)[number];

export interface NavClassSpec {
  id: ClassId;
  name: 'Move-Forward' | 'Slight-Right-Turn' | 'Sharp-Right-Turn' | 'Slight-Left-Turn';
  short: 'FWD' | 'SR' | 'HR' | 'SL';
  color: string;
  shape: 'triangle-up' | 'chevron-right' | 'double-right' | 'chevron-left';
  defaultV: number;
  defaultW: number;
}

export const NAV_CLASSES: readonly NavClassSpec[] = [
  {
    id: 0,
    name: 'Move-Forward',
    short: 'FWD',
    color: '#f5f5f5',
    shape: 'triangle-up',
    defaultV: 0.35,
    defaultW: 0.0,
  },
  {
    id: 1,
    name: 'Slight-Right-Turn',
    short: 'SR',
    color: '#8ab4f8',
    shape: 'chevron-right',
    defaultV: 0.25,
    defaultW: -0.35,
  },
  {
    id: 2,
    name: 'Sharp-Right-Turn',
    short: 'HR',
    color: '#f2c14e',
    shape: 'double-right',
    defaultV: 0.05,
    defaultW: -1.0,
  },
  {
    id: 3,
    name: 'Slight-Left-Turn',
    short: 'SL',
    color: '#c792ea',
    shape: 'chevron-left',
    defaultV: 0.25,
    defaultW: 0.35,
  },
] as const;

export const TOKEN_SWATCHES = [
  { name: '--bg', hex: PALETTE.bg, role: 'Primary viewport background' },
  { name: '--surface', hex: PALETTE.surface, role: 'Panel and chrome surface' },
  { name: '--surface-2', hex: PALETTE.surface2, role: 'Elevated control / hover surface' },
  { name: '--border', hex: PALETTE.border, role: '1px hairline border' },
  { name: '--border-strong', hex: PALETTE.borderStrong, role: 'Active / interactive border' },
  { name: '--text', hex: PALETTE.text, role: 'Primary text and crisp strokes' },
  { name: '--text-dim', hex: PALETTE.textDim, role: 'Secondary readable text' },
  { name: '--text-mute', hex: PALETTE.textMute, role: 'Muted metadata & dividers' },
  { name: '--ok', hex: PALETTE.ok, role: 'Semantic pass / healthy state' },
  { name: '--warn', hex: PALETTE.warn, role: 'Semantic caution / warning state' },
  { name: '--bad', hex: PALETTE.bad, role: 'Semantic error / collision state' },
] as const;
