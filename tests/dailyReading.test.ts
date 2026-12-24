import { afterEach, describe, expect, it, vi } from 'vitest';
import { TRAIT_FREQUENCY } from '../src/data/traitFrequency';
import {
  FIRST_READING_LABEL,
  keepToldFacts,
  listToldFacts,
  type ArchiveRecord,
} from '../src/services/archiveMemoryService';
import { findChartSurprises } from '../src/services/chartSurpriseEngine';
import { buildDailyPulse, describePulseForAi, linkCardToDay } from '../src/services/dailyPulseEngine';
import {
  fitAnswer,
  getSavedReading,
  loadDayReading,
  pickSurpriseIndex,
  type DayReading,
} from '../src/services/dayReadingService';
import { buildPersonAiMemory } from '../src/services/lifeProfileService';
import { buildFortuneDossier } from '../src/services/fortuneNarrativeEngine';
import { TAROT_DECK } from '../src/services/tarotEngine';
import type { BirthInput } from '../src/types';

const birth = (birthDate: string, birthTime = '09:40', timeUnknown = false): BirthInput => ({
  name: 'Deniz Kaya',
  birthDate,
  birthTime,
  location: {
    district: '', city: 'Ankara', country: 'Türkiye', latitude: 39.93, longitude: 32.86, timezone: 3,
  },
  houseSystem: 'placidus',
  ayanamsa: 'lahiri',
  timeUnknown,
});
const dossierOf = (input: BirthInput) => buildFortuneDossier(input, input.timeUnknown);
const NOW = new Date('2026-12-23T12:00:00+03:00');
const DATES = Array.from({ length: 30 }, (_, i) => `${1960 + i}-${String(1 + (i % 12)).padStart(2, '0')}-${String(1 + ((i * 7) % 28)).padStart(2, '0')}`);

function stubStorage() {
  const store = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  });
}

afterEach(() => vi.unstubAllGlobals());

describe('chart surprises', () => {
  const firsts = DATES.map((d, i) =>
    findChartSurprises(dossierOf(birth(d, `${String((i * 5) % 24).padStart(2, '0')}:15`)))
  );

  it('opens with something for everyone, and rarely the same sentence', () => {
    expect(firsts.every((s) => s.length > 0)).toBe(true);
    expect(new Set(firsts.map((s) => s[0].headline)).size).toBeGreaterThan(15);
  });

  it('shows only frequencies that were counted, rarest first', () => {
    for (const list of firsts) {
      const percents = list.flatMap((s) => s.percent ?? []);
      expect(percents).toEqual([...percents].sort((a, b) => a - b));
      for (const s of list) {
        if (s.percent === undefined) continue;
        expect(s.percent).toBe(
          Math.max(TRAIT_FREQUENCY.timeKnown[s.key] ?? 0, 100 / TRAIT_FREQUENCY.births)
        );
      }
    }
  });

  it('says nothing about houses or angles when the birth time is unknown', () => {
    for (const d of DATES) {
      for (const s of findChartSurprises(dossierOf(birth(d, '12:00', true)))) {
        expect(s.houseNumbers).toEqual([]);
        expect(s.planetIds).not.toContain('moon');
        expect(`${s.headline} ${s.story} ${s.basis}`).not.toMatch(/Yükselen|Tepe Noktası|\. ev/);
      }
    }
  });
});

describe('daily pulse', () => {
  const pulse = buildDailyPulse(dossierOf(birth('1990-05-14')), NOW);

  it('covers seven days in a row and ends each line with its calculated basis', () => {
    expect(pulse.week.map((d) => d.date.getDate())).toEqual([23, 24, 25, 26, 27, 28, 29]);
    for (const day of pulse.week) {
      if (day.tone === 'open') expect(day.balance).toBeGreaterThan(0);
      if (day.tone === 'tense') expect(day.balance).toBeLessThan(0);
      for (const line of [day.open, day.careful]) {
        if (line) expect(line.basis).toMatch(/^Gökyüzündeki .+ doğum haritandaki /);
      }
    }
  });

  it('leaves out hours that are already over', () => {
    const late = new Date('2026-12-23T22:00:00+03:00');
    for (const d of DATES) {
      const { today } = buildDailyPulse(dossierOf(birth(d)), late);
      for (const line of [today.open, today.careful]) {
        const end = line?.when.match(/–(\d{2}):/)?.[1];
        if (end) expect(Number(end)).toBeGreaterThanOrEqual(late.getHours());
      }
    }
  });

  it('differs between two charts on the same day', () => {
    const other = buildDailyPulse(dossierOf(birth('1978-11-02')), NOW);
    expect(describePulseForAi(other)).not.toBe(describePulseForAi(pulse));
  });

  it('ties a card to the planet it stands for in this chart', () => {
    const dossier = dossierOf(birth('1990-05-14'));
    const empress = TAROT_DECK.find((c) => c.name.includes('Empress'))!;
    const venus = dossier.westernChart.planets.find((p) => p.id === 'venus')!;
    const link = linkCardToDay({ card: empress, isReversed: false }, dossier, NOW);
    expect(link.planetIds).toEqual(['venus']);
    expect(link.natal).toContain(venus.tropicalSign.nameTr);
  });
});

describe('expectations', () => {
  const pulses = DATES.map((d) => buildDailyPulse(dossierOf(birth(d)), NOW));

  it('gives each person events of the day and of the week, each about something else', () => {
    for (const { todayEvents, weekEvents } of pulses) {
      expect(todayEvents.length).toBeGreaterThan(0);
      expect(weekEvents.length).toBeGreaterThan(1);
      for (const list of [todayEvents, weekEvents]) {
        expect(new Set(list.map((e) => e.area)).size).toBe(list.length);
        expect(list.every((e) => /^Gökyüzündeki /.test(e.basis))).toBe(true);
      }
      expect(todayEvents.every((e) => e.end > NOW.getTime())).toBe(true);
      expect(weekEvents.every((e) => e.start > NOW.getTime())).toBe(true);
    }
  });

  it('does not tell everyone the same day', () => {
    const texts = pulses.map((p) => p.todayEvents.map((e) => e.when + e.text).join());
    expect(new Set(texts).size).toBeGreaterThan(24);
  });
});

describe('day reading', () => {
  it('keeps the calculated times and replaces lines that are missing or name another hour', () => {
    const pulse = buildDailyPulse(dossierOf(birth('1990-05-14')), NOW);
    const local: DayReading = {
      opening: 'yerel', today: pulse.todayEvents, week: pulse.weekEvents,
      open: 'yerel', careful: 'yerel', nameLine: 'yerel', question: 'yerel',
    };
    const fitted = fitAnswer(
      { opening: 'Yeni.', b1: 'Biri arayacak.', h1: 'Saat 09:30 iyi.', open: 'Saat 14.10 sonrası ara.', careful: '', nameLine: '', question: 'Ne?' },
      local,
      'DESTEK (14:10–18:20)'
    );
    expect(fitted.today[0]).toEqual({ ...pulse.todayEvents[0], text: 'Biri arayacak.' });
    expect(fitted.week).toEqual(pulse.weekEvents);
    expect(fitted).toMatchObject({ opening: 'Yeni.', open: 'Saat 14.10 sonrası ara.', careful: 'yerel', question: 'Ne?' });
  });

  it('does not show a saved reading after the chart was corrected', async () => {
    stubStorage();
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ opening: 'Yeni.' })));
    const input = birth('1990-05-14');
    const dossier = dossierOf(input);
    await loadDayReading(
      { dossier, input, pulse: buildDailyPulse(dossier, NOW), records: [], accuracyCalibration: '', log: [] },
      findChartSurprises(dossier)[0]
    );
    expect(getSavedReading<DayReading>('day', input)?.opening).toBe('Yeni.');
    expect(getSavedReading('day', { ...input, houseSystem: 'whole_sign' })).toBeNull();
    expect(getSavedReading('day', { ...input, location: { ...input.location, longitude: 30 } })).toBeNull();
  });

  it('falls back to calculated text and says so when the AI cannot answer', async () => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ error: 'Kota doldu.' }), { status: 429 }));
    const input = birth('1990-05-14');
    const dossier = dossierOf(input);
    const [surprise] = findChartSurprises(dossier);
    const result = await loadDayReading(
      { dossier, input, pulse: buildDailyPulse(dossier, NOW), records: [], accuracyCalibration: '', log: [] },
      surprise
    );
    expect(result).toMatchObject({ isLocal: true, notice: 'Kota doldu.', opening: surprise.story });
  });

  it('opens with the rarest trait first and with another one the next day', () => {
    const records = [{ createdAt: '2026-12-22T20:00:00.000Z' }] as ArchiveRecord[];
    expect(pickSurpriseIndex(3, [], NOW)).toBe(0);
    expect(pickSurpriseIndex(3, records, NOW)).toBe(1);
  });
});

describe('remembering the person', () => {
  it('keeps only what the person said themself', () => {
    const said = 'İki yıldır evliyim, yeni bir iş arıyorum. Bu hafta uygun mu?';
    expect(keepToldFacts(['İki yıldır evli', 'Yeni bir iş arıyor'], said)).toHaveLength(2);
    expect(keepToldFacts(['Annesiyle arası bozuk'], said)).toEqual([]);
    expect(keepToldFacts(['İki yıldır evli'], undefined)).toEqual([]);
    expect(keepToldFacts('evli', said)).toEqual([]);
  });

  it('puts those facts first in what the AI is told', () => {
    const input = birth('1990-05-14');
    const records = [
      {
        id: '1', question: FIRST_READING_LABEL, answer: 'Metin', dateLabelTr: '22 Aralık',
        createdAt: '2026-12-22T10:00:00.000Z', learnedFacts: ['Yeni bir iş arıyor'],
        liveSnapshot: { topTransitKeys: [], moonPhaseName: 'Dolunay' },
      },
    ] as unknown as ArchiveRecord[];
    expect(listToldFacts(records)).toEqual(['Yeni bir iş arıyor']);
    expect(buildPersonAiMemory(dossierOf(input), records, input)).toMatch(
      /^KİŞİNİN KENDİ ANLATTIKLARI[^]*- Yeni bir iş arıyor/
    );
  });
});
