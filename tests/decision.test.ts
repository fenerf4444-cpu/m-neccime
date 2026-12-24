import { afterEach, describe, expect, it, vi } from 'vitest';
import { DECISION_TOPICS, decide, isBigStep, redirectFor, topicOf } from '../src/services/decisionEngine';
import { buildFortuneDossier } from '../src/services/fortuneNarrativeEngine';
import {
  describeLogForAi, duePredictions, logPredictions, markPrediction,
} from '../src/services/predictionLogService';
import type { Expectation } from '../src/services/dailyPulseEngine';
import type { BirthInput } from '../src/types';

const birth = (birthDate: string): BirthInput => ({
  name: 'Deniz Kaya', birthDate, birthTime: '09:40',
  location: {
    district: '', city: 'Ankara', country: 'Türkiye', latitude: 39.93, longitude: 32.86, timezone: 3,
  },
  houseSystem: 'placidus', ayanamsa: 'lahiri',
});
const NOW = new Date('2026-12-24T12:00:00+03:00');

afterEach(() => vi.unstubAllGlobals());

describe('Önce bana sor', () => {
  it('finds the subject of a typed question', () => {
    expect(topicOf('Ona mesaj atayım mı?')).toBe('message');
    expect(topicOf('Kira sözleşmesini imzalayayım mı?')).toBe('sign');
    expect(topicOf('İş başvurusu yapayım mı?')).toBe('work');
    expect(topicOf('Yeni telefon satın alayım mı?')).toBe('money');
    expect(topicOf('Şimdi zamanı mı?')).toBe('general');
  });

  it('leaves health, law, bets and danger to the people who can help', () => {
    expect(redirectFor('Kendime zarar vermek istiyorum')).toContain('112');
    expect(redirectFor('İlacı bırakayım mı?')).toContain('doktor');
    expect(redirectFor('Sağlığım nasıl olacak?')).toContain('doktor');
    expect(redirectFor('Sağlık durumum düzelir mi?')).toContain('doktor');
    expect(redirectFor('Bu ilişki sağlıklı mı?')).toBeNull();
    expect(redirectFor('Bitcoin alayım mı?')).toContain('evet ya da hayır demiyorum');
    expect(redirectFor('Eşimden boşanayım mı?')).toContain('avukat');
    expect(redirectFor('Hissettiklerimi ona söyleyeyim mi?')).toBeNull();
  });

  it('never says a plain yes to a step that is hard to undo', () => {
    expect(isBigStep('Arabayı satayım mı?')).toBe(true);
    expect(isBigStep('Ona mesaj atayım mı?')).toBe(false);
    for (const t of DECISION_TOPICS) {
      expect(decide(buildFortuneDossier(birth('1979-08-21')), t.id, NOW, true).verdict).not.toBe('go');
    }
  });

  it('answers from the chart: people get different answers, the same person the same one', () => {
    const verdicts = Array.from({ length: 12 }, (_, i) => {
      const dossier = buildFortuneDossier(birth(`${1965 + i * 3}-0${1 + (i % 9)}-1${i % 9}`));
      const all = DECISION_TOPICS.map((t) => decide(dossier, t.id, NOW));
      expect(DECISION_TOPICS.map((t) => decide(dossier, t.id, NOW))).toEqual(all);
      for (const r of all) {
        expect(r.reasons.length).toBeGreaterThan(0);
        if (r.verdict === 'go') expect(r.better).toBeUndefined();
      }
      return all.map((r) => r.verdict).join();
    });
    expect(new Set(verdicts).size).toBeGreaterThan(8);
  });
});

describe('prediction log', () => {
  const event: Expectation = {
    id: 'b1', area: 'Haberler', when: '10:00–12:00', helps: true, basis: 'x', text: 'İlk.',
    start: NOW.getTime() - 4 * 3600000, end: NOW.getTime() - 3600000,
  };

  it('keeps one entry per prediction, asks about it when it is over and remembers the answer', () => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    });
    const input = birth('1990-05-14');
    logPredictions(input, [event]);
    let log = logPredictions(input, [{ ...event, text: 'Yeni.' }]);
    expect(log.map((p) => p.text)).toEqual(['Yeni.']);
    expect(duePredictions(log, NOW.getTime())).toHaveLength(1);
    log = markPrediction(input, log[0].id, 'no');
    expect(duePredictions(log, NOW.getTime())).toHaveLength(0);
    expect(describeLogForAi(log)).toContain('Yeni. (kişi "olmadı" dedi)');
    expect(logPredictions(input, [{ ...event, text: 'Değişti.' }])[0].text).toBe('Yeni.');
  });
});
