import React, { useEffect, useRef } from 'react';
import { ChevronRight } from 'lucide-react';
import type { FortuneDossier } from '../types';
import {
  MONTH_REACH,
  describeMoon,
  monthQuestion,
  monthStart,
  type LeadCycle,
  type MonthCycle,
} from '../services/analysis/monthCycles';
import { formatDayTr } from '../services/personalSignalEngine';
import { hapticTick } from '../services/hapticService';
import { EFFORT, SUPPORT } from './analysis/AnalysisCharts';
import { MoonDisc } from './MoonDisc';
import { AskRow, Note } from './analysis/shared';
import { More } from './ReadingParts';

const OFFSETS = Array.from({ length: MONTH_REACH * 2 + 1 }, (_, i) => i - MONTH_REACH);

export const MonthPicker: React.FC<{ value: number; onChange: (offset: number) => void }> = ({ value, onChange }) => {
  const row = useRef<HTMLDivElement>(null);
  const settled = useRef(false);

  // Only the row itself moves, never the page.
  useEffect(() => {
    const active = row.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!row.current || !active) return;
    row.current.scrollTo({
      left: active.offsetLeft - (row.current.clientWidth - active.offsetWidth) / 2,
      behavior: settled.current ? 'smooth' : 'auto',
    });
    settled.current = true;
  }, [value]);

  const now = new Date();
  return (
    <div ref={row} role="group" aria-label="Ay seç" className="relative flex gap-1.5 overflow-x-auto no-scrollbar -mx-3 px-3 sm:-mx-4 sm:px-4">
      {OFFSETS.map((offset) => {
        const month = monthStart(now, offset);
        const newYear = month.getMonth() === 0 || offset === -MONTH_REACH;
        return (
          <button
            key={offset}
            type="button"
            aria-pressed={offset === value}
            aria-label={month.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })}
            onClick={() => {
              hapticTick();
              onChange(offset);
            }}
            className={`h-11 px-4 shrink-0 rounded-full text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors ${
              offset === value ? 'bg-[#D4AF37] text-[#060A0E]' : offset === 0 ? 'bg-[#D4AF37]/18 text-[#F2D680]' : 'text-[#D8D2C2] hover:bg-[#F4EFE0]/8'
            }`}
          >
            {month.toLocaleDateString('tr-TR', newYear ? { month: 'long', year: 'numeric' } : { month: 'long' })}
          </button>
        );
      })}
    </div>
  );
};

/** The whole cycle as a ring that starts at the top; the lit part is what has been walked. */
const CycleDial: React.FC<{ lead: LeadCycle }> = ({ lead }) => {
  const point = (degrees: number, radius: number) => {
    const a = ((degrees - 90) * Math.PI) / 180;
    return [60 + Math.cos(a) * radius, 60 + Math.sin(a) * radius];
  };
  const length = 2 * Math.PI * 46;
  const [x, y] = point(lead.offset, 46);
  const color = lead.contact.kind === 'hard' ? EFFORT : lead.contact.kind === 'soft' ? SUPPORT : '#F2D680';
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" className="w-28 h-28 shrink-0">
      <circle cx="60" cy="60" r="46" fill="none" stroke="#F4EFE0" strokeOpacity="0.14" strokeWidth="5" />
      <circle
        cx="60" cy="60" r="46" fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" transform="rotate(-90 60 60)"
        strokeDasharray={`${(length * lead.offset) / 360} ${length}`}
      />
      {[0, 60, 90, 120, 180, 240, 270, 300].map((d) => {
        const [px, py] = point(d, 46);
        return <circle key={d} cx={px} cy={py} r="2" fill="#F4EFE0" fillOpacity="0.6" />;
      })}
      <circle cx={x} cy={y} r="12" fill={color} fillOpacity="0.25" />
      <circle cx={x} cy={y} r="6.5" fill={color} stroke="#0A0F1D" strokeWidth="2" />
      <text x="60" y="58" textAnchor="middle" fontSize="13" fontWeight="700" fill="#FFF8E3">{lead.contact.transitTr}</text>
      <text x="60" y="74" textAnchor="middle" fontSize="11.5" fill="#D8D2C2">{lead.years} yıl</text>
    </svg>
  );
};

const Dot: React.FC<{ color: string }> = ({ color }) => (
  <span aria-hidden="true" className="mt-[7px] w-2.5 h-2.5 rounded-full shrink-0" style={{ background: color }} />
);

interface MonthCycleCardProps {
  month: MonthCycle;
  dossier: FortuneDossier;
  isThinking: boolean;
  onAsk: (question: string) => void;
  /** Shows a day of the month on the chart, where there is one. */
  onDay?: (date: Date) => void;
}

export const MonthCycleCard: React.FC<MonthCycleCardProps> = ({ month, dossier, isThinking, onAsk, onDay }) => {
  const { lead } = month;
  const rows = [
    ...month.days.map((d) => ({ date: d.date, mark: <Dot color={d.helps ? SUPPORT : EFFORT} />, title: `${d.topic}: ${d.what}`, text: d.act })),
    ...month.moons.map((m) => ({ date: m.date, mark: <MoonDisc phase={m.kind === 'full' ? 0.5 : 0} className="w-9 h-9" />, ...describeMoon(m) })),
  ].sort((a, b) => a.date.getTime() - b.date.getTime());

  return (
    <article aria-live="polite" className="space-y-6">
      <header className="space-y-2">
        <p className="text-sm font-semibold text-[#F2D680]">
          {month.label}
          {month.isPast && ' · geride kaldı'}
        </p>
        <h3 className="font-retro text-[26px] leading-tight font-semibold text-[#FFF8E3]">{month.headline}</h3>
        <p className="text-lg leading-relaxed font-semibold text-[#EDE7D8]">{month.advice}</p>
        <p className="text-base leading-[1.7] text-[#D8D2C2] max-w-prose">{month.text}</p>
      </header>

      {lead && (
        <div className="flex items-center gap-4">
          <CycleDial lead={lead} />
          <div className="space-y-1">
            <p className="font-retro text-xl leading-snug font-semibold text-[#FFF8E3]">{lead.stage}</p>
            <p className="text-[15px] leading-relaxed text-[#D8D2C2]">
              {lead.contact.transitTr} yaklaşık {lead.years} yılda bir tur atar. Doğumdaki {lead.contact.natalTr} ile kurduğu döngüde şimdi bu durakta.
            </p>
          </div>
        </div>
      )}

      {onDay && <p className="text-sm text-[#B9B2A0]">Bir güne dokun, haritada gör.</p>}
      <ul className="divide-y divide-[#D4AF37]/16">
        {rows.map((r) => {
          const body = (
            <>
              <span className="w-9 shrink-0 flex justify-center">{r.mark}</span>
              <span className="flex-1">
                <span className="block text-sm font-semibold text-[#F2D680]">{formatDayTr(r.date)}</span>
                <span className="block text-base leading-snug font-semibold text-[#FFF8E3]">{r.title}</span>
                <span className="block text-[15px] leading-relaxed text-[#D8D2C2]">{r.text}</span>
              </span>
            </>
          );
          return (
            <li key={`${r.title}|${r.date.getTime()}`}>
              {onDay ? (
                <button type="button" onClick={() => onDay(r.date)} className="w-full py-3 flex gap-3 text-left cursor-pointer hover:bg-[#F4EFE0]/4">
                  {body}
                  <ChevronRight aria-hidden="true" className="self-center w-5 h-5 text-[#F2D680] shrink-0" />
                </button>
              ) : (
                <div className="py-3 flex gap-3">{body}</div>
              )}
            </li>
          );
        })}
      </ul>

      {month.retrogrades.map((r) => (
        <p key={r.planet} className="text-[15px] leading-relaxed text-[#E5DFD0]">
          <strong className="text-[#F0B088]">{r.nameTr} geri gidiyor, {formatDayTr(r.from)} – {formatDayTr(r.to)}.</strong> {r.advice}
        </p>
      ))}

      {dossier.isTimeApproximate && <Note>Doğum saatin bilinmediği için evler, yükselen ve doğumdaki Ay kullanılmadı.</Note>}

      <div>
        {month.basis.length > 0 && (
          <More label="Bu yorum neye dayanıyor?">
            <ul className="space-y-3">
              {month.basis.map((line) => <li key={line}>{line}</li>)}
            </ul>
          </More>
        )}
        <AskRow question={`${month.label} bana ne getiriyor?`} disabled={isThinking} onAsk={() => onAsk(monthQuestion(month))} />
      </div>
    </article>
  );
};
