import { describe, expect, it } from 'vitest';
import { LAGNA_LORD_GUIDE, NAKSHATRA_SHADOW, TEN_GODS } from '../src/data/depthGuides';
import { ENNEAGRAM_QUESTIONS, type EnneagramAnswers, finishEnneagram, rankEnneagram, scoreEnneagram } from '../src/services/enneagramEngine';
import { buildFortuneDossier } from '../src/services/fortuneNarrativeEngine';
import { type Throw, readCast, readFocus, throwCoins } from '../src/services/iChingEngine';
import { buildBaziDepth, strengthOf, tenGod } from '../src/services/schools/baziDepth';
import { buildBazi } from '../src/services/schools/baziEngine';
import { buildJyotishDepth } from '../src/services/schools/jyotishDepth';
import { buildSchoolReports, readPortrait } from '../src/services/schools/schoolReadings';
import { SAMPLE_INPUT } from './fixtures/person';

const NOW = new Date('2026-12-27T19:30:00Z');

describe('Enneagram test', () => {
  it('puts every pair of types side by side exactly once', () => {
    const pairs = ENNEAGRAM_QUESTIONS.flatMap(({ options: o }) => [[0, 1], [0, 2], [1, 2]].map(([a, b]) => [o[a].type, o[b].type].sort().join('-')));
    expect(pairs).toHaveLength(36);
    expect(new Set(pairs).size).toBe(36);
  });

  it('finds a person who always answers as one type, whichever type it is', () => {
    for (let own = 1; own <= 9; own++) {
      const answers: EnneagramAnswers = {};
      for (const { id, options } of ENNEAGRAM_QUESTIONS) {
        const types = options.map((o) => o.type);
        const most = types.includes(own) ? own : types[0];
        answers[id] = { most, least: types.find((t) => t !== most)! };
      }
      expect(rankEnneagram(answers)[0]).toBe(own);
      expect(scoreEnneagram(answers)[own - 1]).toBe(4);
      const { type, wing } = finishEnneagram(answers, own);
      expect(type).toBe(own);
      expect([(own + 7) % 9 + 1, own % 9 + 1]).toContain(wing);
    }
  });
});

describe('I Ching throw', () => {
  it('draws 6, 7, 8 and 9 as often as three coins do', () => {
    const seen: Record<number, number> = { 6: 0, 7: 0, 8: 0, 9: 0 };
    const n = 16000;
    for (let i = 0; i < n; i++) seen[throwCoins().reduce<number>((a, b) => a + b, 0)]++;
    for (const [sum, share] of [[6, 1 / 8], [7, 3 / 8], [8, 3 / 8], [9, 1 / 8]]) expect(Math.abs(seen[sum] / n - share)).toBeLessThan(0.025);
  });

  it('builds the figure from the bottom and turns the old lines', () => {
    const y: Throw = [2, 2, 3];
    const oldYang: Throw = [3, 3, 3];
    // Thunder below earth is 24; when its only solid line turns, earth alone is left: 2.
    const r = readCast('Soru', [oldYang, [2, 3, 3], [2, 3, 3], [2, 3, 3], [2, 3, 3], [2, 3, 3]]);
    expect([r.primary.number, r.future!.number, r.focus.line]).toEqual([24, 2, 1]);
    expect(readCast('Soru', [y, y, y, y, y, y]).primary.number).toBe(1);
  });

  it('follows Zhu Xi on what to read', () => {
    const read = (c: number[]) => { const { lead, line } = readFocus(c); return [lead, line]; };
    expect(read([])).toEqual(['primary', null]);
    expect(read([2, 5])).toEqual(['primary', 5]);
    expect(read([1, 2, 3])).toEqual(['both', null]);
    expect(read([1, 2, 4, 6])).toEqual(['future', 3]);
    expect(read([1, 2, 3, 4, 6])).toEqual(['future', 5]);
    expect(read([1, 2, 3, 4, 5, 6])).toEqual(['future', null]);
  });

  it('answers with the hexagram the rule points to', () => {
    const still: Throw = [2, 2, 3];
    const moving: Throw = [3, 3, 3];
    const cast = (changing: number[]) => readCast('', [1, 2, 3, 4, 5, 6].map((n) => (changing.includes(n) ? moving : still)));
    for (const c of [[], [2], [2, 5], [1, 2, 3]]) expect(cast(c).answer).toBe(cast(c).primary);
    for (const c of [[2, 3, 4], [1, 2, 4, 6], [1, 2, 3, 4, 5, 6]]) expect(cast(c).answer).toBe(cast(c).future);
  });
});

describe('Chinese depth', () => {
  it('names the ten gods as the classical table does', () => {
    // Day master Jia (yang wood) against the ten stems in order.
    expect(Array.from({ length: 10 }, (_, s) => TEN_GODS[tenGod(s, 0)].hanzi)).toEqual(['比肩', '劫財', '食神', '傷官', '偏財', '正財', '七殺', '正官', '偏印', '正印']);
  });

  it('weighs the season above the rest', () => {
    const p = (stem: number, branch: number) => ({ stem, branch });
    // Wood in a wood month with wood and water around it, and wood in a metal month among metal.
    expect(strengthOf({ year: p(8, 0), month: p(0, 2), day: p(0, 2), hour: p(1, 3) }).level).toBe('strong');
    expect(strengthOf({ year: p(6, 8), month: p(7, 9), day: p(0, 6), hour: p(4, 9) }).level).toBe('weak');
  });

  it('keeps quiet about strength when the unknown hour could change it, and lists ten years', () => {
    let hidden = 0;
    for (let d = 1; d <= 28; d++) {
      const input = { ...SAMPLE_INPUT, birthDate: `1990-10-${String(d).padStart(2, '0')}` };
      const { strength, needs, years } = buildBaziDepth(buildBazi(input, true, NOW));
      if (!strength) { hidden++; expect(needs).toEqual([]); }
      expect(years.map((y) => y.year)).toEqual([2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034, 2035]);
    }
    expect(hidden).toBeGreaterThan(0);
    // In January the Chinese year is still the old one.
    expect(buildBaziDepth(buildBazi(SAMPLE_INPUT, false, new Date('2027-01-15T09:00:00Z'))).years[0].year).toBe(2026);
  });
});

describe('Vedic depth', () => {
  it('reads houses, soul planet and bonds from the sidereal chart', () => {
    const r = buildJyotishDepth(buildFortuneDossier(SAMPLE_INPUT).vedicChart);
    // Leo rises; its lord, the Sun, stands in Taurus, the tenth.
    expect(r.lordOf(1)).toEqual({ lord: 'sun', house: 10 });
    expect(r.houses.flatMap((h) => h.planets)).toHaveLength(9);
    expect(r.ranking[0].planet).toBe('saturn');
    // Saturn in Aquarius on the seventh, and Jupiter with the Moon in Scorpio.
    expect(r.yogas.filter((y) => !y.weak).map((y) => y.id)).toEqual(['shasha', 'gajakesari', 'budhaditya']);
  });

  it('has a text for each star and each house', () => {
    expect([NAKSHATRA_SHADOW.length, LAGNA_LORD_GUIDE.length]).toEqual([27, 12]);
  });
});

it('draws the portrait only from what is known', () => {
  const unknown = { ...SAMPLE_INPUT, timeUnknown: true };
  for (const [input, u] of [[SAMPLE_INPUT, false], [unknown, true]] as const) {
    const dossier = buildFortuneDossier(input, u);
    const lines = readPortrait(buildSchoolReports(input, dossier, NOW), dossier, input);
    expect(lines.some((l) => l.id === 'hd')).toBe(!u);
    // The sign-based guess of the type is never told as a trait.
    expect(lines.some((l) => l.id === 'enneagram')).toBe(false);
    for (const l of lines) expect(l.text).not.toMatch(/undefined|NaN|^$/);
  }
});
