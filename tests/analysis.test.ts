import { describe, expect, it } from 'vitest';
import reference from './fixtures/analysis-reference.json';
import { SAMPLE_INPUT } from './fixtures/person';
import type { BirthInput } from '../src/types';
import { buildChartAt, generateWesternChart, getPlanetLongitude } from '../src/services/astronomyEngine';
import { buildFortuneDossier } from '../src/services/fortuneNarrativeEngine';
import { getNatalPoints, type SkyPlanet } from '../src/services/personalSignalEngine';
import { buildReadingFocus } from '../src/services/readingBriefEngine';
import { buildShareText } from '../src/services/shareCardGenerator';
import { buildChildReport } from '../src/services/analysis/childChart';
import { HORARY_TOPICS, castHorary, readQuestions } from '../src/services/analysis/horary';
import { buildLifeCycles } from '../src/services/analysis/lifeCycles';
import { type LifeEvent, rectify } from '../src/services/analysis/rectification';
import { bondSentence, buildRelationship, circularMidpoint, describeRelationshipForAi, possessive } from '../src/services/analysis/relationship';
import { DAY_MS, findContacts, findSolarReturn, jdOf, longitudeOf, msOf, progressedJd, separation, transitMovers } from '../src/services/analysis/skyContacts';
import { buildYearMap, yearHighlights } from '../src/services/analysis/yearMap';
import { buildYearSky } from '../src/services/analysis/yearSky';

const NOW = new Date('2026-12-27T12:00:00Z');
const PARTNER: BirthInput = { ...SAMPLE_INPUT, name: 'Can Deneme', birthDate: '1992-11-03', birthTime: '08:10' };
const NO_TIME: BirthInput = { ...SAMPLE_INPUT, birthTime: '12:00', timeUnknown: true };
const chart = generateWesternChart(SAMPLE_INPUT);
const natalSun = longitudeOf(chart, 'sun');
const dossier = buildFortuneDossier(SAMPLE_INPUT, false);
const minutes = (a: number, b: number) => Math.abs(a - b) * 1440;

describe('against Swiss Ephemeris', () => {
  it('finds the solar return to within two minutes, with its angles', () => {
    for (const expected of reference.solarReturns) {
      const jd = jdOf(findSolarReturn(natalSun, chart.telemetry.julianDay, expected.year));
      expect(minutes(jd, expected.jd)).toBeLessThan(2);
      const at = buildChartAt({ jd, latitude: 41.0082, longitude: 28.9784, houseSystem: 'placidus', ayanamsa: 'lahiri' });
      expect(separation(at.ascendant.tropicalLongitude, expected.asc)).toBeLessThan(0.6);
      expect(separation(at.midheaven.tropicalLongitude, expected.mc)).toBeLessThan(0.6);
      expect(separation(longitudeOf(at, 'moon'), expected.moon)).toBeLessThan(0.05);
    }
  });

  it('places Regiomontanus cusps', () => {
    for (const r of reference.regiomontanus) {
      const houses = buildChartAt({ jd: r.jd, latitude: r.lat, longitude: r.lon, houseSystem: 'regiomontanus', ayanamsa: 'lahiri' }).houses;
      houses.forEach((h, i) => expect(separation(h.tropicalLongitude, r.cusps[r.cusps.length - 12 + i])).toBeLessThan(0.05));
    }
  });

  it('moves progressed planets one day for a year', () => {
    const { target, sun, moon, venus } = reference.progressed;
    const jd = progressedJd(chart.telemetry.julianDay, msOf(target));
    expect(separation(getPlanetLongitude('sun', jd), sun)).toBeLessThan(0.02);
    expect(separation(getPlanetLongitude('moon', jd), moon)).toBeLessThan(0.05);
    expect(separation(getPlanetLongitude('venus', jd), venus)).toBeLessThan(0.02);
  });

  it('dates every transit of the reference year', () => {
    const from = Date.UTC(2026, 11, 27, 12);
    const points = getNatalPoints(chart, false);
    const ids = [...new Set(reference.transits.map((t) => t[0] as SkyPlanet))];
    const found = findContacts('transit', transitMovers(ids), points, { from: from - 90 * DAY_MS, to: from + 365 * DAY_MS, stepDays: 3, orb: 1 });
    for (const [planet, natal, , jd] of reference.transits) {
      const hit = found
        .filter((c) => c.transitId === planet && c.natalId === natal)
        .flatMap((c) => c.exact)
        .some((d) => Math.abs(jdOf(d.getTime()) - (jd as number)) < 0.35);
      expect(hit, `${planet}-${natal}`).toBe(true);
    }
  });

  it('dates the Saturn return', () => {
    const cycle = buildLifeCycles(SAMPLE_INPUT, chart, NOW).cycles.find((c) => c.id === 's4')!;
    expect(cycle.dates).toHaveLength(reference.saturnReturns.length);
    expect(Math.abs(jdOf(cycle.dates[0].getTime()) - reference.saturnReturns[0])).toBeLessThan(1);
  });
});

describe('year map', () => {
  const map = buildYearMap(SAMPLE_INPUT, dossier, { now: NOW });

  it('covers twelve months and explains every theme with its evidence', () => {
    expect(map.months).toHaveLength(12);
    expect(map.themes.length).toBeGreaterThan(2);
    for (const t of map.themes) {
      expect(t.evidence.length).toBeGreaterThan(0);
      expect(t.strength === 'güçlü').toBe(t.techniques.length >= 3);
    }
  });

  it('uses no house, angle or Moon when the birth time is unknown', () => {
    const blind = buildYearMap(NO_TIME, buildFortuneDossier(NO_TIME, true), { now: NOW });
    expect(blind.solarReturns).toHaveLength(0);
    const text = JSON.stringify(blind.evidence.map((e) => e.basis));
    expect(text).not.toMatch(/\bev\b|Yükselen|Tepe Noktası|doğumdaki Ay |ilerleyen Ay|İlerletilmiş Ay/);
  });

  it('casts the birthday chart for the place where the birthday is spent', () => {
    const away = buildYearMap(SAMPLE_INPUT, dossier, { now: NOW, returnPlace: { latitude: 40.71, longitude: -74, label: 'New York' } });
    expect(away.solarReturns[0].date).toEqual(map.solarReturns[0].date);
    expect(away.solarReturns[0].chart.ascendant.tropicalLongitude).not.toBeCloseTo(map.solarReturns[0].chart.ascendant.tropicalLongitude, 0);
    expect(away.solarReturns[0].place).toBe('New York');
  });

  it('says every date in short plain words, taken from the calculated contact', () => {
    for (const e of map.months.flatMap((m) => m.events)) {
      for (const line of [e.what, e.act]) expect(line.split(' ').length, line).toBeLessThanOrEqual(8);
      expect(`${e.topic} ${e.what} ${e.act}`).not.toMatch(/transit|kare|üçgen|kavuşum|\bev\b/i);
      expect(e.basis).toMatch(/\d{4}/);
    }
    const { easiest, hardest, next } = yearHighlights(map);
    const lean = map.months.map((m) => m.support - m.effort);
    expect(easiest && easiest.support - easiest.effort).toBe(Math.max(...lean));
    expect(hardest && hardest.support - hardest.effort).toBe(Math.min(...lean));
    expect(next!.date.getTime()).toBeGreaterThanOrEqual(NOW.getTime());
  });

  it('reaches the AI for a question on the same subject', () => {
    expect(buildReadingFocus(dossier, SAMPLE_INPUT, 'Bu yıl işte ne olacak?')).toContain('12 AYLIK YOL HARİTASI');
  });
});

describe('relationship', () => {
  const report = buildRelationship(SAMPLE_INPUT, PARTNER);

  it('takes the shorter way round between two degrees', () => {
    expect(circularMidpoint(350, 20)).toBeCloseTo(5);
    expect(circularMidpoint(20, 350)).toBeCloseTo(5);
    expect(circularMidpoint(100, 140)).toBeCloseTo(120);
  });

  it('puts names in the right form', () => {
    expect(['Ayşe', 'Can', 'Deniz', 'Umut', 'Gül', 'Ali', 'Fatma', 'O'].map(possessive)).toEqual(['Ayşe’nin', 'Can’ın', 'Deniz’in', 'Umut’un', 'Gül’ün', 'Ali’nin', 'Fatma’nın', 'Onun']);
  });

  it('gives six separate subjects and never a percentage', () => {
    expect(report.themes).toHaveLength(6);
    expect(JSON.stringify(report)).not.toContain('%');
    expect(describeRelationshipForAi(report)).toContain('yüzdesi');
  });

  it('is the same relationship whoever is entered first', () => {
    const other = buildRelationship(PARTNER, SAMPLE_INPUT);
    report.themes.forEach((t, i) => {
      expect(other.themes[i].support).toBeCloseTo(t.support, 6);
      expect(other.themes[i].effort).toBeCloseTo(t.effort, 6);
    });
    expect(other.composite.sunSignTr).toBe(report.composite.sunSignTr);
  });

  it('leaves the Moon, angles and houses of an unknown time out', () => {
    const blind = buildRelationship(SAMPLE_INPUT, { ...PARTNER, birthTime: '12:00', timeUnknown: true });
    expect(blind.notes).toHaveLength(1);
    const evidence = blind.themes.flatMap((t) => t.evidence.map((e) => e.text)).join('|');
    expect(evidence).not.toMatch(/Can (Ay|Yükselen|Tepe Noktası)/);
    expect(blind.overlays.every((o) => o.host === 'Can' ? false : true)).toBe(true);
    expect(blind.composite.moonSignTr).toBeUndefined();
  });
});

describe('question chart', () => {
  it('turns away what a chart cannot answer', () => {
    for (const bad of ['', '???', 'Para?', 'Ben ne zaman öleceğim acaba?', 'Eşim beni aldatıyor mu acaba?', 'Kanser olur muyum yakında?']) {
      expect(readQuestions(bad, 'work'), bad).toHaveProperty('problem');
    }
    expect(readQuestions('Bugün oraya gitmeli miyim?')).toMatchObject({ needsTopic: true });
  });

  it('understands the subject of its own examples without a picked chip', () => {
    for (const t of HORARY_TOPICS.filter((x) => x.id !== 'love')) {
      expect(readQuestions(t.example), t.example).toMatchObject({ questions: [{ topic: t.id }] });
    }
    expect(readQuestions('Onunla yeniden görüşecek miyiz?')).toMatchObject({ questions: [{ topic: 'love' }] });
  });

  it('accepts several questions at once and reads each from its own house', () => {
    const money = readQuestions('Parasal şansım  ?  Yada yatırım nelere yapmalıyım', 'money');
    expect(money).toMatchObject({ questions: [{ topic: 'money', text: 'Parasal şansım? Yatırım nelere yapmalıyım?' }] });
    expect('note' in money && money.note).toContain('hangi yatırımın kazandıracağını söyleyemez');
    const two = readQuestions('İşe girer miyim? Sevgilimle aram düzelir mi?');
    expect(two).toMatchObject({ questions: [{ topic: 'work' }, { topic: 'love' }] });
    expect(readQuestions('İşe girer miyim\nSevgilimle aram düzelir mi')).toEqual(two);
    expect(readQuestions('Bu yıl yeni bir\nişe girer miyim')).toMatchObject({ questions: [{ text: 'Bu yıl yeni bir işe girer miyim?' }] });
  });

  it('tells a description from a yes or no question and explains itself in full', () => {
    const cast = (question: string) => castHorary({ question, topic: 'money', askedAt: new Date('2026-12-27T17:15:00Z'), location: SAMPLE_INPUT.location });
    expect(cast('Parasal şansım?').open).toBe(true);
    expect(cast('Param gelir mi?').open).toBe(false);
    const r = cast('Param gelir mi?');
    expect(r.story.length).toBeGreaterThanOrEqual(3);
    for (const s of r.story) expect(s.text && s.basis, s.title).toBeTruthy();
    expect(r.support + r.effort).toBeGreaterThan(0);
  });

  it('records the moment and place, and never says a flat yes or no', () => {
    const leans = new Set<string>();
    for (let i = 0; i < 24; i++) {
      const askedAt = new Date(Date.UTC(2026, 6, 1, 7) + i * 7.3 * DAY_MS);
      const r = castHorary({ question: 'Bu iş olur mu?', topic: HORARY_TOPICS[i % HORARY_TOPICS.length].id, askedAt, location: SAMPLE_INPUT.location });
      expect(r.askedAtUtc).toBe(askedAt.toISOString());
      expect(r.place).toBe('İstanbul');
      expect(r.testimonies.length).toBeGreaterThan(0);
      expect(`${r.headline} ${r.plain}`).not.toMatch(/kesinlikle|mutlaka|^evet|^hayır/i);
      expect(r.testimonies.some((t) => /Uranüs|Neptün|Plüton/.test(t.basis))).toBe(false);
      leans.add(r.lean);
    }
    expect(leans.size).toBe(3);
  });
});

it('shows the question time on the clock of the chosen place', () => {
  const askedAt = new Date('2026-07-01T07:00:00Z');
  const ask = (location: BirthInput['location']) =>
    castHorary({ question: 'Bu iş olur mu?', topic: 'work', askedAt, location }).askedAtLocal;
  const { timeZoneId: _, ...place } = SAMPLE_INPUT.location;
  expect(ask({ ...place, country: 'Japonya' })).toContain('16:00');
  expect(ask({ ...place, country: 'Bilinmeyen', timezone: -5 })).toContain('02:00');
});

describe('child chart', () => {
  it('gives suggestions that fit the age, from the same chart', () => {
    const at = (year: number) => buildChildReport({ ...SAMPLE_INPUT, birthDate: '2026-03-10' }, new Date(Date.UTC(year, 5, 1)));
    const [baby, small, school, teen] = [2026, 2030, 2035, 2041].map(at);
    const tips = [baby, small, school, teen].map((r) => r.sections.map((s) => s.tryThis).join('|'));
    expect(new Set(tips).size).toBe(4);
    expect(baby.talkTitle).toContain('izleyeceğin');
    expect(baby.notes.join()).toContain('çok küçük');
    expect(teen.traits).toEqual(baby.traits);
    for (const t of baby.traits) expect(t.basis).toMatch(/°/);
  });

  it('speaks to the parent without labels, forecasts or diagnoses', () => {
    for (let i = 0; i < 40; i++) {
      const birthDate = new Date(Date.UTC(2012, 0, 5) + i * 131 * DAY_MS).toISOString().slice(0, 10);
      const r = buildChildReport({ ...SAMPLE_INPUT, birthDate, timeUnknown: i % 2 === 0 }, NOW);
      expect(r.sections).toHaveLength(i % 2 === 0 ? 6 : 7);
      expect(JSON.stringify(r.sections)).not.toMatch(/hiperaktif|dikkat eksik|otizm|zeki|üstün|sorunlu|olacak|meslek|hasta/i);
    }
  });

  it('says so when the Moon changed sign on a birthday without a time', () => {
    const reports = Array.from({ length: 6 }, (_, i) => buildChildReport({ ...NO_TIME, birthDate: `2018-03-1${i}` }, NOW));
    expect(reports.some((r) => r.notes.some((n) => n.includes('Ay burcu kesin değil')))).toBe(true);
    expect(reports.some((r) => r.notes.length === 1)).toBe(true);
    for (const r of reports) {
      const both = r.notes.length === 2;
      for (const s of r.sections.filter((x) => x.id === 'feeling' || x.id === 'limits')) {
        expect(s.text.startsWith('İki olasılık var.')).toBe(both);
      }
    }
  });
});

describe('birth time search', () => {
  const event = (i: number, date: string, precision: LifeEvent['precision'] = 'day'): LifeEvent => ({ id: `${i}`, date, precision, kind: 'other', importance: 2 });
  const dates = ['2012-04-03', '2015-06-20', '2018-09-08', '2020-03-02', '2022-11-12'];

  it('offers three to five times that stay apart, and repeats its answer', () => {
    const run = () => rectify(SAMPLE_INPUT, { from: '00:00', to: '23:59' }, dates.map((d, i) => event(i, d)));
    const r = run();
    expect(r.candidates.length).toBeGreaterThanOrEqual(3);
    expect(r.candidates.length).toBeLessThanOrEqual(5);
    r.candidates.forEach((a, i) => r.candidates.slice(i + 1).forEach((b) => expect(Math.abs(a.minutes - b.minutes)).toBeGreaterThanOrEqual(12)));
    expect(r.ascendants).toHaveLength(12);
    expect(run()).toEqual(r);
  });

  it('does not claim reliability from vague dates', () => {
    const r = rectify(SAMPLE_INPUT, { from: '08:00', to: '10:00' }, dates.slice(0, 3).map((d, i) => event(i, d, 'year')));
    expect(r.reliability).toBe('düşük');
  });

  it('rarely calls random dates reliable', () => {
    let high = 0;
    for (let i = 0; i < 20; i++) {
      const random = dates.map((_, k) => event(k, new Date(Date.UTC(2000, 0, 1) + ((i * 977 + k * 1931 + i * k * 313) % 9500) * DAY_MS).toISOString().slice(0, 10)));
      if (rectify(SAMPLE_INPUT, { from: '12:00', to: '16:00' }, random).reliability === 'yüksek') high++;
    }
    expect(high).toBeLessThanOrEqual(3);
  });
});

it('puts the site link in every shared text', () => {
  const text = buildShareText({ kind: 'analysis', kicker: 'x', headline: 'Başlık', body: 'Metin' });
  expect(text).toContain('https://muneccime.pages.dev');
});

it('draws the same easiest and hardest month that the text names', () => {
  const map = buildYearMap(SAMPLE_INPUT, dossier, { now: NOW });
  const { easiest, hardest } = yearHighlights(map);
  const stars = buildYearSky(map);
  expect(stars).toHaveLength(12);
  expect(stars.findIndex((s) => s.role === 'easiest')).toBe(easiest ? map.months.indexOf(easiest) : -1);
  expect(stars.findIndex((s) => s.role === 'hardest')).toBe(hardest ? map.months.indexOf(hardest) : -1);
  expect(Math.max(...stars.map((s) => Math.abs(s.height)))).toBeCloseTo(1);
});

describe('Relationship sentences', () => {
  it('tells every contact a report can show in its own words, with both names', () => {
    for (let n = 0; n < 40; n++) {
      const other = { ...PARTNER, birthDate: `${1960 + n}-${String((n % 12) + 1).padStart(2, '0')}-${String((n % 27) + 1).padStart(2, '0')}` };
      for (const e of buildRelationship(SAMPLE_INPUT, other).themes.flatMap((t) => t.evidence)) {
        expect(e.plain, e.text).not.toMatch(/burada birbirine|burada zaman zaman|[{}]|undefined|(\S+), \1’/);
      }
    }
  });

  it('keeps the sides straight whichever chart the planet is in', () => {
    expect(bondSentence('moon', 'saturn', 'Ayşe', 'Can', false)).toBe('Can ciddileşince Ayşe kendini yargılanmış hissedebilir.');
    expect(bondSentence('saturn', 'moon', 'Ayşe', 'Can', false)).toBe('Ayşe mesafeli davranınca Can sevilmediğini düşünebilir.');
  });
});
