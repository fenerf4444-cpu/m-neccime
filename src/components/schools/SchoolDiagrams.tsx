import React, { useState } from 'react';
import { BRANCHES, PHASES, STEMS, type BaziReport, type Phase, type Pillar } from '../../services/schools/baziEngine';
import type { MayaReport } from '../../services/schools/mayaEngine';
import { LORDS, type LifePeriod } from '../../services/schools/periodLords';
import { MAYA_DAYS } from '../../data/schoolGuides';
import { YEAR_THEME } from '../../data/depthGuides';
import type { YearAhead } from '../../services/schools/baziDepth';
import type { JyotishDepth } from '../../services/schools/jyotishDepth';
import { litPath } from '../../services/moonPhase';
import { ZODIAC_SIGNS } from '../../services/astronomyEngine';
import { HOUSE_AREA } from '../../services/personalSignalEngine';
import { hapticTick } from '../../services/hapticService';
import { Stage, nth } from '../systems/Stage';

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
  /** Share of the lunar month that has passed, for the Moon drawn on its path. */
  phase: number;
  className?: string;
}> = ({ count, birth, now, names, label, phase, className }) => (
  <figure>
  <Stage className="space-y-3">
    <svg viewBox="0 0 300 300" role="img" aria-label={`${label}. Doğumda ${birth.map((i) => names[i]).join(' ya da ')}, şimdi ${names[now]}`} className={className}>
      {Array.from({ length: count }, (_, i) => {
        const isBirth = birth.includes(i);
        const isNow = i === now;
        const [x, y] = polar(150, 150, 104, (i + 0.5) / count);
        return (
          <g key={i} className="fx-pop" style={nth(i * 0.5)}>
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
      {/* The Moon walks from the birth station to where it stands now. */}
      <circle cx="150" cy="150" r="84" fill="none" stroke={INK} strokeOpacity="0.14" strokeDasharray="1 5" strokeLinecap="round" />
      <g className="fx-turn" style={{ '--from': `${((birth[0] + 0.5) / count) * 360}deg`, '--to': `${((now + 0.5) / count) * 360 + (now < birth[0] ? 360 : 0)}deg`, '--wait': '700ms' } as React.CSSProperties}>
        <circle cx="150" cy="66" r="15" fill={INK} fillOpacity="0.1" className="fx-breathe" />
        <g style={{ transform: `rotate(${-((now + 0.5) / count) * 360}deg)`, transformOrigin: '150px 66px' }}>
          <circle cx="150" cy="66" r="8.5" fill="#26313A" />
          <path d={litPath(phase, 8.5, 8.5)} transform="translate(141.5 57.5)" fill={INK} />
        </g>
      </g>
      <text x="150" y={birth.length > 1 ? 128 : 134} textAnchor="middle" fontSize="12" fill={QUIET}>Doğduğunda</text>
      {birth.map((i, n) => (
        <text key={i} x="150" y={(birth.length > 1 ? 146 : 156) + n * 19} textAnchor="middle" fontSize={birth.length > 1 ? 15 : 19} fontWeight="700" fill="var(--accent)" className="font-retro">
          {names[i]}
        </text>
      ))}
      <text x="150" y="186" textAnchor="middle" fontSize="12" fill={INK}>Şimdi: {names[now]}</text>
    </svg>
    <figcaption className="text-center text-sm text-[#B9B2A0]">{label}</figcaption>
  </Stage>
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
    <figure>
    <Stage className="space-y-3">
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
              {periods.map((p, i) => {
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
                      className="fx-grow h-full rounded-[5px] flex items-center justify-center overflow-hidden text-[11px] leading-none font-semibold"
                      style={{ ...nth(i), ...(active ? { background: color, color: '#060A0E' } : { background: `${color}2E`, color }) }}
                    >
                      {wide && nameTr}
                    </span>
                  </li>
                );
              })}
              {age < SPAN && <li aria-hidden="true" className="fx-breathe absolute -inset-y-1 w-0.5 -ml-px rounded-full bg-[#FFF8E3] ring-2 ring-[#060A0E]" style={{ left: at(age) }} />}
            </ol>
          </div>
        ))}
      </div>
      <div className="relative h-4 text-xs text-[#9AA2A5] tabular-nums" aria-hidden="true">
        {[0, 15, 30, 45, 60, 75, 90].map((n) => (
          <span key={n} className={`absolute ${n === 0 ? '' : n === SPAN ? '-translate-x-full' : '-translate-x-1/2'}`} style={{ left: at(n) }}>{n}</span>
        ))}
      </div>
    </Stage>
    </figure>
  );
};

/** The four pillars, right in Turkish reading order: year, month, day, hour. */
export const PillarsFigure: React.FC<{ bazi: BaziReport }> = ({ bazi }) => {
  const columns: { name: string; pillar: Pillar | null }[] = [
    { name: 'Yıl', pillar: bazi.year }, { name: 'Ay', pillar: bazi.month }, { name: 'Gün', pillar: bazi.day }, { name: 'Saat', pillar: bazi.hour },
  ];
  return (
    <figure>
    <Stage className="space-y-7">
      <div className="grid grid-cols-4 gap-2">
        {columns.map(({ name, pillar }, i) => {
          const own = name === 'Gün';
          const cell = (sign: string, word: string, phase: Phase) => (
            <div className="py-3 text-center">
              <span lang="zh" className="block text-[34px] leading-tight" style={{ color: PHASE_COLOR[phase] }}>{sign}</span>
              <span className="block text-[13px] font-semibold text-[#F4EFE0]">{word}</span>
            </div>
          );
          return (
            <div key={name} className="space-y-2 fx-rise" style={nth(i * 2)}>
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
      <PhaseWheel counts={bazi.phaseCounts} self={bazi.dayMaster.phase} className="w-[min(78vw,300px)] mx-auto" />
      <figcaption className="text-center text-sm text-[#B9B2A0]">Büyük daire sende çok olan unsur. Çizgiler kimin kimi beslediğini gösterir.</figcaption>
    </Stage>
    </figure>
  );
};

/** The feeding circle of the five elements, each as large as its share of the chart. */
const PhaseWheel: React.FC<{ counts: Record<Phase, number>; self: Phase; className?: string }> = ({ counts, self, className }) => {
  const most = Math.max(...Object.values(counts));
  const nodes = PHASES.map((phase, i) => {
    const [x, y] = polar(150, 140, 98, i / 5);
    return { phase, x, y, r: 15 + (counts[phase] / most) * 17 };
  });
  return (
    <svg viewBox="0 0 300 268" role="img" aria-label={`Unsurların: ${PHASES.map((p) => `${p} ${counts[p]}`).join(', ')}. Öz unsurun ${self}`} className={className}>
      {nodes.map((n, i) => {
        const to = nodes[(i + 1) % 5];
        const [mx, my] = polar(150, 140, 112, (i + 0.5) / 5);
        const d = `M${n.x} ${n.y}Q${mx} ${my} ${to.x} ${to.y}`;
        return (
          <g key={n.phase} fill="none" strokeLinecap="round">
            <path d={d} pathLength="1" className="fx-draw" style={nth(i * 3)} stroke={PHASE_COLOR[n.phase]} strokeOpacity="0.4" strokeWidth="2" />
            {counts[n.phase] > 0 && <path d={d} className="fx-flow" stroke={PHASE_COLOR[n.phase]} strokeWidth="2.6" />}
          </g>
        );
      })}
      {nodes.map(({ phase, x, y, r }, i) => (
        <g key={phase} className="fx-pop" style={nth(i * 3)}>
          {phase === self && <circle cx={x} cy={y} r={r + 7} fill="none" stroke="var(--accent)" strokeWidth="1.6" className="fx-breathe" />}
          <circle cx={x} cy={y} r={r} fill={counts[phase] ? PHASE_COLOR[phase] : '#0A1319'} stroke={PHASE_COLOR[phase]} strokeWidth="1.6" strokeDasharray={counts[phase] ? undefined : '3 4'} />
          <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize="16" fontWeight="700" fill={counts[phase] ? '#060A0E' : QUIET}>{counts[phase]}</text>
          <text x={x} y={y + r + (phase === self ? 22 : 17)} textAnchor="middle" fontSize="13.5" fontWeight="600" fill={phase === self ? 'var(--accent)' : '#E5DFD0'}>{phase}</text>
        </g>
      ))}
      <text x="150" y="134" textAnchor="middle" fontSize="12.5" fill={QUIET}>Öz unsurun</text>
      <text x="150" y="157" textAnchor="middle" fontSize="22" fontWeight="600" fill="#FFF8E3" className="font-retro">{self}</text>
    </svg>
  );
};

/** Ten coming years, each with how its element meets the person. A year opens at a tap. */
export const YearsAhead: React.FC<{ years: YearAhead[]; bondText: (y: YearAhead) => string }> = ({ years, bondText }) => {
  const [open, setOpen] = useState(0);
  const chosen = years[open];
  const color = (y: YearAhead) => (y.bond === 'clash' || y.bond === 'same' ? '#F0B088' : y.bond === 'none' ? 'transparent' : '#7FD6CB');
  return (
    <Stage className="space-y-4">
      <div className="grid grid-cols-5 gap-2">
        {years.map((y, i) => (
          <button
            key={y.year}
            type="button"
            aria-pressed={i === open}
            onClick={() => { hapticTick(); setOpen(i); }}
            className={`fx-rise min-h-20 rounded-xl border px-0.5 py-2 text-center cursor-pointer ${i === open ? 'bg-[#D4AF37]/16 border-[var(--accent)]' : 'bg-[#0A1319]/70 border-[#D4AF37]/20'}`}
            style={nth(i)}
          >
            <span className="block text-[13px] tabular-nums text-[#B9B2A0]">{y.year}</span>
            <span className="block text-sm tracking-tight font-semibold text-[#FFF8E3]">{BRANCHES[y.pillar.branch].animal}</span>
            <span className="block text-[11px] tracking-tight text-[#D8D2C2]">{YEAR_THEME[y.relation].word}</span>
            <span aria-hidden="true" className="block mx-auto mt-1.5 w-6 h-1 rounded-full" style={{ background: color(y) }} />
          </button>
        ))}
      </div>
      <p aria-live="polite" className="text-[15px] leading-relaxed text-[#E5DFD0] max-w-prose">
        <strong className="text-[#FFF8E3]">{chosen.year}, {STEMS[chosen.pillar.stem].phase} {BRANCHES[chosen.pillar.branch].animal}: {YEAR_THEME[chosen.relation].word}.</strong> {bondText(chosen)}
      </p>
      <p className="text-[13px] leading-relaxed text-[#9AA2A5]">Yeşil çizgi: hayvanınla uyumlu yıl. Turuncu çizgi: dikkat ve değişim yılı. Yıllar şubat başında değişir.</p>
    </Stage>
  );
};

/** Where each house sits in the North Indian square: the rising sign is always the diamond at the top. */
const HOUSE_SHAPES: { points: string; at: [number, number] }[] = [
  { points: '150,0 225,75 150,150 75,75', at: [150, 76] }, { points: '0,0 150,0 75,75', at: [75, 27] }, { points: '0,0 75,75 0,150', at: [27, 75] },
  { points: '75,75 150,150 75,225 0,150', at: [75, 151] }, { points: '0,150 75,225 0,300', at: [27, 225] }, { points: '75,225 150,300 0,300', at: [75, 275] },
  { points: '150,150 225,225 150,300 75,225', at: [150, 226] }, { points: '225,225 300,300 150,300', at: [225, 275] }, { points: '300,150 300,300 225,225', at: [273, 225] },
  { points: '225,75 300,150 225,225 150,150', at: [225, 151] }, { points: '300,0 300,150 225,75', at: [273, 75] }, { points: '150,0 300,0 225,75', at: [225, 27] },
];
const SHORT: Record<string, string> = { sun: 'Gü', moon: 'Ay', mars: 'Ma', mercury: 'Me', jupiter: 'Jü', venus: 'Ve', saturn: 'Sa', rahu: 'KD', ketu: 'GD' };

/** The birth chart as it is drawn in North India. A house tells what it is about when touched. */
export const KundliFigure: React.FC<{ depth: JyotishDepth; className?: string }> = ({ depth, className }) => {
  const [open, setOpen] = useState(1);
  const chosen = depth.houses[open - 1];
  const lord = depth.lordOf(open);
  return (
    <Stage className="space-y-3">
      <p className="text-center text-sm text-[#B9B2A0]">Doğum haritan. Bir eve dokun, neyi anlattığını gör.</p>
      <svg viewBox="-3 -3 306 306" role="img" aria-label="Kuzey Hindistan düzeninde doğum haritan" className={className}>
        {HOUSE_SHAPES.map(({ points, at: [x, y] }, i) => {
          const { house, sign, planets } = depth.houses[i];
          const active = house === open;
          const rows = planets.length > 2 ? [planets.slice(0, Math.ceil(planets.length / 2)), planets.slice(Math.ceil(planets.length / 2))] : [planets];
          return (
            <g key={house} onClick={() => { hapticTick(); setOpen(house); }} className="cursor-pointer">
              <polygon points={points} fill={active ? 'var(--accent)' : '#0A1319'} fillOpacity={active ? 0.2 : 0.72} />
              <polygon points={points} pathLength="1" className="fx-draw" style={nth(i)} fill="none" stroke={active ? 'var(--accent)' : GOLD} strokeOpacity={active ? 1 : 0.5} strokeWidth={active ? 1.8 : 1} />
              <text x={x} y={y - (planets.length ? 14 : 0)} textAnchor="middle" dominantBaseline="central" fontSize="11" fill={QUIET}>{sign + 1}</text>
              {rows.map((row, n) => (
                <text key={n} x={x} y={y + 2 + n * 15} textAnchor="middle" dominantBaseline="central" fontSize="14" fontWeight="700" className="fx-pop" style={nth(i, { '--wait': '600ms' })} fill={active ? '#FFF8E3' : '#F2D680'}>
                  {row.map((p) => SHORT[p]).join(' ')}
                </text>
              ))}
            </g>
          );
        })}
      </svg>
      <div className="flex justify-center gap-1.5" role="group" aria-label="Evler">
        {depth.houses.map(({ house }) => (
          <button key={house} type="button" aria-label={`${house}. ev`} aria-pressed={house === open} onClick={() => setOpen(house)} className="h-11 w-6 grid place-items-center cursor-pointer">
            <span className={`rounded-full ${house === open ? 'w-2.5 h-2.5 bg-[var(--accent)]' : 'w-1.5 h-1.5 bg-[#F4EFE0]/35'}`} />
          </button>
        ))}
      </div>
      <p aria-live="polite" className="min-h-18 text-[15px] leading-relaxed text-[#E5DFD0] text-center max-w-prose mx-auto">
        <strong className="text-[#FFF8E3]">{open}. ev, {HOUSE_AREA[open]}: {ZODIAC_SIGNS[chosen.sign].nameTr}.</strong>{' '}
        {chosen.planets.length ? `İçinde ${chosen.planets.map((p) => LORDS[p].nameTr).join(', ')} var.` : 'Boş ev, konusuz demek değil.'}{' '}
        Yöneticisi {LORDS[lord.lord].nameTr}{lord.house === open ? ', kendi evinde.' : `, ${lord.house}. evde.`}
      </p>
    </Stage>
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
  <figure>
  <Stage className="space-y-3">
    <svg
      viewBox="0 0 320 320"
      role="img"
      aria-label={`Doğum günün ${birth.number} ${MAYA_DAYS[birth.sign].name}, bugün ${today.number} ${MAYA_DAYS[today.sign].name}`}
      className={className}
    >
      {/* The two wheels turn against each other and stop where they stood on the birth day. */}
      <g className="fx-turn" style={{ '--from': '-216deg', '--time': '3s' } as React.CSSProperties}>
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
      </g>
      <g className="fx-turn" style={{ '--from': '332deg', '--time': '3s' } as React.CSSProperties}>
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
      </g>
      <circle cx="160" cy="160" r="66" fill="none" stroke="var(--accent)" strokeOpacity="0.5" className="fx-breathe" />
      <Numeral value={birth.number} x={160} y={150} />
      <text x="160" y="192" textAnchor="middle" fontSize="18" fontWeight="700" fill={INK} className="font-retro">{MAYA_DAYS[birth.sign].name}</text>
    </svg>
    <figcaption className="text-center text-sm text-[#B9B2A0]">Renkli olan senin günün, beyaz olan bugün.</figcaption>
  </Stage>
  </figure>
);
