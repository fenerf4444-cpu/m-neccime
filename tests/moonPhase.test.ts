import { describe, expect, it } from 'vitest';
import { litPath, moonLight, moonPhaseAt } from '../src/services/moonPhase';

describe('moon phase', () => {
  // Published times: new moon 12 Aug 2026 17:37 UTC (a solar eclipse), full moon 28 Aug 2026 04:18 UTC (a lunar eclipse).
  it('matches the eclipses of August 2026', () => {
    const atNew = moonPhaseAt(new Date('2026-08-12T17:37:00Z'));
    expect(Math.min(atNew, 1 - atNew)).toBeLessThan(0.002);
    expect(moonPhaseAt(new Date('2026-08-28T04:18:00Z'))).toBeCloseTo(0.5, 2);
  });

  it('is dark at new, full at full and half lit in between', () => {
    expect(moonLight(0)).toBe(0);
    expect(moonLight(0.5)).toBe(1);
    expect(moonLight(0.25)).toBeCloseTo(0.5);
  });

  it('lights the right side while growing and the left side while shrinking', () => {
    expect(litPath(0.1, 60, 48)).toContain('0 0 1 60 108');
    expect(litPath(0.9, 60, 48)).toContain('0 0 0 60 108');
  });
});
