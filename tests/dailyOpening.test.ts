import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildDailyOpening, type ToldOpening } from '../src/services/dailyOpening';
import { buildDailyPulse } from '../src/services/dailyPulseEngine';
import { buildFortuneDossier } from '../src/services/fortuneNarrativeEngine';
import { SAMPLE_INPUT } from './fixtures/person';

function openingOn(day: Date, recent: ToldOpening[] = []) {
  vi.useFakeTimers({ now: day });
  const dossier = buildFortuneDossier(SAMPLE_INPUT);
  return buildDailyOpening(SAMPLE_INPUT, dossier, buildDailyPulse(dossier, day), day, recent)!;
}

describe('daily opening', () => {
  afterEach(() => vi.useRealTimers());

  it('never repeats a sentence or its reason within a week, and speaks of today, the week and the month', () => {
    const told: ToldOpening[] = [];
    const scopes = new Set<string>();
    for (let i = 0; i < 10; i++) {
      const o = openingOn(new Date(2026, 11, 28 + i, 9), told);
      scopes.add(o.scope);
      expect(o.basis).not.toBe('');
      expect(told.slice(0, 7).map((t) => t.headline)).not.toContain(o.headline);
      expect(told.slice(0, 7).map((t) => t.basis)).not.toContain(o.basis);
      told.unshift(o);
    }
    expect(scopes).toEqual(new Set(['today', 'week', 'month']));
  }, 20000);

  it('stays the same from morning to evening', () => {
    expect(openingOn(new Date(2026, 11, 29, 8)).headline).toBe(openingOn(new Date(2026, 11, 29, 21)).headline);
  });

  it('greets a birthday whatever was told before', () => {
    const o = openingOn(new Date(2027, 4, 15, 10));
    expect(o.headline).toBe('Yeni yaşın kutlu olsun.');
    expect(o.story).toContain('32 yaşına');
  });
});
