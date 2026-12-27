import { describe, expect, it } from 'vitest';
import { MANSION_GUIDE, MAYA_DAYS, NAKSHATRA_GUIDE } from '../src/data/schoolGuides';
import { SYSTEM_GUIDES } from '../src/data/systemGuides';
import { SYSTEM_SOURCES } from '../src/data/systemSources';
import { buildFortuneDossier } from '../src/services/fortuneNarrativeEngine';
import { animalBond, buildBazi, dayAndHour, hanzi, relationOf, seasonPillars } from '../src/services/schools/baziEngine';
import { buildJyotish } from '../src/services/schools/jyotishReport';
import { mayaDateOf } from '../src/services/schools/mayaEngine';
import { dayNumber, nextLocalMidnight } from '../src/services/schools/moment';
import { buildNucum, firdaria, isDayBirth, mansionOf, planetaryHours, subPeriods } from '../src/services/schools/nucumEngine';
import { readSchools } from '../src/services/schools/schoolReadings';
import FOUR_PILLARS from './fixtures/four-pillars.json';
import { SAMPLE_INPUT } from './fixtures/person';

const NOW = new Date('2026-12-27T19:30:00Z');
const day = (d: Date) => d.toISOString().slice(0, 10);

describe('Chinese pillars', () => {
  // Rows were made with lunar-javascript (6tail), an independent calendar library that keeps China time.
  it('match an independent calendar on 40 dates, borders of the year included', () => {
    for (const [y, m, d, h, min, ...expected] of FOUR_PILLARS as [number, number, number, number, number, string, string, string, string][]) {
      const wall = Date.UTC(y, m - 1, d, h, min);
      const season = seasonPillars(wall - 8 * 3600000, y, m);
      const clock = dayAndHour(wall);
      expect([season.year, season.month, clock.day, clock.hour].map(hanzi), `${y}-${m}-${d} ${h}:${min}`).toEqual(expected);
    }
  });

  it('take the hour from the Sun of the birthplace, not from the clock on the wall', () => {
    // In Istanbul the summer clock of 1995 ran about an hour ahead of the sundial.
    const r = buildBazi(SAMPLE_INPUT, false, NOW);
    expect(r.solarClock).toBe('13:29');
    expect(buildBazi({ ...SAMPLE_INPUT, birthTime: '15:30' }, false, NOW).clockWouldDiffer).toBe(true);
    expect(day(r.now.nextYearStarts)).toBe('2027-02-04');
  });

  it('leaves the hour open without a birth time', () => {
    const r = buildBazi(SAMPLE_INPUT, true, NOW);
    expect(r.hour).toBeNull();
    expect(Object.values(r.phaseCounts).reduce((a, b) => a + b)).toBe(6);
  });

  it('knows the bonds of elements and animals', () => {
    expect(relationOf('Ağaç', 'Ateş')).toBe('feedsMe');
    expect(relationOf('Su', 'Ateş')).toBe('rulesMe');
    expect(relationOf('Metal', 'Ateş')).toBe('iRule');
    expect(relationOf('Toprak', 'Ateş')).toBe('iFeed');
    // Rat: clash with Horse, pair with Ox, trio with Dragon and Monkey.
    expect([6, 1, 4, 8, 2].map((b) => animalBond(0, b))).toEqual(['clash', 'pair', 'trio', 'trio', 'none']);
    expect(animalBond(7, 6)).toBe('pair');
  });
});

describe('Maya count', () => {
  it('matches the dates the Smithsonian gives', () => {
    const at = (y: number, m: number, d: number) => {
      const r = mayaDateOf(dayNumber(y, m, d));
      return `${r.longCount} ${r.number} ${MAYA_DAYS[r.sign].name} ${r.haab}`;
    };
    expect(at(2012, 12, 21)).toBe('13.0.0.0.0 4 Ajaw 3 K’ank’in');
    expect(at(2000, 1, 1)).toBe('12.19.6.15.2 11 Ik’ 10 K’ank’in');
  });
});

it('turns the calendar at midnight of the place, year end included', () => {
  expect(nextLocalMidnight(new Date('2026-12-31T20:00:00Z'), SAMPLE_INPUT.location).toISOString()).toBe('2026-12-31T21:00:00.000Z');
  expect(nextLocalMidnight(new Date('2026-12-31T21:00:00Z'), SAMPLE_INPUT.location).toISOString()).toBe('2027-01-01T21:00:00.000Z');
});

describe('Müneccim tradition', () => {
  const { westernChart } = buildFortuneDossier(SAMPLE_INPUT);

  it('shares out 75 years, nodes last for day and night births', () => {
    for (const isDay of [true, false]) {
      const round = firdaria(0, isDay).slice(0, 9);
      expect(round.map((p) => p.lord).slice(-2)).toEqual(['rahu', 'ketu']);
      expect(round[0].lord).toBe(isDay ? 'sun' : 'moon');
      expect(round[8].end.getTime() / 86400000 / 365.2422).toBeCloseTo(75, 6);
    }
    expect(subPeriods(firdaria(0, true)[1]).map((p) => p.lord)).toEqual(['venus', 'mercury', 'moon', 'saturn', 'jupiter', 'mars', 'sun']);
    expect(subPeriods(firdaria(0, true)[7])).toEqual([]);
  });

  it('tells day from night in every house system', () => {
    for (const houseSystem of ['placidus', 'whole_sign', 'equal'] as const) {
      expect(buildFortuneDossier({ ...SAMPLE_INPUT, houseSystem }).hellenisticProfile.sect).toBe('Gündüz Haritası');
    }
    expect(isDayBirth(westernChart)).toBe(true);
    expect(isDayBirth(buildFortuneDossier({ ...SAMPLE_INPUT, birthTime: '23:30' }).westernChart)).toBe(false);
  });

  it('gives the first hour after sunrise to the lord of the day', () => {
    const hours = planetaryHours(new Date('2026-12-27T09:00:00Z'), SAMPLE_INPUT.location)!;
    expect(hours[0].lord).toBe('sun'); // a Sunday
    expect(hours[24 - 1].end.getTime()).toBeGreaterThan(hours[0].start.getTime() + 86000000);
    const { hoursAfter } = buildNucum(SAMPLE_INPUT, westernChart, false, NOW);
    expect(hoursAfter![0].lord).toBe('moon');
    // Before sunrise on Monday the night still belongs to Sunday.
    expect(planetaryHours(new Date('2026-12-28T02:00:00Z'), SAMPLE_INPUT.location)![0].start).toEqual(hours[0].start);
    expect(planetaryHours(NOW, { ...SAMPLE_INPUT.location, latitude: 78, longitude: 15 })).toBeNull();
  });

  it('cuts the sky into 28 stations', () => {
    expect([0, 12.85, 12.86, 359.9].map(mansionOf)).toEqual([0, 0, 1, 27]);
    const r = buildNucum(SAMPLE_INPUT, westernChart, false, NOW);
    expect(r.nextOwnMansion!.start.getTime()).toBeGreaterThan(NOW.getTime());
    expect(r.nextOwnMansion!.end.getTime() - r.nextOwnMansion!.start.getTime()).toBeLessThan(1.3 * 86400000);
  });
});

describe('Vedic chart', () => {
  const { vedicChart } = buildFortuneDossier(SAMPLE_INPUT);
  const at = (birthDate: string) => buildJyotish({ ...SAMPLE_INPUT, birthDate }, vedicChart, false, NOW);

  it('agrees with Swiss Ephemeris on the star of the Moon and Saturn’s borders', () => {
    // Swiss Ephemeris, Lahiri: Moon at 219.064° sidereal.
    expect(at('1995-05-15').stars).toEqual([16]);
    expect(at('1995-05-15').moonSigns).toEqual([7]);
    // Saturn enters sidereal Pisces 29 March 2025 and leaves Taurus for good 31 May 2032: Sade Sati of an Aries Moon.
    const aries = ['1995-04-02', '1995-04-01', '1995-03-31', '1995-04-03', '1995-03-30'].map(at).find((r) => r.moonSigns[0] === 0)!;
    expect(aries.saturn!.isNow).toBe(true);
    expect(day(aries.saturn!.start)).toBe('2025-03-29');
    expect(day(aries.saturn!.end)).toBe('2032-05-30');
  });

  it('hides the periods when the birth time is unknown', () => {
    const r = buildJyotish(SAMPLE_INPUT, vedicChart, true, NOW);
    expect(r.dasha).toBeNull();
    expect(r.lagnaSign).toBeNull();
  });
});

it('has a text for every station and a source for every system', () => {
  expect([NAKSHATRA_GUIDE.length, MANSION_GUIDE.length, MAYA_DAYS.length]).toEqual([27, 28, 20]);
  for (const { id } of SYSTEM_GUIDES) expect(SYSTEM_SOURCES[id].length).toBeGreaterThan(0);
});

it('says when something is uncertain instead of guessing', () => {
  const input = { ...SAMPLE_INPUT, timeUnknown: true };
  const r = readSchools(input, buildFortuneDossier(input, true), NOW);
  expect(r.vedic.notes[0]).toContain('hesaplanmadı');
  expect(r.nucum.notes[0]).toContain('gösterilmedi');
  expect(r.vedic.ai).toContain('tahmin yürütme');
});
