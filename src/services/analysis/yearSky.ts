import type { YearMap, YearMonth } from './yearMap';

/** One month of the year, drawn as a star: the higher it stands, the easier the month. */
export interface MonthStar {
  label: string;
  /** -1 (asks for the most care) to 1 (the easiest); the strongest month of this year sets the scale. */
  height: number;
  role?: 'easiest' | 'hardest';
}

const lean = (m: YearMonth) => m.support - m.effort;

export function buildYearSky(map: YearMap): MonthStar[] {
  const leans = map.months.map(lean);
  const scale = Math.max(0.01, ...leans.map(Math.abs));
  const [high, low] = [Math.max(...leans), Math.min(...leans)];
  const [easiest, hardest] = [high > 0 ? leans.indexOf(high) : -1, low < 0 ? leans.lastIndexOf(low) : -1];
  return map.months.map((m, i) => ({
    label: m.start.toLocaleDateString('tr-TR', { month: 'short' }),
    height: leans[i] / scale,
    role: i === easiest ? 'easiest' : i === hardest ? 'hardest' : undefined,
  }));
}

/** Where an age stands on the arc of a life, from sunrise on the left to sunset on the right. */
export const LIFE_SPAN = 90;
export function lifeArcPoint(age: number, cx: number, cy: number, rx: number, ry: number): [number, number] {
  const angle = Math.PI * (1 - Math.min(LIFE_SPAN, Math.max(0, age)) / LIFE_SPAN);
  return [cx + Math.cos(angle) * rx, cy - Math.sin(angle) * ry];
}
