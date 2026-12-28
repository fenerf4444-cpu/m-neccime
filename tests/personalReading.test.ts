import { readdirSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildReadingFocus } from '../src/services/readingBriefEngine';
import { calculateJulianDay, generateWesternChart, getPlanetLongitude } from '../src/services/astronomyEngine';
import { drawDailyCard, getDailyCard } from '../src/services/dailyCardService';
import { buildDeepSynthesis } from '../src/services/deepSynthesisEngine';
import { buildFortuneDossier } from '../src/services/fortuneNarrativeEngine';
import { buildLocalReading } from '../src/services/localReadingEngine';
import { NOTABLE_PHOTOS } from '../src/data/notablePhotos';
import { NOTABLE_STORIES } from '../src/data/notableStories';
import { NOTABLE_FIELDS, NOTABLE_PROFILES } from '../src/data/notables';
import { PRESET_LOCATIONS } from '../src/services/locationService';
import { readQuestion } from '../src/services/localQuestionEngine';
import { computeMagazineTwinReport } from '../src/services/magazineTwinEngine';
import { buildNumerologyDossier } from '../src/services/numerologyEngine';
import { buildPersonalizedQuestionDeck } from '../src/services/questionDeckEngine';
import { TAROT_DECK } from '../src/services/tarotEngine';
import { buildTimeframeForecasts } from '../src/services/timeframeForecastEngine';
import type { BirthInput, DrawnCardState } from '../src/types';
import { SAMPLE_INPUT } from './fixtures/person';

const NAMES = ['Ayşe Yılmaz', 'Mehmet Demir', 'Elif Kaya', 'Can Öztürk', 'Zeynep Şahin'];
const pad = (n: number) => String(n).padStart(2, '0');

const people: BirthInput[] = Array.from({ length: 40 }, (_, i) => ({
  ...SAMPLE_INPUT,
  name: NAMES[i % NAMES.length],
  birthDate: `${1960 + ((i * 7) % 45)}-${pad(1 + ((i * 5) % 12))}-${pad(1 + ((i * 11) % 28))}`,
  birthTime: `${pad((i * 7) % 24)}:${pad((i * 13) % 60)}`,
  location: PRESET_LOCATIONS[i % PRESET_LOCATIONS.length],
}));
const dossiers = people.map((p) => buildFortuneDossier(p));
const distinct = (values: string[]) => new Set(values).size;
const firstSentence = (text: string) => text.split(/[.\n]/)[0];

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  });
});

describe('readings differ from person to person', () => {
  it('opens the first reading differently', () => {
    const texts = dossiers.map((d) => buildLocalReading(d, { mode: 'welcome' })!.text);
    expect(distinct(texts)).toBe(40);
    expect(distinct(texts.map(firstSentence))).toBeGreaterThan(30);
    expect(texts.join()).not.toMatch(/undefined|NaN|Invalid/);
  });

  it.each(['past', 'today', 'future', 'love', 'career'] as const)('tells its own %s', (horizon) => {
    const texts = dossiers.map(
      (d) => buildLocalReading(d, { mode: 'chat', focusHorizon: horizon })!.text
    );
    expect(distinct(texts)).toBeGreaterThan(35);
  });

  it('gives each person their own forecast on every tab, with its data', () => {
    const all = people.map((p, i) => buildTimeframeForecasts(p, dossiers[i]));
    for (const tab of [0, 1, 2, 3]) {
      const forecasts = all.map((f) => f[tab]);
      expect(distinct(forecasts.map((f) => f.headline))).toBeGreaterThan(20);
      expect(distinct(forecasts.map((f) => f.everydayMeaning))).toBeGreaterThan(35);
      expect(forecasts.every((f) => f.basis.length > 0 && f.suggestedDaysAhead >= 1)).toBe(true);
    }
    expect(JSON.stringify(all)).not.toMatch(/undefined|NaN|Invalid/);
  });
});

describe('signals come from the sky', () => {
  it('dates every exact transit where the planet really makes the aspect', () => {
    const angles: Record<string, number> = { kavuşum: 0, sekstil: 60, kare: 90, üçgen: 120, karşıt: 180 };
    let checked = 0;
    dossiers.forEach((d) => {
      for (const { window: w } of d.signals.all) {
        if (!w || w.orb > 0 || w.natalId === 'asc' || w.natalId === 'mc') continue;
        const at = w.peak;
        const jd = calculateJulianDay(
          at.getUTCFullYear(),
          at.getUTCMonth() + 1,
          at.getUTCDate(),
          at.getUTCHours() + at.getUTCMinutes() / 60
        );
        const natal = d.westernChart.planets.find((p) => p.id === w.natalId)!;
        const gap = Math.abs(getPlanetLongitude(w.transitId, jd) - natal.tropicalLongitude);
        expect(Math.abs(Math.min(gap, 360 - gap) - angles[w.aspectTr])).toBeLessThan(0.05);
        checked += 1;
      }
    });
    expect(checked).toBeGreaterThan(100);
  });

  it('keeps past, present and future on the right side of today', () => {
    const now = Date.now();
    for (const { signals } of dossiers) {
      expect(signals.past.every((s) => s.window!.end.getTime() < now)).toBe(true);
      expect(signals.upcoming.every((s) => s.window!.start.getTime() > now - 60_000)).toBe(true);
    }
  });

  it('passes the real personal numbers to the synthesis', () => {
    const num = buildNumerologyDossier('Deniz Örnek', '1995-05-15', new Date(2026, 11, 22));
    // 5 + (1+5) + (2+0+2+6) = 21 -> 3, then +12 -> 6, then +22 -> 1
    expect(num.numbers).toMatchObject({ personalYear: 3, personalMonth: 6, personalDay: 1 });
    const dossier = buildFortuneDossier(SAMPLE_INPUT);
    const bridge = buildDeepSynthesis(SAMPLE_INPUT, dossier).numerologyBridge;
    expect(bridge.personalYearDigit).toBe(dossier.numerology.numbers.personalYear);
    expect(bridge.personalYearDigit).toBeGreaterThan(0);
  });
});

it('tells the AI what day it is', () => {
  expect(dossiers[0].promptDossierText).toMatch(/BUGÜNÜN TARİHİ: \d+ \S+ \d{4}/);
});

describe('unknown birth time', () => {
  const input = { ...SAMPLE_INPUT, birthTime: '12:00', timeUnknown: true };
  const dossier = buildFortuneDossier(input);
  const housey = /yükselen|tepe noktası|\d+\. ev|profeksiyon|human design/i;
  const houseTitle = / Alanı\b|\(.* Alanı\)/;

  it('never reads houses or the ascendant', () => {
    const readings = (['past', 'today', 'future', 'love', 'career', 'karma'] as const).map(
      (focusHorizon) => buildLocalReading(dossier, { mode: 'chat', focusHorizon })!
    );
    const cards: DrawnCardState[] = TAROT_DECK.slice(0, 3).map((card, i) => ({
      card,
      isReversed: i === 1,
      isFlipped: true,
      position: { index: i, titleTr: 'Konum', descriptionTr: '' },
    }));
    const texts = [
      buildLocalReading(dossier, { mode: 'welcome' })!,
      ...readings,
      buildLocalReading(dossier, { mode: 'tarot', cards })!,
      ...buildTimeframeForecasts(input, dossier),
      ...computeMagazineTwinReport(input, dossier).magazineCards,
      ...buildPersonalizedQuestionDeck(dossier).filter((q) => q.category === 'chart_hooks'),
    ].map((x) => JSON.stringify(x));
    for (const text of texts) {
      expect(text).not.toMatch(housey);
      expect(text).not.toMatch(houseTitle);
    }
  });

  it('tells the AI to stay away from them', () => {
    const [rule] = dossier.promptDossierText.match(/DOĞUM SAATİ BİLİNMİYOR.*/)!;
    const rest = dossier.promptDossierText.replace(rule, '');
    expect(rest).not.toMatch(housey);
    expect(rest).not.toMatch(houseTitle);
    expect(buildReadingFocus(dossier, input, 'Bu yıl işim nasıl gidecek?')).not.toMatch(housey);
  });
});

it('does not repeat one warning for everybody', () => {
  expect(distinct(dossiers.map((d) => d.shadowWarnings[0]))).toBeGreaterThan(25);
});

describe('typed questions without the AI', () => {
  it.each([
    ['Eski sevgilim döner mi?', 'love', undefined],
    ['Param ne zaman düzelecek?', 'money', 'year'],
    ['İş değiştirmeli miyim?', 'career', undefined],
    ['Bu hafta annemle barışır mıyım?', 'love', 'week'],
    ['Sınavım nasıl geçer?', 'study', undefined],
    ['İşte bana bunu anlat', undefined, undefined],
    ['Bugün ne olur?', undefined, 'day'],
  ])('reads "%s"', (question, topic, span) => {
    const read = readQuestion(question);
    expect(read.topic?.id).toBe(topic);
    expect(read.span).toBe(span);
  });

  it('gives different questions different answers and does not repeat itself', () => {
    const ask = (i: number, question: string, usedLabels: string[] = []) =>
      buildLocalReading(dossiers[i], { mode: 'chat', question, birthInput: people[i], usedLabels })!;
    const questions = ['Bu hafta ne olur?', 'Param düzelir mi?', 'Eski sevgilim döner mi?', 'Bugün ne olur?'];
    dossiers.slice(0, 10).forEach((_, i) => {
      const answers = questions.map((q) => ask(i, q));
      expect(distinct(answers.map((a) => a.text))).toBe(4);
      expect(answers.every((a) => a.basis)).toBe(true);
      const again = ask(i, questions[2], [answers[2].activeFocus!.aspectLabel!]);
      expect(again.text).not.toBe(answers[2].text);
    });
  });
});

describe('daily card', () => {
  it('is drawn once a day and kept for that person', () => {
    expect(getDailyCard('a')).toBeNull();
    const first = drawDailyCard('a');
    expect(drawDailyCard('a')).toEqual(first);
    expect(getDailyCard('b')).toBeNull();
    expect(getDailyCard('a', new Date(Date.now() + 2 * 86400000))).toBeNull();
  });

  it('gives different cards, upright and reversed', () => {
    const draws = Array.from({ length: 60 }, (_, i) => drawDailyCard(`p${i}`));
    expect(distinct(draws.map((d) => d.card.id))).toBeGreaterThan(15);
    expect(distinct(draws.map((d) => String(d.isReversed)))).toBe(2);
  });
});

it('ranks look-alikes by placements that really match', () => {
  const report = computeMagazineTwinReport(people[3], dossiers[3]);
  for (const m of report.allMatches) {
    expect(m.similarityScore).toBeGreaterThanOrEqual(0);
    expect(m.similarityScore).toBeLessThanOrEqual(100);
    if (m.sharedTraits.length === 0) expect(m.magazineVerdict).toContain('Aynı burçta gezegeniniz yok');
  }
});

describe('look-alikes', () => {
  it('stay the same for the same birth data', () => {
    const ids = () => computeMagazineTwinReport(people[7], dossiers[7]).allMatches.map((m) => m.notable.id);
    expect(ids()).toEqual(ids());
  });

  it('name three different people and somebody from every field', () => {
    for (const [i, dossier] of dossiers.entries()) {
      const r = computeMagazineTwinReport(people[i], dossier);
      expect(new Set([r.overallTwin, r.loveTwin, r.ambitionTwin].map((m) => m.notable.id)).size).toBe(3);
      for (const { id } of NOTABLE_FIELDS) expect(r.byField[id]).toHaveLength(3);
    }
  });

  it('are not the same few people for everybody', () => {
    const tops = dossiers.map((d, i) => computeMagazineTwinReport(people[i], d).overallTwin.notable.id);
    expect(distinct(tops)).toBeGreaterThan(20);
  });

  it('never compares an ascendant that is not known', () => {
    const { allMatches } = computeMagazineTwinReport(people[3], dossiers[3]);
    for (const m of allMatches) {
      expect(m.comparisons.some((c) => c.id === 'ascendant')).toBe(!m.notable.input.timeUnknown);
    }
  });
});

it('keeps every notable date a real day with its own id', () => {
  expect(distinct(NOTABLE_PROFILES.map((n) => n.id))).toBe(NOTABLE_PROFILES.length);
  for (const { input } of NOTABLE_PROFILES) {
    expect(new Date(`${input.birthDate}T00:00:00Z`).toISOString().slice(0, 10)).toBe(input.birthDate);
    expect(input.birthDate > '1801').toBe(true);
  }
});

it('finds each notable themself on top, with the placements of their full chart', { timeout: 30000 }, () => {
  for (const notable of NOTABLE_PROFILES) {
    const planets = generateWesternChart(notable.input).planets;
    const { allMatches } = computeMagazineTwinReport(notable.input, buildFortuneDossier(notable.input));
    expect(allMatches[0].similarityScore).toBe(100);
    for (const c of allMatches.find((m) => m.notable === notable)!.comparisons) {
      const planet = planets.find((p) => p.id === c.id);
      if (planet) expect(c.theirs).toBe(planet.tropicalSign.nameTr);
    }
  }
});

it('credits every photo of a notable and ships its file', () => {
  const files = readdirSync('public/unluler').map((f) => f.replace('.webp', '')).sort();
  expect(Object.keys(NOTABLE_PHOTOS).sort()).toEqual(files);
  const ids = new Set(NOTABLE_PROFILES.map((n) => n.id));
  for (const [id, photo] of Object.entries(NOTABLE_PHOTOS)) {
    expect(ids.has(id)).toBe(true);
    expect(photo.author).not.toBe('');
    expect(photo.source).toMatch(/^https:\/\/commons\.wikimedia\.org\//);
    if (photo.license.startsWith('CC BY')) expect(photo.licenseUrl).toMatch(/^https:/);
  }
});

describe('what a notable is known for', () => {
  it('is written for everybody, on two different sides', () => {
    expect(Object.keys(NOTABLE_STORIES).sort()).toEqual(NOTABLE_PROFILES.map((n) => n.id).sort());
    for (const [a, b] of Object.values(NOTABLE_STORIES)) expect(a.about).not.toBe(b.about);
  });

  it('is called common only when that placement is shared', () => {
    let common = 0;
    for (const [i, dossier] of dossiers.entries()) {
      const { allMatches, overallTwin } = computeMagazineTwinReport(people[i], dossier);
      for (const { notable, story, comparisons } of allMatches) {
        const { about } = NOTABLE_STORIES[notable.id].find((s) => s.text === story.text)!;
        const match = comparisons.find((c) => c.id === about)?.match ?? 'none';
        if (story.common) expect(match).not.toBe('none');
        else expect(NOTABLE_STORIES[notable.id].every((s) => (comparisons.find((c) => c.id === s.about)?.match ?? 'none') === 'none')).toBe(true);
      }
      if (overallTwin.story.common) common++;
    }
    expect(common).toBeGreaterThan(30);
  });
});
