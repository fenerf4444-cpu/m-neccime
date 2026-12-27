import { describe, expect, it } from 'vitest';
import { SAMPLE_INPUT } from './fixtures/person';
import { getPlanetLongitude } from '../src/services/astronomyEngine';
import { buildFortuneDossier } from '../src/services/fortuneNarrativeEngine';
import { MONTH_REACH, contactsAt, getMonthCycle, monthQuestion } from '../src/services/analysis/monthCycles';
import { jdOf, longitudeOf, separation } from '../src/services/analysis/skyContacts';
import { spreadMarkers } from '../src/services/analysis/spreadMarkers';

const NOW = new Date('2026-12-27T12:00:00Z');
const dossier = buildFortuneDossier(SAMPLE_INPUT, false);
const untimed = buildFortuneDossier({ ...SAMPLE_INPUT, birthTime: '12:00', timeUnknown: true }, true);
const months = Array.from({ length: MONTH_REACH * 2 + 1 }, (_, i) => getMonthCycle(dossier, i - MONTH_REACH, NOW));
const day = (d: Date) => d.toISOString().slice(0, 10);

describe('month cycles', () => {
  it('names a peak only on days when the angle is exact in the sky', () => {
    for (const { lead } of months) {
      if (!lead) continue;
      const natal = dossier.westernChart;
      const point =
        lead.contact.natalId === 'asc' ? natal.ascendant.tropicalLongitude
        : lead.contact.natalId === 'mc' ? natal.midheaven.tropicalLongitude
        : longitudeOf(natal, lead.contact.natalId);
      for (const at of lead.exact) {
        const sky = getPlanetLongitude(lead.contact.transitId, jdOf(at.getTime()));
        expect(separation(sky, point + lead.offset)).toBeLessThan(0.01);
      }
    }
  });

  it('agrees with itself about where in the cycle the month falls', () => {
    for (const { lead, start, end, headline } of months) {
      if (!lead) {
        expect(headline).toBe('Sakin bir ay.');
        continue;
      }
      const inside = lead.exact.some((d) => d >= start && d < end);
      if (lead.exact.length > 0) expect(lead.phase === 'peak').toBe(inside);
      if (lead.phase === 'coming') expect(lead.exact.every((d) => d >= end)).toBe(true);
      if (lead.phase === 'fading') expect(lead.exact.every((d) => d < start)).toBe(true);
    }
  });

  it('keeps every dated line inside its month and in order', () => {
    for (const m of months) {
      const dates = m.days.map((d) => d.date);
      expect(dates.every((d) => d >= m.start && d < m.end)).toBe(true);
      expect([...dates].sort((a, b) => +a - +b)).toEqual(dates);
      expect(m.moons.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('finds the known sky of February 2027', () => {
    // Published: annular eclipse 6 Feb, full Moon 20 Feb (penumbral only), Mercury and Mars retrograde.
    const february = getMonthCycle(dossier, 2, NOW);
    expect(february.moons.map((m) => [m.kind, day(m.date), m.signTr, m.eclipse])).toEqual([
      ['new', '2027-02-06', 'Kova', true],
      ['full', '2027-02-20', 'Başak', false],
    ]);
    expect(february.retrogrades.map((r) => [r.planet, day(r.from), day(r.to)])).toEqual([
      ['mercury', '2027-02-09', '2027-03-03'],
      ['mars', '2027-01-10', '2027-04-01'],
    ]);
  });

  it('leaves out houses, the angles and the birth Moon when the time is unknown', () => {
    for (let offset = -3; offset <= 6; offset++) {
      const m = getMonthCycle(untimed, offset, NOW);
      expect(m.sunHouses).toEqual([]);
      expect(m.moons.every((x) => x.house === undefined)).toBe(true);
      expect(`${m.basis.join()} ${monthQuestion(m)}`).not.toMatch(/doğumdaki (Ay|Yükselen|Tepe Noktası) /);
      expect(m.text).not.toContain('Ayın konusu');
    }
  });

  it('finds the contacts of one moment', () => {
    const sun = longitudeOf(dossier.westernChart, 'sun');
    expect(contactsAt([{ id: 'saturn', longitude: sun + 90.4 }], dossier)[0]).toMatchObject({ skyId: 'saturn', natalId: 'sun', kind: 'hard' });
    expect(contactsAt([{ id: 'saturn', longitude: sun + 48 }], dossier).filter((c) => c.natalId === 'sun')).toEqual([]);
  });
});

describe('markers on the wheel', () => {
  it('stay apart and in order, also in a tight group across 0°', () => {
    for (const longitudes of [[0, 1, 2], [359, 0, 1, 2, 180], [10, 10, 10, 10], [2, 100, 358, 1]]) {
      const placed = spreadMarkers(longitudes, 7);
      placed.forEach((a, i) => placed.slice(i + 1).forEach((b) => expect(separation(a, b)).toBeGreaterThan(6.9)));
    }
    expect(spreadMarkers([0, 1, 2], 7).map((x) => Math.round((x + 180) % 360) - 180)).toEqual([-6, 1, 8]);
    expect(spreadMarkers([40, 200, 90], 7)).toEqual([40, 200, 90]);
  });
});
