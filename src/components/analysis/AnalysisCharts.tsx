import React, { useState } from 'react';
import type { YearMap } from '../../services/analysis/yearMap';
import { areaOf } from '../../services/analysis/lifeAreas';

/** Marks only; words next to them always use the text colours. Checked for colour blindness. */
export const SUPPORT = '#199e70';
export const EFFORT = '#e66767';

export const Legend: React.FC<{ support?: string; effort?: string }> = ({ support = 'Kolaylaştıran', effort = 'Emek isteyen' }) => (
  <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-[#D8D2C2]">
    <span className="inline-flex items-center gap-2"><span className="w-3 h-3 rounded-sm" style={{ background: SUPPORT }} />{support}</span>
    <span className="inline-flex items-center gap-2"><span className="w-3 h-3 rounded-sm" style={{ background: EFFORT }} />{effort}</span>
  </p>
);

const TONE_WORD = { open: 'rahat', mixed: 'karışık', tense: 'dikkat isteyen', quiet: 'sakin' };

/** Twelve months; bars go up for what helps and down for what asks for effort. */
export const YearStrip: React.FC<{ map: YearMap; selected: number; onSelect: (i: number) => void }> = ({ map, selected, onSelect }) => {
  const size = (i: number, sign: number) =>
    map.months[i].events.reduce((n, e) => n + (Math.sign(e.tone) === sign ? Math.abs(e.tone) : 0), 0);
  const top = Math.max(1, ...map.months.flatMap((_, i) => [size(i, 1), size(i, -1)]));
  const bar = (n: number) => (n === 0 ? 0 : 6 + (n / top) * 44);
  return (
    <figure className="space-y-4">
      <div role="group" aria-label="Aylara göre yol haritası" className="grid grid-cols-12 gap-0.5">
        {map.months.map((m, i) => {
          const [up, down] = [size(i, 1), size(i, -1)];
          return (
            <button
              key={m.label}
              type="button"
              aria-pressed={selected === i}
              aria-label={`${m.label}: ${TONE_WORD[m.tone]}, ${m.events.length} tarih`}
              title={`${m.label}: ${TONE_WORD[m.tone]}`}
              onClick={() => onSelect(i)}
              className={`h-36 rounded-lg flex flex-col items-center cursor-pointer transition-colors ${selected === i ? 'bg-[#D4AF37]/16' : 'hover:bg-[#F4EFE0]/6'}`}
            >
              <span className="h-[56px] w-full flex items-end justify-center">
                <span className="w-3 rounded-t" style={{ height: bar(up), background: SUPPORT }} />
              </span>
              <span className="w-full h-px bg-[#F4EFE0]/25 my-px" />
              <span className="h-[56px] w-full flex items-start justify-center">
                <span className="w-3 rounded-b" style={{ height: bar(down), background: EFFORT }} />
              </span>
              <span className={`mt-auto pb-1 text-[11px] font-semibold ${selected === i ? 'text-[#FFF8E3]' : 'text-[#B9B2A0]'}`}>
                {m.start.toLocaleDateString('tr-TR', { month: 'short' })}
              </span>
            </button>
          );
        })}
      </div>
      <figcaption><Legend /></figcaption>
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
      <ul className="space-y-3.5">
        {rows.map((r) => (
          <li key={r.label} className="space-y-1.5" title={`${r.label}: ${r.word}`}>
            <span className="flex justify-between gap-3 text-[15px]">
              <span className="font-semibold text-[#FFF8E3]">{r.label}</span>
              <span className="text-[#D8D2C2]">{r.word}</span>
            </span>
            <span className="grid grid-cols-2 gap-0.5" aria-hidden="true">
              <span className="h-2.5 flex justify-end"><span className="rounded-l" style={{ width: `${(r.effort / top) * 100}%`, background: EFFORT }} /></span>
              <span className="h-2.5 flex"><span className="rounded-r" style={{ width: `${(r.support / top) * 100}%`, background: SUPPORT }} /></span>
            </span>
          </li>
        ))}
      </ul>
      <figcaption className="space-y-1.5">
        <Legend />
        <p className="text-[13px] text-[#9AA2A5]">Çubuklar haritadaki göstergelerin ağırlığıdır, olasılık ya da uyum yüzdesi değildir.</p>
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
        <line x1="8" x2="332" y1="112" y2="112" stroke="#F4EFE0" strokeOpacity="0.25" />
        <path d={curve.map((p, i) => `${i ? 'L' : 'M'}${x(p.minutes).toFixed(1)} ${y(p.relative).toFixed(1)}`).join('')} fill="none" stroke="#D4AF37" strokeWidth="2" strokeLinejoin="round" />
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
          ? `${clock(point.minutes)}: olaylara uyumu ${point.relative > 0.75 ? 'yüksek' : point.relative > 0.4 ? 'orta' : 'düşük'}`
          : 'Yüksek noktalar, verdiğin olaylara daha iyi uyan saatlerdir.'}
      </figcaption>
    </figure>
  );
};

export const areaLabel = (id: Parameters<typeof areaOf>[0]) => areaOf(id).label;
