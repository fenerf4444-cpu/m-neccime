import React from 'react';
import type { Verdict } from '../../services/decisionEngine';
import { hapticTick } from '../../services/hapticService';
import { EFFORT, SUPPORT } from './AnalysisCharts';

const WEEKDAYS = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'];

/** Shape and colour both carry the rating, so it reads without telling colours apart. */
export const Mark: React.FC<{ verdict: Verdict }> = ({ verdict }) => (
  <svg viewBox="0 0 12 12" aria-hidden="true" className="w-3 h-3">
    {verdict === 'go' && <circle cx="6" cy="6" r="5" fill={SUPPORT} />}
    {verdict === 'careful' && <circle cx="6" cy="6" r="2" fill="#F2D680" fillOpacity="0.55" />}
    {verdict === 'wait' && <path d="M2 2L10 10M10 2L2 10" stroke={EFFORT} strokeWidth="2.2" strokeLinecap="round" />}
  </svg>
);

interface MonthGridProps {
  days: { date: Date; verdict: Verdict }[];
  words: Record<Verdict, string>;
  selected: number;
  onSelect: (index: number) => void;
  label?: string;
}

export const MonthGrid: React.FC<MonthGridProps> = ({ days, words, selected, onSelect, label = 'Önündeki ay' }) => {
  const lead = (days[0].date.getDay() + 6) % 7;
  const today = new Date().toDateString();
  return (
    <div className="space-y-2">
      <div aria-hidden="true" className="grid grid-cols-7 text-center text-[13px] text-[#9AA2A5]">
        {WEEKDAYS.map((d) => <span key={d}>{d}</span>)}
      </div>
      <div role="group" aria-label={label} className="grid grid-cols-7 gap-1">
        {days.map((d, i) => (
          <button
            key={d.date.toDateString()}
            type="button"
            aria-pressed={i === selected}
            aria-label={`${d.date.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}: ${words[d.verdict]}`}
            onClick={() => {
              hapticTick();
              onSelect(i);
            }}
            style={i === 0 ? { gridColumnStart: lead + 1 } : undefined}
            className={`h-16 rounded-2xl flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
              i === selected ? 'bg-[#F4EFE0]/16 ring-2 ring-[#F2D680]' : 'bg-[#F4EFE0]/5 hover:bg-[#F4EFE0]/10'
            }`}
          >
            <span className="h-3.5 text-[11px] leading-none text-[#B9B2A0]">
              {d.date.toDateString() === today ? 'bugün' : i > 0 && d.date.getDate() === 1 ? d.date.toLocaleDateString('tr-TR', { month: 'short' }) : ''}
            </span>
            <span className="text-base leading-none font-semibold text-[#FFF8E3]">{d.date.getDate()}</span>
            <Mark verdict={d.verdict} />
          </button>
        ))}
      </div>
      <p className="flex flex-wrap gap-x-5 gap-y-1 pt-1 text-sm text-[#D8D2C2]">
        {(['go', 'careful', 'wait'] as const).map((v) => (
          <span key={v} className="inline-flex items-center gap-1.5"><Mark verdict={v} /> {words[v]}</span>
        ))}
      </p>
    </div>
  );
};
