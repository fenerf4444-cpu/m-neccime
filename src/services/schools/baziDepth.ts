import type { Strength, TenGodKey } from '../../data/depthGuides';
import { type AnimalBond, type BaziReport, BRANCHES, type Phase, PHASES, type Pillar, type Relation, STEMS, animalBond, relationOf } from './baziEngine';

/**
 * The deeper half of the Four Pillars: what the branches hide, which of the ten gods stand where,
 * how well the day master is carried, and how the coming years meet it.
 */

/** Stems hidden in each branch, the main one first. */
export const HIDDEN_STEMS: number[][] = [
  [9], [5, 9, 7], [0, 2, 4], [1], [4, 1, 9], [2, 4, 6], [3, 5], [5, 3, 1], [6, 8, 4], [7], [4, 7, 3], [8, 0],
];

export function tenGod(stem: number, dayStem: number): TenGodKey {
  const relation = relationOf(STEMS[stem].phase, STEMS[dayStem].phase);
  return `${relation}-${STEMS[stem].yang === STEMS[dayStem].yang ? 'like' : 'unlike'}`;
}

const supports = (phase: Phase, self: Phase) => ['same', 'feedsMe'].includes(relationOf(phase, self));

export interface StrengthReading {
  level: Strength;
  /** Born in a month that carries the day master. */
  season: boolean;
  /** Its own element lies in at least one branch. */
  root: boolean;
  /** At least half of the other visible stems are of its own or its feeding element. */
  support: boolean;
}

/** The season counts double: tradition weighs it above everything else. */
export function strengthOf(pillars: { year: Pillar; month: Pillar; day: Pillar; hour: Pillar | null }): StrengthReading {
  const self = STEMS[pillars.day.stem].phase;
  const all = [pillars.year, pillars.month, pillars.day, ...(pillars.hour ? [pillars.hour] : [])];
  const others = all.filter((p) => p !== pillars.day);
  const season = supports(BRANCHES[pillars.month.branch].phase, self);
  const root = all.some((p) => HIDDEN_STEMS[p.branch].some((s) => STEMS[s].phase === self));
  const support = others.filter((p) => supports(STEMS[p.stem].phase, self)).length * 2 >= others.length;
  const points = (season ? 2 : 0) + Number(root) + Number(support);
  return { level: points >= 3 ? 'strong' : points === 2 ? 'balanced' : 'weak', season, root, support };
}

export type PillarName = 'year' | 'month' | 'day' | 'hour';

export interface YearAhead {
  /** The calendar year in which it starts, at the beginning of February. */
  year: number;
  pillar: Pillar;
  relation: Relation;
  bond: AnimalBond;
}

export interface BaziDepth {
  /** Missing when it depends on an unknown birth hour. */
  strength: StrengthReading | null;
  /** Elements that bring the chart into balance; empty for a balanced one. */
  needs: Phase[];
  /** The gods on the month branch and on the day branch: work and closeness. */
  work: TenGodKey;
  love: TenGodKey;
  wealth: { visible: boolean; hidden: boolean };
  bonds: { a: PillarName; b: PillarName; bond: Extract<AnimalBond, 'clash' | 'pair'> }[];
  years: YearAhead[];
}

export function buildBaziDepth(r: BaziReport): BaziDepth {
  const thisYear = r.now.nextYearStarts.getUTCFullYear() - 1;
  const self = r.dayMaster.phase;
  const named: [PillarName, Pillar][] = [['year', r.year], ['month', r.month], ['day', r.day], ...(r.hour ? [['hour', r.hour] as [PillarName, Pillar]] : [])];

  let strength: StrengthReading | null = strengthOf(r);
  if (!r.hour) {
    // The hour is unknown, so the answer only stands when all twelve hours give the same one.
    const levels = BRANCHES.map((_, slot) => strengthOf({ ...r, hour: { stem: ((r.day.stem % 5) * 2 + slot) % 10, branch: slot } }).level);
    if (new Set(levels).size > 1) strength = null;
    else strength = { ...strength, level: levels[0] };
  }
  const needed: Relation[] = !strength || strength.level === 'balanced' ? [] : strength.level === 'weak' ? ['feedsMe', 'same'] : ['iFeed', 'iRule', 'rulesMe'];
  const needs = needed.map((rel) => PHASES.find((p) => relationOf(p, self) === rel)!);

  const others = named.filter(([n]) => n !== 'day').map(([, p]) => p.stem);
  const isWealth = (s: number) => relationOf(STEMS[s].phase, self) === 'iRule';
  const bonds: BaziDepth['bonds'] = [];
  named.forEach(([a, pa], i) => named.slice(i + 1).forEach(([b, pb]) => {
    const bond = animalBond(pa.branch, pb.branch);
    if (bond === 'clash' || bond === 'pair') bonds.push({ a, b, bond });
  }));

  return {
    strength,
    needs,
    work: tenGod(HIDDEN_STEMS[r.month.branch][0], r.day.stem),
    love: tenGod(HIDDEN_STEMS[r.day.branch][0], r.day.stem),
    wealth: { visible: others.some(isWealth), hidden: named.some(([, p]) => HIDDEN_STEMS[p.branch].some(isWealth)) },
    bonds,
    years: Array.from({ length: 10 }, (_, i) => {
      const pillar = { stem: (r.now.year.stem + i) % 10, branch: (r.now.year.branch + i) % 12 };
      const { phase } = STEMS[pillar.stem];
      return {
        year: thisYear + i,
        pillar,
        relation: relationOf(phase, self),
        bond: animalBond(pillar.branch, r.year.branch),
      };
    }),
  };
}
