import React, { useMemo } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { DayPulse, DayTone } from '../services/dailyPulseEngine';
import { moonPhaseAt } from '../services/moonPhase';
import { hapticTick } from '../services/hapticService';
import { playAstrolabeTick } from '../services/ambientAudioService';
import { EFFORT, SUPPORT } from './analysis/AnalysisCharts';
import { MoonDisc } from './MoonDisc';

/** `mark` paints shapes, `ink` is its lighter step for words. */
export const DAY_TONE: Record<DayTone, { label: string; mark: string; ink: string }> = {
  open: { label: 'Açık', mark: SUPPORT, ink: '#7FD6CB' },
  mixed: { label: 'Karışık', mark: '#F2D680', ink: '#F2D680' },
  quiet: { label: 'Sakin', mark: '#9AA2A5', ink: '#B9B2A0' },
  tense: { label: 'Zorlu', mark: EFFORT, ink: '#F0B088' },
};

/** The Moon at nine in the evening of that day. */
export const nightPhase = (date: Date) => moonPhaseAt(new Date(new Date(date).setHours(21, 0, 0, 0)));

const HEIGHT = 184;
const MIDDLE = 72;
const SWING = 40;

/** The coming week: each night's real moon, standing higher the easier the day is. */
export const WeekSky: React.FC<{ week: DayPulse[]; selected: number; onSelect: (i: number) => void }> = ({ week, selected, onSelect }) => {
  const still = useReducedMotion();
  const days = useMemo(() => {
    const top = Math.max(0.01, ...week.map((d) => Math.abs(d.balance)));
    return week.map((d) => ({
      ...d,
      phase: nightPhase(d.date),
      y: MIDDLE - (d.balance / top) * SWING,
    }));
  }, [week]);
  const step = 350 / week.length;
  const x = (i: number) => step * (i + 0.5);
  // Level at every day, so the line never swings past a value.
  const path = days
    .map((d, i) => (i === 0 ? `M${x(0)} ${d.y}` : `C${x(i) - step / 2} ${days[i - 1].y} ${x(i) - step / 2} ${d.y} ${x(i)} ${d.y}`))
    .join('');
  return (
    <figure className="-mx-2 space-y-2">
      <div className="relative" style={{ height: HEIGHT }}>
        <svg viewBox={`0 0 350 ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 w-full h-full">
          <line x1="0" x2="350" y1={MIDDLE} y2={MIDDLE} stroke="#F4EFE0" strokeOpacity="0.16" strokeDasharray="2 5" vectorEffect="non-scaling-stroke" />
          <motion.path
            d={path}
            fill="none"
            stroke="#F2D680"
            strokeOpacity="0.6"
            strokeWidth="1.4"
            vectorEffect="non-scaling-stroke"
            initial={still ? false : { opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.9 }}
          />
        </svg>
        <div role="group" aria-label="Günler" className="absolute inset-0 flex">
          {days.map((d, i) => {
            const tone = DAY_TONE[d.tone];
            const on = i === selected;
            return (
              <button
                key={d.date.toISOString()}
                type="button"
                aria-pressed={on}
                aria-label={`${d.date.toLocaleDateString('tr-TR', { weekday: 'long' })}, ${tone.label}`}
                onClick={() => {
                  hapticTick();
                  playAstrolabeTick('house');
                  onSelect(i);
                }}
                className={`relative flex-1 min-w-0 rounded-2xl cursor-pointer transition-colors ${on ? 'bg-[linear-gradient(to_bottom,transparent,rgba(242,214,128,0.16))]' : ''}`}
              >
                <span
                  className="absolute left-1/2 w-11 h-11 -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform duration-300"
                  style={{ top: d.y, scale: on ? '1.16' : '1' }}
                >
                  <MoonDisc phase={d.phase} className="w-full h-full" />
                </span>
                <span className="absolute inset-x-0 bottom-2 flex flex-col items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full" style={{ background: tone.mark }} />
                  <span className={`text-[13px] font-semibold ${on ? 'text-[#FFF8E3]' : 'text-[#B9B2A0]'}`}>
                    {i === 0 ? 'Bugün' : d.date.toLocaleDateString('tr-TR', { weekday: 'short' })}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <figcaption className="px-2 text-sm text-[#B9B2A0]">Ay ne kadar yukarıdaysa, gün o kadar rahat. Şekli o geceki gerçek Ay.</figcaption>
    </figure>
  );
};
