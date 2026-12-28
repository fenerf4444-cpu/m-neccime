import { describe, expect, it } from 'vitest';
import { buildOracleTaskPrompt, questionGuide, softenCertainty } from '../server/apiApp';
import { crisisNote } from '../src/services/decisionEngine';
import { buildDailyPulse } from '../src/services/dailyPulseEngine';
import { buildFortuneDossier } from '../src/services/fortuneNarrativeEngine';
import { readQuestion } from '../src/services/localQuestionEngine';
import { buildPersonalizedQuestionDeck } from '../src/services/questionDeckEngine';
import { SAMPLE_INPUT } from './fixtures/person';

const dossier = buildFortuneDossier(SAMPLE_INPUT);

describe('answers', () => {
  const ask = (userMessage: string) => buildOracleTaskPrompt({ mode: 'chat', userMessage, dossierText: 'x' });

  it('are long only when the person asks for detail', () => {
    expect(ask('Bu hafta beni ne bekliyor?')).not.toContain('AYRINTI İSTENDİ');
    expect(ask('Ayrıntılı anlat: Bu hafta beni ne bekliyor?')).toContain('AYRINTI İSTENDİ');
    expect(ask('bunu detaylı anlatır mısın')).toContain('AYRINTI İSTENDİ');
  });
});

it('answers each kind of question in its own way', () => {
  expect(questionGuide('Bu işi kabul etmeli miyim?', false)).toContain('karar sorusu');
  expect(questionGuide('Ona mesaj atayım mı?', false)).toContain('karar sorusu');
  expect(questionGuide('O beni seviyor mu?', false)).toContain('harita bilemez');
  expect(questionGuide('Ne zaman iş bulurum?', false)).toContain('tarihi');
  expect(questionGuide('Neden hep aynı hatayı yapıyorum?', false)).toContain('"neden"');
  expect(questionGuide('Yaşamak istemiyorum', false)).toContain('112');
  for (const words of ['Kendimi öldürmek istiyorum', 'İntihar etmeyi düşünüyorum', 'Hayatıma son vermek istiyorum', 'Artık yaşamak istemiyorum']) {
    expect(crisisNote(words), words).toContain('112');
    for (const mode of ['chat', 'tarot', 'love'] as const) {
      const task = buildOracleTaskPrompt({ mode, userMessage: words, dossierText: '' });
      expect(task, words).toContain('112');
      expect(task).not.toContain('SİNYALLER');
      expect(task).not.toContain('Kişi tarot kartı çekti');
    }
  }
  expect(crisisNote('Saçımı keseyim mi?')).toBeNull();
  expect(questionGuide('Aşk var mı? Para gelir mi?', false)).toContain('Birden çok soru');
  expect(questionGuide('Peki ne yapayım', true)).toContain('devamı');
  expect(questionGuide('Beni anlat', false)).toBe('');
});

it('tells the coming days as possibilities, never as certain events', () => {
  for (let day = 0; day < 40; day++) {
    const pulse = buildDailyPulse(dossier, new Date(2027, 0, 1 + day, 9));
    for (const e of [...pulse.todayEvents, ...pulse.weekEvents]) {
      expect(e.text).toMatch(/[ae]bilir/);
      expect(e.text).not.toMatch(/[ae]ca[kğ]|[ae]ce[kğ]/);
    }
  }
});

describe('ready questions', () => {
  const deck = buildPersonalizedQuestionDeck(dossier);

  it('are short, distinct and free of technical words', () => {
    expect(new Set(deck.map((q) => q.label)).size).toBe(deck.length);
    for (const { label } of deck) {
      expect(label.split(' ').length, label).toBeLessThanOrEqual(7);
      expect(label).not.toMatch(/ebced|titreşim|karmik|enerji|transit|düğüm/i);
    }
  });

  it('reach the right part of the chart by their label alone', () => {
    const topic = (id: string) => readQuestion(deck.find((q) => q.id === id)!.label).topic?.id;
    for (const id of ['lk_repeat_mistake', 'lk_marriage_truth', 'lk_ex_or_new']) expect(topic(id), id).toBe('love');
    for (const id of ['wl_status_weapon', 'wl_change_job', 'wl_hidden_ally', 'wl_own_business']) expect(topic(id), id).toBe('career');
    expect(topic('wl_money_leak')).toBe('money');
  });
});

it('turns the certain ending of a forecast into a possibility', () => {
  expect(softenCertainty('Baskı azalacaktır. Haber gelecektir, bu gerçektir.')).toBe('Baskı azalabilir. Haber gelebilir, bu gerçektir.');
});

it('tells the AI which way every dated contact leans, as the Analiz tab does', () => {
  const lines = dossier.promptDossierText.split('\n').filter((l) => l.includes('etkin olduğu dönem'));
  expect(lines.length).toBeGreaterThan(3);
  for (const line of lines) expect(line).toMatch(/yön: (lehine|dikkat ister)/);
  for (const line of lines.filter((l) => l.includes('destekleyici'))) expect(line).toContain('yön: lehine');
});
