import React, { useMemo } from 'react';
import type { FortuneDossier } from '../../types';
import { getPlanetLongitude, calculateJulianDay } from '../../services/astronomyEngine';
import { getPeriodReading } from '../../services/analysis/periodReading';
import type { YearMap } from '../../services/analysis/yearMap';
import { buildYearSky, lifeArcPoint } from '../../services/analysis/yearSky';
import { EFFORT, SUPPORT } from './AnalysisCharts';
import type { AnalysisModuleId } from './shared';

const GOLD = '#F2D680';
const INK = '#F4EFE0';
const around = (deg: number, r: number): [number, number] => [40 + Math.cos((deg * Math.PI) / 180) * r, 40 - Math.sin((deg * Math.PI) / 180) * r];

interface ModuleArtProps {
  id: AnalysisModuleId;
  dossier: FortuneDossier;
  map: YearMap;
  age: number;
  birthTime: string;
}

/** A small drawing for each analysis. Year, question, life and birth time are drawn from real values. */
export const ModuleArt: React.FC<ModuleArtProps> = ({ id, dossier, map, age, birthTime }) => {
  const scene = useMemo(() => {
    if (id === 'year') {
      const stars = buildYearSky(map).map((s, i) => ({ ...s, x: 13 + i * 4.9, y: 40 - s.height * 17 }));
      return (
        <>
          <path d={stars.map((s, i) => `${i ? 'L' : 'M'}${s.x.toFixed(1)} ${s.y.toFixed(1)}`).join('')} fill="none" stroke={GOLD} strokeOpacity="0.7" />
          {stars.map((s) => (
            <circle key={s.x} cx={s.x} cy={s.y} r={s.role ? 3.6 : 1.7} fill={s.role === 'easiest' ? GOLD : s.role === 'hardest' ? EFFORT : INK} />
          ))}
        </>
      );
    }
    if (id === 'week') {
      const { days } = getPeriodReading(dossier, 'week');
      const top = Math.max(1, ...days.flatMap((d) => [d.support, d.effort]));
      return (
        <>
          <line x1="12" x2="68" y1="40" y2="40" stroke={INK} strokeOpacity="0.35" />
          {days.map((d, i) => {
            const lean = ((d.support - d.effort) / top) * 22;
            return <line key={i} x1={16 + i * 8} x2={16 + i * 8} y1="40" y2={40 - (Math.abs(lean) < 3 ? 3 : lean)} stroke={lean < 0 ? EFFORT : lean > 0 ? '#7FD6CB' : INK} strokeWidth="4.5" strokeLinecap="round" />;
          })}
        </>
      );
    }
    if (id === 'month') {
      // The Moon as it stands today: the lit part grows from the right and shrinks to the left.
      const now = new Date();
      const jd = calculateJulianDay(now.getUTCFullYear(), now.getUTCMonth() + 1, now.getUTCDate(), now.getUTCHours());
      const gap = (((getPlanetLongitude('moon', jd) - getPlanetLongitude('sun', jd)) % 360) + 360) % 360;
      const waxing = gap < 180;
      const bend = Math.cos((gap * Math.PI) / 180) * 21;
      return (
        <>
          <circle cx="40" cy="40" r="21" fill={INK} fillOpacity="0.1" stroke={GOLD} strokeOpacity="0.5" />
          <path d={`M40 19A21 21 0 0 ${waxing ? 1 : 0} 40 61A${Math.abs(bend).toFixed(2)} 21 0 0 ${bend > 0 === waxing ? 0 : 1} 40 19Z`} fill={GOLD} />
        </>
      );
    }
    if (id === 'relationship') {
      return (
        <>
          <circle cx="31" cy="40" r="19" fill={GOLD} fillOpacity="0.2" stroke={GOLD} strokeWidth="1.4" />
          <circle cx="49" cy="40" r="19" fill={SUPPORT} fillOpacity="0.24" stroke="#7FD6CB" strokeWidth="1.4" />
          <path d="M40 23.3a19 19 0 0 1 0 33.4a19 19 0 0 1 0-33.4Z" fill={INK} fillOpacity="0.85" />
        </>
      );
    }
    if (id === 'days') {
      return (
        <>
          <rect x="15" y="18" width="50" height="46" rx="9" fill={INK} fillOpacity="0.06" stroke={GOLD} strokeOpacity="0.7" strokeWidth="1.4" />
          <path d="M15 31H65M28 13V22M52 13V22" stroke={GOLD} strokeOpacity="0.7" strokeWidth="1.6" strokeLinecap="round" />
          {Array.from({ length: 10 }, (_, i) => (
            <circle key={i} cx={24 + (i % 4) * 10.6} cy={40 + Math.floor(i / 4) * 8.5} r={i === 6 ? 5 : 1.8} fill={i === 6 ? SUPPORT : INK} fillOpacity={i === 6 ? 1 : 0.6} />
          ))}
        </>
      );
    }
    if (id === 'horary') {
      // The sky of this moment: the same seven bodies a question chart reads.
      const now = new Date();
      const jd = calculateJulianDay(now.getUTCFullYear(), now.getUTCMonth() + 1, now.getUTCDate(), now.getUTCHours());
      const bodies = (['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'] as const).map((p) => ({ p, at: around(180 + getPlanetLongitude(p, jd), 26) }));
      return (
        <>
          <circle cx="40" cy="40" r="26" fill="none" stroke={GOLD} strokeOpacity="0.5" />
          {Array.from({ length: 12 }, (_, i) => {
            const [[x1, y1], [x2, y2]] = [around(i * 30, 29), around(i * 30, 32)];
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={GOLD} strokeOpacity="0.7" />;
          })}
          {bodies.map(({ p, at: [cx, cy] }) => <circle key={p} cx={cx} cy={cy} r={p === 'sun' ? 4.4 : p === 'moon' ? 3.6 : 2.2} fill={p === 'sun' ? GOLD : INK} />)}
          <text x="40" y="41" textAnchor="middle" dominantBaseline="central" fontSize="25" fontWeight="600" fontFamily="Fraunces, Georgia, serif" fill={INK}>?</text>
        </>
      );
    }
    if (id === 'cycles') {
      const path = (to: number) => Array.from({ length: 25 }, (_, i) => lifeArcPoint((to * i) / 24, 40, 54, 28, 31)).map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
      const [sx, sy] = lifeArcPoint(age, 40, 54, 28, 31);
      return (
        <>
          <line x1="8" x2="72" y1="54" y2="54" stroke={INK} strokeOpacity="0.35" />
          <path d={path(90)} fill="none" stroke={INK} strokeOpacity="0.35" strokeDasharray="2 3" />
          <path d={path(age)} fill="none" stroke={GOLD} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx={sx} cy={sy} r="9" fill={GOLD} fillOpacity="0.25" />
          <circle cx={sx} cy={sy} r="4.6" fill={GOLD} />
        </>
      );
    }
    if (id === 'child') {
      return (
        <>
          <circle cx="34" cy="43" r="20" fill="none" stroke={GOLD} strokeOpacity="0.4" strokeDasharray="2 3" />
          <circle cx="34" cy="43" r="17" fill={GOLD} fillOpacity="0.14" />
          <circle cx="34" cy="43" r="10" fill={GOLD} />
          <circle cx="54" cy="25" r="11" fill="#7FD6CB" fillOpacity="0.2" />
          <circle cx="54" cy="25" r="5.4" fill="#7FD6CB" />
        </>
      );
    }
    const [h, m] = birthTime.split(':').map(Number);
    const known = !dossier.isTimeApproximate && Number.isFinite(h) && Number.isFinite(m);
    const [hx, hy] = around(90 - (h % 12) * 30 - m / 2, 13);
    const [mx, my] = around(90 - m * 6, 20);
    return (
      <>
        <circle cx="40" cy="40" r="27" fill="none" stroke={GOLD} strokeOpacity="0.6" strokeWidth="1.4" />
        {Array.from({ length: 12 }, (_, i) => {
          const [x, y] = around(i * 30, 23);
          return <circle key={i} cx={x} cy={y} r={i % 3 ? 0.9 : 1.8} fill={INK} fillOpacity="0.8" />;
        })}
        {known ? (
          <>
            <path d={`M40 40L${hx} ${hy}`} stroke={INK} strokeWidth="3" strokeLinecap="round" />
            <path d={`M40 40L${mx} ${my}`} stroke={GOLD} strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="40" cy="40" r="2.6" fill={GOLD} />
          </>
        ) : (
          <text x="40" y="41" textAnchor="middle" dominantBaseline="central" fontSize="24" fontWeight="600" fontFamily="Fraunces, Georgia, serif" fill={INK}>?</text>
        )}
      </>
    );
  }, [id, dossier, map, age, birthTime]);

  return (
    <svg viewBox="0 0 80 80" aria-hidden="true" className="w-20 h-20 shrink-0 rounded-3xl bg-[radial-gradient(circle_at_30%_20%,#24345C,#0E1629_75%)]">
      {scene}
    </svg>
  );
};
