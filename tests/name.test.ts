import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { BirthInput } from '../src/types';
import { loadArchiveForProfile } from '../src/services/archiveMemoryService';
import { calculateEbced } from '../src/services/ebcedEngine';
import { loadSavedEnneagram, saveEnneagram } from '../src/services/enneagramEngine';
import { buildFortuneDossier } from '../src/services/fortuneNarrativeEngine';
import { formatLocationDisplay } from '../src/services/locationService';
import { checkNamePart, isEarlierName, readName, tidyName } from '../src/services/nameService';
import { buildNumerologyDossier } from '../src/services/numerologyEngine';
import { adoptStrayAnswers } from '../src/services/nameChangeService';
import { loadNoteSettings, saveNoteSettings } from '../src/services/dailyNotes';
import { answerLifeQuestion, loadLifeProfile } from '../src/services/lifeProfileService';
import { loadSavedProfiles, renameBirthProfile, saveBirthProfile } from '../src/services/profileStorage';
import { buildPersonalizedQuestionDeck } from '../src/services/questionDeckEngine';
import { describeSystemsForAi } from '../src/services/systemFacts';
import { SAMPLE_INPUT } from './fixtures/person';

const NOW = new Date('2026-12-27T12:00:00+03:00');
const read = (person: Parameters<typeof buildNumerologyDossier>[0]) =>
  buildNumerologyDossier(person, '1995-05-15', NOW);

describe('name and surname', () => {
  it('keeps the parts the person gave, however many words they have', () => {
    expect(readName({ name: 'Ayşe Kaya Demir', surname: 'Kaya Demir' })).toMatchObject({
      given: ['Ayşe'], surname: ['Kaya', 'Demir'], isSplitKnown: true,
    });
    expect(readName({ name: 'Ayşe Nur Kaya' })).toMatchObject({ surname: ['Kaya'], isSplitKnown: false });
    expect(readName({ name: 'Ayşe Kaya' }).isSplitKnown).toBe(true);
    expect(readName({ name: 'Ayşe' })).toMatchObject({ surname: [], isSplitKnown: false });
    expect(readName({ name: 'Ayşe Nur', surname: '' })).toMatchObject({ given: ['Ayşe', 'Nur'], surname: [], isSplitKnown: true });
  });

  it('asks again for what cannot be counted', () => {
    expect(checkNamePart('Şükrü Çağan', 'Ad')).toBeNull();
    expect(checkNamePart("O'Neil-Öz", 'Soyad')).toBeNull();
    for (const bad of ['', 'A.', 'A Kaya', 'Ayşe1', 'Ayşe 🌙', 'Анна', 'Ayşeee']) {
      expect(checkNamePart(bad, 'Ad'), bad).not.toBeNull();
    }
    expect(tidyName('  IŞIL   ipek ')).toBe('IŞIL ipek');
    expect(tidyName('ışıl ipek')).toBe('Işıl İpek');
    expect(tidyName('IŞIL İPEK')).toBe('Işıl İpek');
  });
});

describe('name numbers', () => {
  it('reduces every word on its own and adds them', () => {
    // AYŞE 1+7+1+5 = 14 → 5, KAYA 2+1+7+1 = 11 stays: 5 + 11 = 16 → 7
    const { name, numbers, karmicDebts } = read({ name: 'Ayşe Kaya', surname: 'Kaya' });
    expect(name!.words.map((w) => [w.sum, w.number])).toEqual([[14, 5], [11, 11]]);
    expect(name!.total).toBe(16);
    expect(numbers.expression).toBe(7);
    expect(name!.given.number).toBe(5);
    expect(name!.surname!.number).toBe(11);
    expect(karmicDebts.some((d) => d.startsWith('Gurur'))).toBe(true);
    // Vowels: A+E = 6, A+A = 2. Consonants: Y+Ş = 8, K+Y = 9 → 17 → 8.
    expect([numbers.soulUrge, numbers.personality]).toEqual([8, 8]);
  });

  it('counts letters with a circumflex or a foreign accent', () => {
    expect(read('Kâmil').numbers.expression).toBe(read('Kamil').numbers.expression);
    expect(read('José').name!.words[0].letters).toHaveLength(4);
    expect(calculateEbced('Josè').kebirTotal).toBe(calculateEbced('Jose').kebirTotal);
  });

  it('rests on the surname at birth and gives the present one its own number', () => {
    const born = read({ name: 'Ayşe Kaya', surname: 'Kaya' });
    const married = read({ name: 'Ayşe Demir', surname: 'Demir', birthSurname: 'Kaya' });
    expect(married.numbers).toEqual(born.numbers);
    expect(born.name!.current).toBeNull();
    expect(married.name!.current).toEqual({
      text: 'Ayşe Demir', number: read({ name: 'Ayşe Demir', surname: 'Demir' }).numbers.expression,
    });
  });

  it('invents nothing without a name, and names no missing letter while the surname is unknown', () => {
    for (const name of ['', 'Misafir', '123']) {
      const { numbers, name: working, missingTraits, matrixCounts } = read(name);
      expect(working).toBeNull();
      expect([numbers.expression, numbers.soulUrge, numbers.personality]).toEqual([null, null, null]);
      expect(numbers.lifePath).toBe(8);
      expect(missingTraits).toEqual([]);
      expect(Object.values(matrixCounts).every((c) => c === 0)).toBe(true);
    }
    expect(read('Ayşe').missingTraits).toEqual([]);
    expect(read({ name: 'Ayşe', surname: '' }).missingNumbers).toEqual([2, 3, 4, 6, 8, 9]);
  });

  it('has a text for every number a name can give', () => {
    const names = ['Ayşe', 'Mehmet', 'Işıl', 'Can', 'Ömer', 'Zeynep', 'Gül', 'Ali', 'Barış', 'Oğuz', 'Ece', 'Tuğçe', 'Ada', 'Su'];
    const seen = new Set<number>();
    for (const first of names) for (const last of [...names, 'Yılmaz', 'Öztürk', 'Kaya', 'Çelik', 'Aydın']) {
      const d = read({ name: `${first} ${last}`, surname: last });
      seen.add(d.numbers.expression!);
      for (const text of [d.nameExpressionStory, d.soulUrgeStory, d.personalityStory, d.maturityStory, d.name!.given.story, d.name!.surname!.story]) {
        expect(text, `${first} ${last}`).toBeTruthy();
      }
    }
    for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 33]) expect(seen).toContain(n);
  });
});

describe('the rest of the app', () => {
  it('counts the ebced of the given name alone and stays silent without one', () => {
    const dossier = buildFortuneDossier({ ...SAMPLE_INPUT, surname: 'Örnek' });
    expect(dossier.ebced.kebirTotal).toBe(76);
    const nameless = buildFortuneDossier({ ...SAMPLE_INPUT, name: 'Misafir' });
    expect(nameless.ebced.letters).toEqual([]);
    const facts = describeSystemsForAi(nameless, 'Altı sistem ne diyor?', { ...SAMPLE_INPUT, name: 'Misafir' });
    expect(facts).toContain('isim sayıları yok');
    expect(facts).toContain('Ebced: kişi adını yazmadığı');
    expect(facts).not.toContain('null');
  });

  it('does not claim a complete name when the surname is unknown', () => {
    const ask = (over: Partial<BirthInput>) =>
      buildPersonalizedQuestionDeck(buildFortuneDossier({ ...SAMPLE_INPUT, ...over })).find((q) => q.id === 'num_name_blindspot')!.prompt;
    for (const name of ['Misafir', 'Ayşe']) {
      expect(ask({ name })).toContain('henüz belli değil');
      expect(ask({ name })).not.toContain('eksik sayı yok');
    }
    expect(ask({ name: 'Ayşe Kaya' })).toContain('eksik olan sayı');
  });
});

describe('completing a name', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    });
  });
  const person = (over: Partial<BirthInput>): BirthInput => ({ ...SAMPLE_INPUT, ...over });

  it('recognises a shorter form or the surname at birth, and nobody else', () => {
    const now = { name: 'Ayşe Nur Demir', surname: 'Demir', birthSurname: 'Kaya' };
    for (const earlier of ['Ayşe', 'ayşe nur', 'Ayşe Demir', 'Ayşe Kaya', 'Ayşe Nur Kaya']) {
      expect(isEarlierName(earlier, now), earlier).toBe(true);
    }
    for (const other of ['Nur', 'Ali Demir', 'Ayşe Yılmaz', 'Ayşe Nur Demir', '']) {
      expect(isEarlierName(other, now), other).toBe(false);
    }
  });

  it('renames the chart and brings its records along', () => {
    const before = person({ name: 'Ayşe' });
    const [first] = saveBirthProfile(before);
    saveEnneagram(before, 4, 5);
    localStorage.setItem('muneccime_archive_v1', JSON.stringify([
      { id: 'a', profileKey: 'ayşe|1995-05-15' }, { id: 'b', profileKey: 'ayşe|1990-01-01' },
    ]));
    const after = person({ name: 'Ayşe Kaya', surname: 'Kaya' });
    saveBirthProfile(after);
    expect(loadSavedProfiles().map((p) => [p.id, p.input.name])).toEqual([[first.id, 'Ayşe Kaya']]);
    expect(loadArchiveForProfile(after).map((r) => r.id)).toEqual(['a']);
    expect(loadSavedEnneagram(after)).toEqual({ type: 4, wing: 5 });
  });

  it('leaves another saved person with the same birth date alone', () => {
    saveBirthProfile(person({ name: 'Ayşe Kaya', surname: 'Kaya' }));
    saveEnneagram(person({ name: 'Ayşe Kaya' }), 4, 5);
    saveBirthProfile(person({ name: 'Elif Kaya', surname: 'Kaya' }));
    expect(loadSavedProfiles()).toHaveLength(2);
    expect(loadSavedEnneagram(person({ name: 'Ayşe Kaya' }))).toEqual({ type: 4, wing: 5 });
  });

  describe('correcting a name written wrong', () => {
    const wrong = person({ name: 'Aşye Kaya', surname: 'Kaya' });
    const names = { name: 'Ayşe Kaya', surname: 'Kaya' };
    const right = person(names);
    const store = (key: string, value: unknown) => localStorage.setItem(key, JSON.stringify(value));
    const stored = (key: string) => JSON.parse(localStorage.getItem(key)!);

    it('keeps the one chart and everything stored under the wrong name', () => {
      const [before] = saveBirthProfile(wrong, 'friend');
      saveEnneagram(wrong, 4, 5);
      answerLifeQuestion(wrong, { id: 'job', text: 'İş?' }, 'Evet');
      saveNoteSettings({ on: true, hour: 9, name: 'aşye kaya' });
      store('muneccime_archive_v1', [{ id: 'a', profileKey: 'aşye kaya|1995-05-15' }]);
      store('muneccime_prediction_log_v1', [{ id: 'aşye kaya|1995-05-15|x', profileKey: 'aşye kaya|1995-05-15' }]);
      store('muneccime_invites_v1', [{ id: 'i', person: 'aşye kaya|1995-05-15' }]);
      store('muneccime_daily_card_v1', { 'Aşye Kaya|1995-05-15': { cardId: 'c' } });
      const { input, saved, removedId } = renameBirthProfile(wrong, names);
      expect(input.name).toBe('Ayşe Kaya');
      expect(removedId).toBeUndefined();
      expect(loadSavedProfiles()).toEqual([saved]);
      expect(saved).toMatchObject({ id: before.id, relationTag: 'friend' });
      expect(loadArchiveForProfile(right).map((r) => r.id)).toEqual(['a']);
      expect(loadSavedEnneagram(right)).toEqual({ type: 4, wing: 5 });
      expect(loadLifeProfile(right).answers).toHaveProperty('job');
      expect(loadNoteSettings().name).toBe('ayşe kaya');
      expect(stored('muneccime_prediction_log_v1')[0].id).toBe('ayşe kaya|1995-05-15|x');
      expect(stored('muneccime_invites_v1')[0].person).toBe('ayşe kaya|1995-05-15');
      expect(Object.keys(stored('muneccime_daily_card_v1'))).toEqual(['Ayşe Kaya|1995-05-15']);
    });

    it('joins the chart that was saved a second time under the right name', () => {
      const [first] = saveBirthProfile(wrong);
      answerLifeQuestion(wrong, { id: 'job', text: 'İş?' }, 'Eski');
      answerLifeQuestion(wrong, { id: 'love', text: 'Aşk?' }, 'Eski');
      store('kozmik_portal_profiles_v2', [
        ...loadSavedProfiles(), { ...first, id: 'second', input: right },
        { ...first, id: 'other', input: person({ name: 'Elif Kaya' }) },
      ]);
      answerLifeQuestion(right, { id: 'job', text: 'İş?' }, 'Yeni');
      expect(renameBirthProfile(wrong, names).removedId).toBe('second');
      expect(loadSavedProfiles().map((p) => p.id)).toEqual([first.id, 'other']);
      const { answers } = loadLifeProfile(right);
      expect(Object.keys(answers).sort()).toEqual(['job', 'love']);
      expect(JSON.stringify(answers.job)).toContain('Yeni');
    });

    it('gives a cloud answer without a chart to the only person born at that time', () => {
      const [chart] = saveBirthProfile(right);
      const answer = { birthDate: '1995-05-15', birthTime: '14:30', locationLabel: formatLocationDisplay(right.location) };
      const list = [
        { ...answer, id: 'mine', profileKey: 'aşye kaya|1995-05-15' },
        { ...answer, id: 'elsewhere', birthTime: '03:00', profileKey: 'ali|1995-05-15' },
        { ...answer, id: 'far', locationLabel: 'İzmir', profileKey: 'can|1995-05-15' },
        { ...answer, id: 'untimed', birthTime: 'Saat belirsiz', profileKey: 'su|1995-05-15' },
      ];
      store('muneccime_archive_v1', list);
      adoptStrayAnswers([chart]);
      expect(loadArchiveForProfile(right).map((r) => r.id)).toEqual(['mine']);
      store('muneccime_archive_v1', list);
      adoptStrayAnswers([chart, { ...chart, id: 'twin', input: person({ name: 'Elif Kaya' }) }]);
      expect(loadArchiveForProfile(right)).toEqual([]);
      const untimed = person({ ...names, timeUnknown: true });
      adoptStrayAnswers([{ ...chart, input: untimed }]);
      expect(loadArchiveForProfile(untimed)).toEqual([]);
    });
  });
});
