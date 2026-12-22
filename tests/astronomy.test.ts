import { describe, expect, it } from 'vitest';
import reference from './fixtures/swiss-ephemeris.json';
import {
  calculateAscendantAndMC,
  calculateHouseCusps,
  calculatePlanetaryPositions,
  getLST,
  getObliquity,
} from '../src/services/astronomyEngine';
import type { PlanetId } from '../src/types';

const separation = (a: number, b: number) => Math.abs(((((a - b + 180) % 360) + 360) % 360) - 180);

describe.each(reference)('Swiss Ephemeris reference, JD $jd', (ref) => {
  it('matches planet longitudes within 0.03 degrees', () => {
    const positions = calculatePlanetaryPositions(ref.jd, 24);
    for (const [id, expected] of Object.entries(ref.positions)) {
      expect(separation(positions.get(id as PlanetId)!.tropical, expected), id).toBeLessThan(0.03);
    }
  });

  it('matches retrograde flags', () => {
    const positions = calculatePlanetaryPositions(ref.jd, 24);
    const actual = Object.keys(ref.positions).filter(
      (id) => positions.get(id as PlanetId)!.isRetrograde
    );
    expect(actual.sort()).toEqual([...ref.retrograde].sort());
  });

  it('matches all twelve Placidus cusps within 0.05 degrees', () => {
    const obliquity = getObliquity(ref.jd);
    const lst = getLST(ref.jd, ref.lon);
    const { asc, mc } = calculateAscendantAndMC(lst, ref.lat, obliquity);
    const cusps = calculateHouseCusps(asc, mc, ref.lat, 'placidus', 24, lst, obliquity);
    cusps.forEach((cusp, i) => {
      expect(separation(cusp.tropicalLongitude, ref.cusps[i]), `house ${i + 1}`).toBeLessThan(0.05);
    });
  });
});
