import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { trimRecords, isDream, type ArchiveRecord } from '../src/services/archiveMemoryService';
import { DECISION_TOPICS, buildDayCalendar, decide, describeCalendarForAi, pickDays } from '../src/services/decisionEngine';
import { describeDreamLocally, loadDreamReading, readDreamNight, recurringThemes, themesOf } from '../src/services/dreamService';
import { buildFortuneDossier } from '../src/services/fortuneNarrativeEngine';
import { buildDailyPulse } from '../src/services/dailyPulseEngine';
import type { BirthInput } from '../src/types';

const input: BirthInput = {
  name: 'Deniz Kaya', birthDate: '1991-05-12', birthTime: '07:15',
  location: { city: 'İzmir', country: 'Türkiye', latitude: 38.42, longitude: 27.14, timezone: 3, timeZoneId: 'Europe/Istanbul' },
  houseSystem: 'placidus', ayanamsa: 'lahiri',
};
const dossier = buildFortuneDossier(input);
const NOW = new Date('2026-12-28T12:00:00+03:00');

beforeEach(() => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined, removeItem: () => undefined });
});
afterEach(() => vi.unstubAllGlobals());

describe('Dream diary', () => {
  it('finds subjects by whole words only', () => {
    expect(themesOf('Denizde yüzüyordum, sonra annem geldi')).toEqual(['Su', 'Aile']);
    expect(themesOf('Dişlerim döküldü')).toEqual(['Dişler']);
    expect(themesOf('Okulda sınava geç kaldım')).toEqual(['Sınav, okul ve iş']);
    // Near misses: "suç", "evet", "dedi", "düşündüm".
    expect(themesOf('Suç işledim dedi, evet diye düşündüm')).toEqual([]);
    expect(recurringThemes(['Denizdeydim', 'Yağmur yağıyordu', 'Bir ev gördüm'])).toEqual([{ label: 'Su', count: 2 }]);
  });

  it('reads the night before the morning, and hides the house without a birth time', () => {
    const night = readDreamNight(dossier, '2026-12-28');
    expect(night.label).toBe('27 Aralık’ı 28 Aralık’a bağlayan gece');
    expect(night.house).toBeGreaterThan(0);
    // The full moon was on 24 December 2026.
    expect(night.phase).toBeGreaterThan(0.5);
    expect(readDreamNight(dossier, '2027-01-01').label).toBe('31 Aralık’ı 1 Ocak’a bağlayan gece');
    expect(readDreamNight(dossier, '2026-10-01').label).toBe('30 Eylül’ü 1 Ekim’e bağlayan gece');
    expect(readDreamNight(buildFortuneDossier({ ...input, timeUnknown: true }), '2026-12-28').house).toBeUndefined();
  });

  it('answers on the device when the AI is out, without explaining symbols', async () => {
    vi.stubGlobal('fetch', async () => Response.json({ error: 'Kota doldu.' }, { status: 429 }));
    const night = readDreamNight(dossier, '2026-12-28');
    const reading = await loadDreamReading(
      { dossier, input, pulse: buildDailyPulse(dossier, NOW), records: [], accuracyCalibration: '', log: [] },
      night,
      'Yılan gördüm'
    );
    expect(reading).toMatchObject({ isLocal: true, notice: 'Kota doldu.' });
    expect(reading.reading).toBe(describeDreamLocally(night, 'Yılan gördüm', []).reading);
    expect(`${reading.reading} ${reading.link}`).not.toMatch(/yılan|düşman/i);
  });

  it('is never trimmed away by long talks', () => {
    const record = (i: number, topicLabel: string) => ({ id: String(i), topicLabel }) as ArchiveRecord;
    const kept = trimRecords([...Array.from({ length: 9 }, (_, i) => record(i, 'Aşk')), record(9, 'Rüya')], 5);
    expect(kept).toHaveLength(6);
    expect(kept.filter(isDream)).toHaveLength(1);
  });
});

describe('Good day calendar', () => {
  it('covers a month and agrees with the answer for today', () => {
    for (const { id } of DECISION_TOPICS) {
      const days = buildDayCalendar(dossier, id, NOW);
      expect(days).toHaveLength(31);
      expect(days[0].verdict).toBe(decide(dossier, id, NOW).verdict);
      for (const d of days) expect(d.reasons.length).toBeGreaterThan(0);
    }
  });

  it('recommends only days it rated well', () => {
    const days = buildDayCalendar(dossier, 'sign', NOW);
    const { best, worst } = pickDays(days);
    expect(best.every((d) => d.verdict === 'go')).toBe(true);
    expect(worst.every((d) => d.verdict === 'wait')).toBe(true);
    expect(describeCalendarForAi('İmza', days)).toContain('başka gün uydurma');
  });
});
