import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { LifeCycle } from '../../services/analysis/lifeCycles';
import type { YearMap } from '../../services/analysis/yearMap';
import { LIFE_SPAN, buildYearSky, lifeArcPoint } from '../../services/analysis/yearSky';
import { hapticTick } from '../../services/hapticService';

/** Marks only; words next to them always use the text colours. Checked for colour blindness. */
export const SUPPORT = '#2AA39A';
export const EFFORT = '#DB7F45';
const GOLD = '#F2D680';

export const Legend: React.FC<{ support?: string; effort?: string }> = ({ support = 'kolay', effort = 'dikkat' }) => (
  <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-[#D8D2C2]">
    <span className="inline-flex items-center gap-2"><span className="w-3 h-3 rounded-full" style={{ background: EFFORT }} />{effort}</span>
    <span className="inline-flex items-center gap-2"><span className="w-3 h-3 rounded-full" style={{ background: SUPPORT }} />{support}</span>
  </p>
);

const TONE_WORD = { open: 'rahat', mixed: 'karışık', tense: 'dikkat isteyen', quiet: 'sakin' };

const Glow: React.FC<{ id: string; color: string }> = ({ id, color }) => (
  <radialGradient id={id}>
    <stop offset="0%" stopColor={color} stopOpacity="0.75" />
    <stop offset="35%" stopColor={color} stopOpacity="0.22" />
    <stop offset="100%" stopColor={color} stopOpacity="0" />
  </radialGradient>
);

/** The year as a constellation: twelve stars, one a month. High is easy, low asks for care. */
export const YearStrip: React.FC<{ map: YearMap; selected: number; onSelect: (i: number) => void }> = ({ map, selected, onSelect }) => {
  const still = useReducedMotion();
  const stars = useMemo(() => buildYearSky(map), [map]);
  const x = (i: number) => 15 + i * 30;
  const y = (height: number) => 104 - height * 62;
  const colorOf = (height: number) => (height > 0 ? SUPPORT : height < 0 ? EFFORT : '#9AA2A5');
  return (
    <figure className="relative -mx-2">
      <svg viewBox="0 0 360 222" aria-hidden="true" className="w-full block overflow-visible">
        <defs>
          <Glow id="year-gold" color={GOLD} />
          <Glow id="year-easy" color={SUPPORT} />
          <Glow id="year-care" color={EFFORT} />
          <linearGradient id="year-beam" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={GOLD} stopOpacity="0" />
            <stop offset="100%" stopColor={GOLD} stopOpacity="0.26" />
          </linearGradient>
        </defs>
        <rect x={x(selected) - 14} y="8" width="28" height="208" rx="14" fill="url(#year-beam)" />
        <line x1="4" x2="356" y1="104" y2="104" stroke="#F4EFE0" strokeOpacity="0.16" />
        <motion.path
          d={stars.map((s, i) => `${i ? 'L' : 'M'}${x(i)} ${y(s.height).toFixed(1)}`).join('')}
          fill="none"
          stroke={GOLD}
          strokeOpacity="0.55"
          strokeWidth="1.2"
          strokeLinejoin="round"
          initial={still ? false : { pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.6, ease: 'easeInOut' }}
        />
        {stars.map((s, i) => {
          const [cx, cy, named] = [x(i), y(s.height), Boolean(s.role)];
          const above = s.height >= 0;
          return (
            <g key={s.label}>
              <circle cx={cx} cy={cy} r={named ? 26 : 13} fill={`url(#${s.role === 'easiest' ? 'year-gold' : s.height < 0 ? 'year-care' : 'year-easy'})`} />
              <circle cx={cx} cy={cy} r={named ? 6.5 : 4.2} fill={s.role === 'easiest' ? GOLD : colorOf(s.height)} stroke="#070B16" strokeWidth="1.6" />
              {selected === i && <circle cx={cx} cy={cy} r={named ? 10.5 : 8} fill="none" stroke="#FFF8E3" strokeWidth="1.4" />}
              {named && (
                <text x={Math.min(322, Math.max(38, cx))} y={above ? cy - 18 : cy + 27} textAnchor="middle" fontSize="13" fontWeight="700" fill="#FFF8E3">
                  {s.role === 'easiest' ? 'en rahat' : 'dikkat'}
                </text>
              )}
              <text x={cx} y="210" textAnchor="middle" fontSize="12" fontWeight={selected === i ? 700 : 500} fill={selected === i ? '#FFF8E3' : '#B9B2A0'}>
                {s.label}
              </text>
            </g>
          );
        })}
      </svg>
      <div role="group" aria-label="Aylara göre yol haritası" className="absolute inset-0 grid grid-cols-12">
        {map.months.map((m, i) => (
          <button
            key={m.label}
            type="button"
            aria-pressed={selected === i}
            aria-label={`${m.label}: ${TONE_WORD[m.tone]}, ${m.events.length} tarih`}
            title={`${m.label}: ${TONE_WORD[m.tone]}`}
            onClick={() => {
              hapticTick();
              onSelect(i);
            }}
            className="cursor-pointer rounded-2xl"
          />
        ))}
      </div>
      <figcaption className="px-2 pt-2 text-sm text-[#B9B2A0]">Yıldız ne kadar yukarıdaysa, ay o kadar rahat.</figcaption>
    </figure>
  );
};

/** A life as one day: the sun rises at birth, and every long period is a star on its way. */
export const LifeArc: React.FC<{ age: number; cycles: LifeCycle[]; lead: LifeCycle }> = ({ age, cycles, lead }) => {
  const at = (a: number, lift = 0) => lifeArcPoint(a, 180, 172, 160 + lift, 140 + lift);
  const path = (from: number, to: number) =>
    Array.from({ length: 41 }, (_, i) => at(from + ((to - from) * i) / 40)).map(([px, py], i) => `${i ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`).join('');
  const [sunX, sunY] = at(age);
  return (
    <figure>
      <svg viewBox="0 0 360 206" role="img" aria-label={`Yaşam yolun. Şu an ${Math.floor(age)} yaşındasın. ${lead.state === 'now' ? 'İçinde olduğun' : 'Sıradaki'} dönem: ${lead.title}, ${lead.age} yaş.`} className="w-full block overflow-visible">
        <defs><Glow id="life-sun" color={GOLD} /></defs>
        <line x1="4" x2="356" y1="172" y2="172" stroke="#F4EFE0" strokeOpacity="0.2" />
        <path d={path(0, LIFE_SPAN)} fill="none" stroke="#F4EFE0" strokeOpacity="0.22" strokeWidth="1.5" />
        <path d={path(0, age)} fill="none" stroke={GOLD} strokeWidth="2.5" strokeLinecap="round" />
        {cycles.map((c) => {
          const [cx, cy] = at(c.age);
          return <circle key={c.id} cx={cx} cy={cy} r={c.id === lead.id ? 6 : 3.4} fill={c.id === lead.id ? SUPPORT : c.state === 'past' ? '#A58E4C' : '#D8D2C2'} stroke="#070B16" strokeWidth="1.6"><title>{`${c.age} yaş: ${c.title}`}</title></circle>;
        })}
        <circle cx={sunX} cy={sunY} r="30" fill="url(#life-sun)" />
        <circle cx={sunX} cy={sunY} r="8" fill={GOLD} stroke="#070B16" strokeWidth="1.6" />
        <text x="180" y="118" textAnchor="middle" fontSize="15" fill="#B9B2A0">Şu an</text>
        <text x="180" y="156" textAnchor="middle" fontSize="38" fontWeight="600" fontFamily="Fraunces, Georgia, serif" fill="#FFF8E3">{Math.floor(age)} yaş</text>
        <text x="20" y="194" textAnchor="middle" fontSize="13" fill="#B9B2A0">0</text>
        <text x="340" y="194" textAnchor="middle" fontSize="13" fill="#B9B2A0">{LIFE_SPAN}</text>
      </svg>
      <figcaption className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-[#D8D2C2]">
        <span className="inline-flex items-center gap-2"><span className="w-3 h-3 rounded-full" style={{ background: GOLD }} />sen buradasın</span>
        <span className="inline-flex items-center gap-2"><span className="w-3 h-3 rounded-full" style={{ background: SUPPORT }} />{lead.state === 'now' ? 'bu dönemin' : 'sıradaki dönemin'}</span>
      </figcaption>
    </figure>
  );
};

export interface BalanceRow {
  label: string;
  word: string;
  support: number;
  effort: number;
}

/** Two bars from one centre line for each subject. The words say what the lengths mean. */
export const BalanceBars: React.FC<{ rows: BalanceRow[] }> = ({ rows }) => {
  const top = Math.max(0.01, ...rows.flatMap((r) => [r.support, r.effort]));
  return (
    <figure className="space-y-4">
      <ul className="space-y-5">
        {rows.map((r) => (
          <li key={r.label} className="space-y-2" title={`${r.label}: ${r.word}`}>
            <span className="flex justify-between gap-3 text-base">
              <span className="font-semibold text-[#FFF8E3]">{r.label}</span>
              <span className="text-[#D8D2C2]">{r.word}</span>
            </span>
            <span className="grid grid-cols-2 gap-0.5 rounded-full bg-[#F4EFE0]/7" aria-hidden="true">
              <span className="h-3 flex justify-end"><span className="rounded-l-full" style={{ width: `${(r.effort / top) * 100}%`, background: `linear-gradient(to left, ${EFFORT}, #F0A873)` }} /></span>
              <span className="h-3 flex"><span className="rounded-r-full" style={{ width: `${(r.support / top) * 100}%`, background: `linear-gradient(to right, ${SUPPORT}, #6FD3C6)` }} /></span>
            </span>
          </li>
        ))}
      </ul>
      <figcaption className="space-y-1.5">
        <Legend />
        <p className="text-[13px] text-[#9AA2A5]">Çubuk uzadıkça konu güçlenir. Bu bir yüzde değildir.</p>
      </figcaption>
    </figure>
  );
};

const clock = (minutes: number) => `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(Math.round(minutes % 60)).padStart(2, '0')}`;

/** How well each birth time fits the events, with a crosshair that follows the finger. */
export const TimeCurve: React.FC<{
  curve: { minutes: number; relative: number }[];
  marks: { minutes: number; time: string; relative: number }[];
}> = ({ curve, marks }) => {
  const [at, setAt] = useState<number | null>(null);
  const [first, last] = [curve[0].minutes, curve[curve.length - 1].minutes];
  const x = (minutes: number) => 8 + ((minutes - first) / Math.max(1, last - first)) * 324;
  const y = (v: number) => 112 - v * 92;
  const point = at === null ? null : curve[at];
  return (
    <figure className="space-y-2">
      <svg
        viewBox="0 0 340 140"
        role="img"
        aria-label={`Saatlere göre uyum eğrisi. En yüksek noktalar: ${marks.map((m) => m.time).join(', ')}`}
        className="w-full touch-pan-y"
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          const share = (((e.clientX - box.left) / box.width) * 340 - 8) / 324;
          setAt(Math.max(0, Math.min(curve.length - 1, Math.round(share * (curve.length - 1)))));
        }}
        onPointerLeave={() => setAt(null)}
      >
        <defs>
          <linearGradient id="time-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#F2D680" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#F2D680" stopOpacity="0" />
          </linearGradient>
        </defs>
        <line x1="8" x2="332" y1="112" y2="112" stroke="#F4EFE0" strokeOpacity="0.25" />
        <path d={`${curve.map((p, i) => `${i ? 'L' : 'M'}${x(p.minutes).toFixed(1)} ${y(p.relative).toFixed(1)}`).join('')}L332 112L8 112Z`} fill="url(#time-fill)" />
        <path d={curve.map((p, i) => `${i ? 'L' : 'M'}${x(p.minutes).toFixed(1)} ${y(p.relative).toFixed(1)}`).join('')} fill="none" stroke="#F2D680" strokeWidth="2" strokeLinejoin="round" />
        {marks.slice(0, 3).map((m, i) => (
          <g key={m.time}>
            <circle cx={x(m.minutes)} cy={y(m.relative)} r="5" fill="#F2D680" stroke="#060A0E" strokeWidth="2" />
            <text x={Math.min(322, Math.max(18, x(m.minutes)))} y={y(m.relative) - 9} textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFF8E3">{i + 1}</text>
          </g>
        ))}
        {point && <line x1={x(point.minutes)} x2={x(point.minutes)} y1="14" y2="112" stroke="#F4EFE0" strokeOpacity="0.6" />}
        {[0, 0.5, 1].map((s) => (
          <text key={s} x={8 + s * 324} y="130" textAnchor={s === 0 ? 'start' : s === 1 ? 'end' : 'middle'} fontSize="11" fill="#B9B2A0">{clock(first + s * (last - first))}</text>
        ))}
      </svg>
      <figcaption aria-live="polite" className="text-sm text-[#B9B2A0]">
        {point
          ? `${clock(point.minutes)}: ${point.relative > 0.75 ? 'iyi uyuyor' : point.relative > 0.4 ? 'biraz uyuyor' : 'uymuyor'}`
          : 'Tepe ne kadar yüksekse, saat o kadar uygun.'}
      </figcaption>
    </figure>
  );
};
