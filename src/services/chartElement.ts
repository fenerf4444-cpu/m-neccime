import type { FortuneDossier, ZodiacSignInfo } from '../types';

/** The element most of the personal planets stand in; the Sun and Moon count double. */
export function strongestElement(dossier: FortuneDossier): ZodiacSignInfo['element'] {
  const weights: Partial<Record<ZodiacSignInfo['element'], number>> = {};
  for (const p of dossier.westernChart.planets) {
    const weight = p.id === 'sun' || p.id === 'moon' ? 2 : ['mercury', 'venus', 'mars'].includes(p.id) ? 1 : 0;
    // Without a birth time the Moon's sign is only a guess.
    if (dossier.isTimeApproximate && p.id === 'moon') continue;
    weights[p.tropicalSign.element] = (weights[p.tropicalSign.element] ?? 0) + weight;
  }
  return (Object.entries(weights) as [ZodiacSignInfo['element'], number][]).sort((a, b) => b[1] - a[1])[0][0];
}
