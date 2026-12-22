import { describe, expect, it } from 'vitest';
import { buildFortuneDossier } from '../src/services/fortuneNarrativeEngine';
import { buildDeepSynthesis } from '../src/services/deepSynthesisEngine';
import { buildLocalReading } from '../src/services/localReadingEngine';
import { SAMPLE_INPUT } from './fixtures/person';

const dossier = buildFortuneDossier(SAMPLE_INPUT, false);

describe('local reading', () => {
  it.each(['past', 'today', 'future', 'love', 'career', 'karma', undefined] as const)(
    'has text for %s',
    (focusHorizon) => {
      const reading = buildLocalReading(dossier, { mode: 'chat', focusHorizon });
      expect(reading!.text.length).toBeGreaterThan(80);
      expect(reading!.text).not.toMatch(/undefined|NaN/);
    }
  );

  it('moves to a new chapter when one was already told', () => {
    const first = buildLocalReading(dossier, { mode: 'chat' })!;
    const second = buildLocalReading(dossier, {
      mode: 'chat',
      usedLabels: [first.activeFocus!.aspectLabel!],
    })!;
    expect(second.text).not.toBe(first.text);
  });

  it('keeps AI prompts inside the server limits', () => {
    expect(dossier.promptDossierText.length).toBeLessThan(40_000);
    expect(
      buildDeepSynthesis(SAMPLE_INPUT, dossier, undefined).promptExpertBlock.length
    ).toBeLessThan(24_000);
  });
});
