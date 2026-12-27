import { describe, expect, it } from 'vitest';
import { HD_CHANNEL_GUIDE, SYSTEM_GUIDES } from '../src/data/systemGuides';
import { buildDailyPulse } from '../src/services/dailyPulseEngine';
import { calculateEbced } from '../src/services/ebcedEngine';
import { buildFortuneDossier } from '../src/services/fortuneNarrativeEngine';
import { HD_CHANNELS } from '../src/services/humanDesignEngine';
import { buildNumerologyDossier, explainNumerology } from '../src/services/numerologyEngine';
import {
  ebcedToday, explainEbced, explainEnneagram, explainHumanDesign, findSkyChannel, readCross, readSystemToday, readTrigrams,
} from '../src/services/systemInsightEngine';
import { SCHOOL_IDS, type SchoolId, readSchools } from '../src/services/schools/schoolReadings';
import { buildReadingFocus } from '../src/services/readingBriefEngine';
import { SAMPLE_INPUT } from './fixtures/person';

const NOW = new Date('2026-12-24T12:00:00+03:00');
const people = Array.from({ length: 14 }, (_, i) => ({
  ...SAMPLE_INPUT, birthDate: `${1962 + i * 3}-0${1 + (i % 9)}-1${i % 9}`,
}));

describe('10 Sistem', () => {
  it('has a sentence for every channel', () => {
    expect(Object.keys(HD_CHANNEL_GUIDE).sort()).toEqual(HD_CHANNELS.map((c) => c.gates.join('-')).sort());
  });

  it('only names a sky channel the person half has, and one that lasts', () => {
    let hits = 0;
    for (const input of people) {
      const { humanDesign: hd, ...rest } = buildFortuneDossier(input);
      const own = [...hd.personalityGates, ...hd.designGates].map((g) => g.gate);
      const hit = findSkyChannel({ humanDesign: hd, ...rest }, NOW);
      if (!hit) continue;
      hits++;
      expect(own).toContain(hit.ownGate);
      expect(own).not.toContain(hit.skyGate);
      if (hit.until) expect(hit.until.getTime()).toBeGreaterThan(NOW.getTime());
    }
    expect(hits).toBeGreaterThan(5);
  });

  it('writes sums that lead to the numbers on screen', () => {
    const { numbers } = buildNumerologyDossier('Deniz Örnek', '1995-05-15', NOW);
    const lines = explainNumerology('Deniz Örnek', '1995-05-15', NOW);
    expect(lines[0]).toBe('Yaşam yolu: gün 15 → 6, ay 5, yıl 1995 → 24 → 6. Toplam 17 → 8.');
    expect(numbers.lifePath).toBe(8);
    expect(lines[1]).toContain(`→ ${numbers.expression}.`);
    expect(lines[3]).toMatch(new RegExp(`${numbers.personalDay}\\.$`));
    const name = calculateEbced('Deniz');
    expect(explainEbced(name)[0]).toBe('4 + 5 + 50 + 10 + 7 = 76');
  });

  it('waits for the day of the name and knows it when it comes', () => {
    const name = calculateEbced('Deniz'); // 76 → 4, Yengeç, the Moon
    expect(ebcedToday(name, NOW).text).toContain('Senin isminin günü ise Pazartesi');
    expect(ebcedToday(name, new Date('2026-12-28T12:00:00+03:00')).text).toContain('Bugün isminin günü');
  });

  it('counts only independent systems', () => {
    const known = readCross(buildFortuneDossier(SAMPLE_INPUT));
    expect(known.votes.map((v) => v.id)).toEqual(['western', 'numerology', 'hd', 'ebced']);
    const dossier = buildFortuneDossier(SAMPLE_INPUT);
    dossier.enneagram.source = 'test';
    expect(readCross(dossier).votes).toHaveLength(5);
    const noTime = readCross(buildFortuneDossier({ ...SAMPLE_INPUT, timeUnknown: true }, true));
    expect(noTime.votes.map((v) => v.id)).not.toContain('hd');
    const results = people.map((p) => readCross(buildFortuneDossier(p)));
    expect(new Set(results.map((r) => r.headline)).size).toBeGreaterThan(2);
    for (const r of results) if (r.shared) expect(r.agreeing).toBeGreaterThan(r.votes.length / 3);
  });

  it('says something complete for everyone, and nothing about Human Design without a birth time', () => {
    for (const timeUnknown of [false, true]) {
      for (const input of people) {
        const dossier = buildFortuneDossier({ ...input, timeUnknown }, timeUnknown);
        const pulse = buildDailyPulse(dossier, NOW);
        const lines = SYSTEM_GUIDES.flatMap((g) => {
          if (SCHOOL_IDS.includes(g.id as SchoolId)) return [];
          const today = readSystemToday(g.id as Exclude<typeof g.id, SchoolId>, dossier, pulse, NOW);
          if (g.id === 'iching' || (g.id === 'hd' && timeUnknown)) expect(today).toBeNull();
          return today ? [today.text, today.basis] : [];
        });
        const schools = Object.values(readSchools({ ...input, timeUnknown }, dossier, NOW)).flatMap((r) => [
          r.result, r.line, r.ai, ...r.notes, ...r.steps, ...(r.today ? [r.today.text, r.today.basis] : []),
          ...r.sections.flatMap((s) => s.facts.flatMap((f) => [f.text, String(f.value ?? '-')])),
        ]);
        const all = [...lines, ...schools, ...explainHumanDesign(dossier), ...explainEnneagram(dossier), ...explainEbced(dossier.ebced)];
        for (const line of all) expect(line).not.toMatch(/undefined|NaN|Invalid|\.\.|^$/);
      }
    }
  });

  it('reads the halves of a hexagram from the bottom up', () => {
    const { lower, upper } = readTrigrams([7, 9, 7, 8, 6, 8]);
    expect([lower.name, upper.name]).toEqual(['Gök', 'Yer']);
  });

  it('hands the AI the results a question is about, and only those', () => {
    const dossier = buildFortuneDossier(SAMPLE_INPUT);
    const focus = (q: string, d = dossier) => buildReadingFocus(d, SAMPLE_INPUT, q);
    expect(focus('Human Design profilime göre ne yapmalıyım?')).toContain(`tip ${dossier.humanDesign.energyType}`);
    expect(focus('Enneagram tipim ne diyor?')).toContain('testi öner');
    expect(focus('İsmimin ebced sayısı ne?')).toContain(`isim toplamı ${dossier.ebced.kebirTotal}`);
    expect(focus('Altı sistemi birlikte yorumla').match(/^- (Human Design|Enneagram|Ebced|Numeroloji):/gm)).toHaveLength(4);
    expect(focus('On sistemi birlikte yorumla').match(/^- (Vedik|Çin|Maya|Müneccim)/gm)).toHaveLength(4);
    expect(focus('Çin astrolojisine göre unsurum ne?')).toContain('öz unsur Yang Ateş');
    expect(focus('Son sistem güncellemesi ne?')).not.toContain('SORULAN SİSTEMLERİN');
    expect(focus('Aşk hayatım nasıl olacak?')).not.toContain('SORULAN SİSTEMLERİN');
    const noTime = buildFortuneDossier({ ...SAMPLE_INPUT, timeUnknown: true }, true);
    expect(focus('Human Design profilim ne?', noTime)).toContain('hesaplanamadı');
  });
});
