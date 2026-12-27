import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildDateGuard } from '../server/dateGuard';
import { buildFortuneDossier } from '../src/services/fortuneNarrativeEngine';
import { buildReadingBrief, buildReadingFocus } from '../src/services/readingBriefEngine';
import { findEclipseContacts } from '../src/services/eclipseEngine';
import { fetchSseStream } from '../src/services/streamingClient';
import { SAMPLE_INPUT } from './fixtures/person';

describe('date guard', () => {
  const guard = buildDateGuard('etkin olduğu dönem 3 Mart 2027 – 18 Nisan 2027; 5-9 Mayıs 2027');

  it('keeps sentences whose dates are in the data', () => {
    const text = '18 Nisan 2027 tarihine kadar bekle. 9 Mayıs günü konuş.\n\nSonra karar ver.';
    expect(guard.clean(text)).toBe(text);
  });

  it('takes out sentences with an invented day or year', () => {
    expect(guard.clean('Bekle. 21 Haziran 2027 günü para gelecek. Acele etme.')).toBe('Bekle. Acele etme.');
    expect(guard.clean('3 Mart 2026 zordu. Bitti.')).toBe('Bitti.');
  });

  it('checks every text inside the structured part', () => {
    expect(guard.cleanMeta({ a: ['1 Ocak günü taşın.', 'Dinlen.'], b: { c: '3 Mart uygun.' }, n: 4 })).toEqual({
      a: ['Dinlen.'],
      b: { c: '3 Mart uygun.' },
      n: 4,
    });
  });
});

describe('reading brief', () => {
  const dossier = buildFortuneDossier(SAMPLE_INPUT);

  it('gives the AI facts and none of the ready-made sentences', () => {
    const brief = buildReadingBrief(dossier, SAMPLE_INPUT);
    for (const s of [...dossier.signals.current, ...dossier.signals.upcoming, ...dossier.signals.past]) {
      expect(brief).toContain(`[${s.id}]`);
      expect(brief).not.toContain(s.story);
    }
    expect(brief).not.toMatch(/borcu|İZDÜŞÜM|UYARI|undefined|NaN/);
  });

  it('puts different facts forward for different questions', () => {
    const love = buildReadingFocus(dossier, SAMPLE_INPUT, 'Aşk hayatım nasıl olacak?');
    const work = buildReadingFocus(dossier, SAMPLE_INPUT, 'İşimde yükselecek miyim?');
    expect(love).not.toBe(work);
    expect(`${love}${work}`).not.toMatch(/undefined|NaN/);
  });

  it('finds only eclipses that touch the birth chart', () => {
    for (const e of findEclipseContacts(dossier, new Date('2026-12-22T09:00:00Z'))) {
      expect(e.orb).toBeLessThanOrEqual(5);
    }
  });
});

describe('lost connection', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('sends the request again, then says what happened in Turkish', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    vi.stubGlobal('fetch', fetchMock);
    const result = expect(fetchSseStream('/api/oracle-stream', {}, {} as never)).rejects.toThrow(/ulaşılamadı/);
    await vi.runAllTimersAsync();
    await result;
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});
