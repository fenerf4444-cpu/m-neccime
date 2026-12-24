import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import type { ArchiveRecord } from '../src/services/archiveMemoryService';
import { buildDailyPulse } from '../src/services/dailyPulseEngine';
import { buildFortuneDossier } from '../src/services/fortuneNarrativeEngine';
import {
  answerLifeQuestion, clearLifeProfile, describePersonForAi, forgetLifeFact, listKnownFacts, loadLifeProfile,
  nextLifeQuestion, readAiQuestion, readInterests, skipLifeQuestion,
} from '../src/services/lifeProfileService';
import type { BirthInput } from '../src/types';

const NOW = new Date('2026-12-24T12:00:00+03:00').getTime();
const DAY = 86400000;
const birth = (birthDate = '1990-05-14'): BirthInput => ({
  name: 'Deniz Kaya', birthDate, birthTime: '09:40',
  location: { district: '', city: 'Ankara', country: 'Türkiye', latitude: 39.93, longitude: 32.86, timezone: 3 },
  houseSystem: 'placidus', ayanamsa: 'lahiri',
});
const asked = (question: string, learnedFacts?: string[]) =>
  ({ question, answer: 'x', dateLabelTr: '20 Aralık', createdAt: '2026-12-20T10:00:00Z', learnedFacts }) as ArchiveRecord;
const work = { id: 'work', text: 'Günlerin nasıl geçiyor?' };
const love = { id: 'love', text: 'Hayatında biri var mı?' };

beforeEach(() => {
  const store = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  });
});
afterEach(() => vi.unstubAllGlobals());

describe('getting to know the person', () => {
  const input = birth();
  const next = (records: ArchiveRecord[] = [], about?: string, now = NOW, who = input) =>
    nextLifeQuestion(who, loadLifeProfile(who), records, { about, now });

  it('asks about the subject on the table first and never twice', () => {
    expect(next([], 'Sevgilim bana döner mi?')?.id).toBe('love');
    answerLifeQuestion(input, love, 'Evliyim', NOW);
    expect(next([], 'Sevgilim bana döner mi?')?.id).not.toBe('love');
  });

  it('follows up on an answer and drops the follow-up when the answer changes', () => {
    answerLifeQuestion(input, work, 'Öğrenciyim', NOW);
    expect(next([], 'İşim nasıl olacak?')?.id).toBe('study');
    answerLifeQuestion(input, { id: 'study', text: 'Ne okuyorsun?' }, 'Hukuk', NOW);
    expect(answerLifeQuestion(input, work, 'Bir işte çalışıyorum', NOW).answers.study).toBeUndefined();
  });

  it('skips what the chat already told and what a child should not be asked', () => {
    expect(next([asked('Selam', ['İki yıldır evli'])], 'Sevgilim bana döner mi?')?.id).not.toBe('love');
    expect(next([], 'Sevgilim bana döner mi?', NOW, birth('2013-05-14'))?.id).not.toBe('love');
  });

  it('asks again about something that passes, and stops for the day after two refusals', () => {
    answerLifeQuestion(input, work, 'İş arıyorum', NOW - 40 * DAY);
    expect(next()).toMatchObject({ id: 'work', reason: expect.stringContaining('İş arıyorum') });
    skipLifeQuestion(input, 'home', NOW);
    skipLifeQuestion(input, 'love', NOW);
    expect(next()).toBeNull();
    expect(next([], undefined, NOW + DAY)).not.toBeNull();
  });

  it('forgets on request', () => {
    const profile = answerLifeQuestion(input, love, 'Evliyim', NOW);
    expect(listKnownFacts(profile, [])).toEqual(['Evli']);
    expect(listKnownFacts(forgetLifeFact(input, 'Evli'), [])).toEqual([]);
    answerLifeQuestion(input, love, 'Evliyim', NOW);
    clearLifeProfile(input);
    expect(loadLifeProfile(input).answers).toEqual({});
  });

  it('shows only questions of the AI that are safe, new and answerable', () => {
    const profile = loadLifeProfile(input);
    const ok = { question: 'Bu iş yerinde kaç yıldır çalışıyorsun?', options: ['Yeni başladım', '1-5 yıl'] };
    expect(readAiQuestion(ok, profile, NOW)?.options).toHaveLength(2);
    expect(readAiQuestion({ ...ok, options: ['Evet'] }, profile, NOW)).toBeNull();
    expect(readAiQuestion({ question: 'Bir hastalığın var mı?', options: ['Var', 'Yok'] }, profile, NOW)).toBeNull();
    expect(readAiQuestion({ question: 'Dindar mısın?', options: ['Evet', 'Hayır'] }, profile, NOW)).toBeNull();
    expect(readAiQuestion(undefined, profile, NOW)).toBeNull();
    const known = answerLifeQuestion(input, { id: ok.question, text: ok.question }, '1-5 yıl', NOW);
    expect(readAiQuestion(ok, known, NOW)).toBeNull();
    expect(listKnownFacts(known, [])).toEqual([`${ok.question} 1-5 yıl`]);
  });

  it('reads the archive for what the person cares about', () => {
    const records = ['Sevgilim döner mi?', 'Aşk hayatım ne olacak?', 'Evlenecek miyim?', 'Param artar mı?', 'Günün okuması'].map(
      (q) => asked(q)
    );
    expect(readInterests(records).map((i) => [i.topic, i.count])).toEqual([['love', 3], ['money', 1]]);
    const text = describePersonForAi(input, answerLifeQuestion(input, work, 'Öğrenciyim', NOW), records, NOW);
    expect(text).toContain('- 36 yaşında');
    expect(text).toContain('- Öğrenci');
    expect(text).toContain('Aşk ve ilişki: 3 kez sordu');
  });

  it('tells the same sky in terms of the life of the person, without moving it', () => {
    let changed = 0;
    for (let i = 0; i < 12; i++) {
      const who = birth(`${1970 + i}-0${1 + (i % 9)}-14`);
      const dossier = buildFortuneDossier(who);
      answerLifeQuestion(who, work, 'Öğrenciyim', NOW);
      const plain = buildDailyPulse(dossier, new Date(NOW));
      const own = buildDailyPulse(dossier, new Date(NOW), answerLifeQuestion(who, love, 'Evliyim', NOW));
      const facts = (p: typeof own) => [...p.todayEvents, ...p.weekEvents].map((e) => [e.start, e.end, e.helps, e.basis]);
      expect(facts(own)).toEqual(facts(plain));
      if (JSON.stringify(own) !== JSON.stringify(plain)) changed++;
    }
    expect(changed).toBeGreaterThan(5);
  });
});
