import React from 'react';
import { BRANCHES, PHASES, STEMS, type BaziReport, type Phase, type Pillar } from '../../services/schools/baziEngine';
import type { MayaReport } from '../../services/schools/mayaEngine';
import { LORDS, type LifePeriod } from '../../services/schools/periodLords';
import { MAYA_DAYS } from '../../data/schoolGuides';

/** Drawings of the person's own result in the four traditions. Every mark comes from the calculation. */

const GOLD = '#D4AF37';
const INK = '#F4EFE0';
const QUIET = '#9AA2A5';
const PHASE_COLOR: Record<Phase, string> = { Ağaç: '#6FCF97', Ateş: '#FF8A65', Toprak: '#E0B65C', Metal: '#DDE3EA', Su: '#6BB8F0' };

const polar = (cx: number, cy: number, r: number, turn: number): [number, number] => {
  const a = (turn * 360 - 90) * (Math.PI / 180);
  return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
};

/** Ring slice between two turns of the circle. */
function slice(c: number, inner: number, outer: number, from: number, to: number): string {
  const [a, b, d, e] = [polar(c, c, outer, from), polar(c, c, outer, to), polar(c, c, inner, to), polar(c, c, inner, from)];
  const large = to - from > 0.5 ? 1 : 0;
  return `M${a} A${outer} ${outer} 0 ${large} 1 ${b} L${d} A${inner} ${inner} 0 ${large} 0 ${e} Z`;
}

/** The sky cut into equal stations of the Moon: where it stood at birth and where it stands now. */
export const MoonRing: React.FC<{
  count: number;
  birth: number[];
  now: number;
  names: string[];
  label: string;
  className?: string;
}> = ({ count, birth, now, names, label, className }) => (
  <figure className="space-y-3">
    <svg viewBox="0 0 300 300" role="img" aria-label={`${label}. Doğumda ${birth.map((i) => names[i]).join(' ya da ')}, şimdi ${names[now]}`} className={className}>
      {Array.from({ length: count }, (_, i) => {
        const isBirth = birth.includes(i);
        const isNow = i === now;
        const [x, y] = polar(150, 150, 104, (i + 0.5) / count);
        return (
          <g key={i}>
            <path
              d={slice(150, isBirth || isNow ? 116 : 120, isBirth || isNow ? 146 : 140, (i + 0.08) / count, (i + 0.92) / count)}
              fill={isBirth ? 'var(--accent)' : isNow ? INK : GOLD}
              fillOpacity={isBirth || isNow ? 1 : 0.16}
            />
            <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize="9.5" fontWeight={isBirth || isNow ? 700 : 400} fill={isBirth ? 'var(--accent)' : isNow ? INK : QUIET}>
              {i + 1}
            </text>
          </g>
        );
      })}
      <text x="150" y={birth.length > 1 ? 128 : 134} textAnchor="middle" fontSize="12" fill={QUIET}>Doğduğunda</text>
      {birth.map((i, n) => (
        <text key={i} x="150" y={(birth.length > 1 ? 146 : 156) + n * 19} textAnchor="middle" fontSize={birth.length > 1 ? 15 : 19} fontWeight="700" fill="var(--accent)" className="font-retro">
          {names[i]}
        </text>
      ))}
      <text x="150" y="186" textAnchor="middle" fontSize="12" fill={INK}>Şimdi: {names[now]}</text>
    </svg>
    <figcaption className="text-center text-sm text-[#B9B2A0]">{label}</figcaption>
  </figure>
);

const YEAR_MS = 365.2422 * 86400000;

/** One life laid out as bands of planetary years, up to 90 years of age. */
export const LifeBands: React.FC<{ rows: { name: string; periods: LifePeriod[] }[]; born: Date; now: Date }> = ({ rows, born, now }) => {
  const SPAN = 90;
  const ageOf = (d: Date) => (d.getTime() - born.getTime()) / YEAR_MS;
  const at = (age: number) => `${(Math.min(SPAN, Math.max(0, age)) / SPAN) * 100}%`;
  const age = ageOf(now);
  return (
    <figure className="space-y-3">
      <div className="space-y-4">
        {age < SPAN && (
          <p className="relative h-5 text-[13px] font-semibold text-[#FFF8E3]">
            <span className={`absolute whitespace-nowrap ${age > 75 ? '-translate-x-full' : age > 12 ? '-translate-x-1/2' : ''}`} style={{ left: at(age) }}>
              Şimdi, {Math.floor(age)} yaş
            </span>
          </p>
        )}
        {rows.map(({ name, periods }) => (
          <div key={name} className="space-y-1.5">
            {rows.length > 1 && <p className="text-[13px] text-[#B9B2A0]">{name}</p>}
            <ol className="relative h-11" aria-label={name}>
              {periods.map((p) => {
                const [from, to] = [ageOf(p.start), Math.min(SPAN, ageOf(p.end))];
                if (from >= SPAN || to - from < 0.05) return null;
                const { nameTr, color } = LORDS[p.lord];
                const active = p.start <= now && now < p.end;
                const wide = ((to - from) / SPAN) * 100 > 10;
                return (
                  <li
                    key={p.start.getTime()}
                    className="absolute inset-y-0 px-px"
                    style={{ left: at(from), width: `${((to - from) / SPAN) * 100}%` }}
                    aria-label={`${nameTr}, ${Math.floor(from)} ile ${Math.floor(to)} yaş arası${active ? ', şu an' : ''}`}
                  >
                    <span
                      className="h-full rounded-[5px] flex items-center justify-center overflow-hidden text-[11px] leading-none font-semibold"
                      style={active ? { background: color, color: '#060A0E' } : { background: `${color}2E`, color }}
                    >
                      {wide && nameTr}
                    </span>
                  </li>
                );
              })}
              {age < SPAN && <li aria-hidden="true" className="absolute -inset-y-1 w-0.5 -ml-px rounded-full bg-[#FFF8E3] ring-2 ring-[#060A0E]" style={{ left: at(age) }} />}
            </ol>
          </div>
        ))}
      </div>
      <div className="relative h-4 text-xs text-[#9AA2A5] tabular-nums" aria-hidden="true">
        {[0, 15, 30, 45, 60, 75, 90].map((n) => (
          <span key={n} className={`absolute ${n === 0 ? '' : n === SPAN ? '-translate-x-full' : '-translate-x-1/2'}`} style={{ left: at(n) }}>{n}</span>
        ))}
      </div>
    </figure>
  );
};

/** The four pillars, right in Turkish reading order: year, month, day, hour. */
export const PillarsFigure: React.FC<{ bazi: BaziReport }> = ({ bazi }) => {
  const columns: { name: string; pillar: Pillar | null }[] = [
    { name: 'Yıl', pillar: bazi.year }, { name: 'Ay', pillar: bazi.month }, { name: 'Gün', pillar: bazi.day }, { name: 'Saat', pillar: bazi.hour },
  ];
  const max = Math.max(...Object.values(bazi.phaseCounts));
  return (
    <figure className="space-y-7">
      <div className="grid grid-cols-4 gap-2">
        {columns.map(({ name, pillar }) => {
          const own = name === 'Gün';
          const cell = (sign: string, word: string, phase: Phase) => (
            <div className="py-3 text-center">
              <span lang="zh" className="block text-[34px] leading-tight" style={{ color: PHASE_COLOR[phase] }}>{sign}</span>
              <span className="block text-[13px] font-semibold text-[#F4EFE0]">{word}</span>
            </div>
          );
          return (
            <div key={name} className="space-y-2">
              <p className={`text-center text-[13px] ${own ? 'font-semibold text-[var(--accent)]' : 'text-[#B9B2A0]'}`}>{own ? 'Gün, sen' : name}</p>
              <div className={`rounded-xl bg-[#0A1319]/80 border divide-y divide-[#D4AF37]/16 ${own ? 'border-[var(--accent)]' : 'border-[#D4AF37]/20'}`}>
                {pillar ? (
                  <>
                    {cell(STEMS[pillar.stem].hanzi, STEMS[pillar.stem].phase, STEMS[pillar.stem].phase)}
                    {cell(BRANCHES[pillar.branch].hanzi, BRANCHES[pillar.branch].animal, BRANCHES[pillar.branch].phase)}
                  </>
                ) : (
                  <p className="h-[166px] px-2 flex items-center justify-center text-center text-[13px] text-[#9AA2A5]">Saatin yok</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <ul className="space-y-2.5" aria-label="Unsurlarının sayısı">
        {PHASES.map((p) => (
          <li key={p} className="grid grid-cols-[64px_1fr_20px] items-center gap-3 text-[15px]">
            <span className="text-[#E5DFD0]">{p}</span>
            <span className="h-2.5 rounded-full bg-[#F4EFE0]/8">
              <span className="block h-full rounded-full" style={{ width: `${(bazi.phaseCounts[p] / max) * 100}%`, background: PHASE_COLOR[p] }} />
            </span>
            <span className="text-right font-semibold tabular-nums text-[#FFF8E3]">{bazi.phaseCounts[p]}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
};

/** A Maya numeral: a dot for one, a bar for five. */
const Numeral: React.FC<{ value: number; x: number; y: number }> = ({ value, x, y }) => {
  const bars = Math.floor(value / 5);
  const dots = value % 5;
  return (
    <g fill="var(--accent)" transform={`translate(${x} ${y})`}>
      {Array.from({ length: dots }, (_, i) => <circle key={i} cx={(i - (dots - 1) / 2) * 15} cy={-bars * 6 - 5} r="4.8" />)}
      {Array.from({ length: bars }, (_, i) => <rect key={i} x="-31" y={6 - bars * 6 + i * 12} width="62" height="7.5" rx="2" />)}
    </g>
  );
};

/** Twenty day signs outside, thirteen numbers inside, with the birth day at the top and today marked. */
export const MayaWheel: React.FC<{ maya: MayaReport; className?: string }> = ({ maya: { birth, today }, className }) => (
  <figure className="space-y-3">
    <svg
      viewBox="0 0 320 320"
      role="img"
      aria-label={`Doğum günün ${birth.number} ${MAYA_DAYS[birth.sign].name}, bugün ${today.number} ${MAYA_DAYS[today.sign].name}`}
      className={className}
    >
      {MAYA_DAYS.map((day, i) => {
        const place = (i - birth.sign + 20) % 20;
        const own = place === 0;
        const isToday = i === today.sign;
        const turn = place / 20;
        const [x, y] = polar(160, 160, 128, turn);
        // Names on the lower half are turned over, so none stands on its head.
        const angle = turn * 360 > 90 && turn * 360 < 270 ? turn * 360 + 180 : turn * 360;
        return (
          <g key={day.name}>
            <path d={slice(160, 106, own ? 154 : 148, turn - 0.024, turn + 0.024)} fill={own ? 'var(--accent)' : isToday ? INK : GOLD} fillOpacity={own || isToday ? 1 : 0.13} />
            <text x={x} y={y} transform={`rotate(${angle} ${x} ${y})`} textAnchor="middle" dominantBaseline="central" fontSize="10" fontWeight={own || isToday ? 700 : 500} fill={own || isToday ? '#060A0E' : '#D8D2C2'}>
              {day.name}
            </text>
          </g>
        );
      })}
      {Array.from({ length: 13 }, (_, i) => {
        const own = i + 1 === birth.number;
        const isToday = i + 1 === today.number;
        const [x, y] = polar(160, 160, 88, ((i + 1 - birth.number + 13) % 13) / 13);
        return (
          <g key={i}>
            <circle cx={x} cy={y} r="12" fill={own ? 'var(--accent)' : isToday ? INK : '#0A1319'} stroke={GOLD} strokeOpacity="0.35" />
            <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize="11" fontWeight="700" fill={own || isToday ? '#060A0E' : QUIET}>{i + 1}</text>
          </g>
        );
      })}
      <Numeral value={birth.number} x={160} y={150} />
      <text x="160" y="192" textAnchor="middle" fontSize="18" fontWeight="700" fill={INK} className="font-retro">{MAYA_DAYS[birth.sign].name}</text>
    </svg>
    <figcaption className="text-center text-sm text-[#B9B2A0]">Altın renkli olan senin günün, beyaz olan bugün.</figcaption>
  </figure>
);
