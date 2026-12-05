import { NAV_CLASSES, PALETTE, SURFACE_TOKENS } from './tokens';

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export function parseHexColor(hex: string): RgbColor {
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    throw new Error(`Invalid 6-digit hex color: ${hex}`);
  }
  return {
    r: Number.parseInt(clean.slice(0, 2), 16),
    g: Number.parseInt(clean.slice(2, 4), 16),
    b: Number.parseInt(clean.slice(4, 6), 16),
  };
}

function linearizeChannel(channel255: number): number {
  const c = channel255 / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const { r, g, b } = parseHexColor(hex);
  return 0.2126 * linearizeChannel(r) + 0.7152 * linearizeChannel(g) + 0.0722 * linearizeChannel(b);
}

export function contrastRatio(foregroundHex: string, backgroundHex: string): number {
  const l1 = relativeLuminance(foregroundHex);
  const l2 = relativeLuminance(backgroundHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function meetsWcagAA(ratio: number, largeOrUi = false): boolean {
  return ratio >= (largeOrUi ? 3.0 : 4.5);
}

export interface TokenContrastCheck {
  foregroundName: string;
  foregroundHex: string;
  backgroundName: string;
  backgroundHex: string;
  ratio: number;
  passesNormalAA: boolean;
  passesLargeOrUiAA: boolean;
}

export function evaluatePaletteContrast(): TokenContrastCheck[] {
  const foregrounds: Array<{ name: string; hex: string }> = [
    { name: '--text', hex: PALETTE.text },
    { name: '--text-dim', hex: PALETTE.textDim },
    { name: '--text-mute', hex: PALETTE.textMute },
    { name: '--ok', hex: PALETTE.ok },
    { name: '--warn', hex: PALETTE.warn },
    { name: '--bad', hex: PALETTE.bad },
    ...NAV_CLASSES.map((c) => ({ name: `class:${c.name}`, hex: c.color })),
  ];

  const results: TokenContrastCheck[] = [];
  for (const bgKey of SURFACE_TOKENS) {
    const bgHex = PALETTE[bgKey];
    for (const fg of foregrounds) {
      const ratio = contrastRatio(fg.hex, bgHex);
      results.push({
        foregroundName: fg.name,
        foregroundHex: fg.hex,
        backgroundName: `--${bgKey === 'surface2' ? 'surface-2' : bgKey}`,
        backgroundHex: bgHex,
        ratio: Number(ratio.toFixed(2)),
        passesNormalAA: meetsWcagAA(ratio, false),
        passesLargeOrUiAA: meetsWcagAA(ratio, true),
      });
    }
  }
  return results;
}
