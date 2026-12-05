import { describe, expect, it } from 'vitest';
import {
  contrastRatio,
  evaluatePaletteContrast,
  meetsWcagAA,
  relativeLuminance,
} from '@/lib/contrast';
import { PALETTE } from '@/lib/tokens';

describe('WCAG contrast calculation and token palette audit', () => {
  it('computes canonical black-vs-white contrast ratio as 21:1', () => {
    expect(relativeLuminance('#000000')).toBe(0);
    expect(relativeLuminance('#ffffff')).toBeCloseTo(1, 5);
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 5);
    expect(meetsWcagAA(4.5)).toBe(true);
    expect(meetsWcagAA(4.49)).toBe(false);
  });

  it('verifies all readable text, semantic, and class tokens pass WCAG AA >= 4.5:1 on all surfaces', () => {
    const checks = evaluatePaletteContrast();
    const readablePairs = checks.filter((c) => c.foregroundName !== '--text-mute');

    expect(readablePairs.length).toBeGreaterThan(0);
    for (const pair of readablePairs) {
      expect(
        pair.passesNormalAA,
        `${pair.foregroundName} (${pair.foregroundHex}) on ${pair.backgroundName} (${pair.backgroundHex}) measured ${pair.ratio}:1`,
      ).toBe(true);
    }
  });

  it('audits --text-mute (#6b6b6b) >= 3.0:1 (UI/large threshold) and records its <4.5 normal-text limit', () => {
    const muteOnBg = contrastRatio(PALETTE.textMute, PALETTE.bg);
    const muteOnSurface = contrastRatio(PALETTE.textMute, PALETTE.surface);
    const muteOnSurface2 = contrastRatio(PALETTE.textMute, PALETTE.surface2);

    expect(muteOnBg).toBeGreaterThanOrEqual(3.0);
    expect(muteOnSurface).toBeGreaterThanOrEqual(3.0);
    expect(muteOnSurface2).toBeGreaterThanOrEqual(3.0);

    // Honest assertion documenting why interactive/essential text uses --text-dim (#a3a3a3) instead:
    expect(muteOnBg).toBeLessThan(4.5);
  });
});
