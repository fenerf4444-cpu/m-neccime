import type { YogaId } from '../../data/depthGuides';
import type { VedicChartResult } from '../../types';
import { normalizeDegrees } from '../astronomyEngine';
import type { LordId } from './periodLords';

/** The deeper half of the Vedic chart: houses and their lords, soul planet, named bonds, navamsa. Needs a birth time. */

/** Lords of the twelve signs from Aries. */
const SIGN_LORDS: LordId[] = ['mars', 'venus', 'mercury', 'moon', 'sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'saturn', 'jupiter'];
const VISIBLE: LordId[] = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];
const CORNERS = [1, 4, 7, 10];

/** Own and exalted signs that make a planet in a corner house one of the five great ones. */
const GREAT: { id: YogaId; planet: LordId; signs: number[] }[] = [
  { id: 'ruchaka', planet: 'mars', signs: [0, 7, 9] },
  { id: 'bhadra', planet: 'mercury', signs: [2, 5] },
  { id: 'hamsa', planet: 'jupiter', signs: [8, 11, 3] },
  { id: 'malavya', planet: 'venus', signs: [1, 6, 11] },
  { id: 'shasha', planet: 'saturn', signs: [9, 10, 6] },
];
/** Within this distance of the Sun a planet counts as burnt and its bond as weak. */
const BURNT: Partial<Record<LordId, number>> = { mars: 17, mercury: 14, jupiter: 11, venus: 10, saturn: 15 };

export interface JyotishDepth {
  /** Houses 1 to 12 with the sign on each and what stands there. */
  houses: { house: number; sign: number; planets: LordId[] }[];
  /** House in which the lord of the given house stands. */
  lordOf: (house: number) => { lord: LordId; house: number };
  /** Seven visible planets by how far they went in their sign, furthest first. */
  ranking: { planet: LordId; degree: number }[];
  yogas: { id: YogaId; weak: boolean }[];
  /** Same sign in the birth chart and in the navamsa: counted as steady strength. */
  steady: LordId[];
}

export function buildJyotishDepth(vedic: VedicChartResult): JyotishDepth {
  const lagna = vedic.lagna.siderealSign.index;
  const at = (id: LordId) => {
    const p = vedic.d1Chart.find((x) => x.id === id)!;
    const sign = Math.floor(normalizeDegrees(p.siderealLongitude) / 30);
    return { longitude: p.siderealLongitude, sign, house: ((sign - lagna + 12) % 12) + 1 };
  };
  const fromSun = (id: LordId) => Math.abs(normalizeDegrees(at(id).longitude - at('sun').longitude + 180) - 180);
  const weak = (id: LordId) => fromSun(id) < (BURNT[id] ?? 0);

  const yogas: JyotishDepth['yogas'] = GREAT.filter(({ planet, signs }) => CORNERS.includes(at(planet).house) && signs.includes(at(planet).sign))
    .map(({ id, planet }) => ({ id, weak: weak(planet) }));
  if ((at('jupiter').sign - at('moon').sign + 12) % 3 === 0) {
    yogas.push({ id: 'gajakesari', weak: weak('jupiter') || at('jupiter').sign === 9 });
  }
  if (at('sun').sign === at('mercury').sign) yogas.push({ id: 'budhaditya', weak: weak('mercury') });

  return {
    houses: Array.from({ length: 12 }, (_, i) => ({
      house: i + 1,
      sign: (lagna + i) % 12,
      planets: [...VISIBLE, 'rahu' as const, 'ketu' as const].filter((id) => at(id).house === i + 1),
    })),
    lordOf: (house) => {
      const lord = SIGN_LORDS[(lagna + house - 1) % 12];
      return { lord, house: at(lord).house };
    },
    ranking: VISIBLE.map((planet) => ({ planet, degree: at(planet).longitude % 30 })).sort((a, b) => b.degree - a.degree),
    yogas,
    steady: VISIBLE.filter((id) => vedic.d9Chart.find((p) => p.planetId === id)!.sign.index === at(id).sign),
  };
}
