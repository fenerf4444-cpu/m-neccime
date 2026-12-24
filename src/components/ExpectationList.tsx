import React, { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { Expectation } from '../services/dailyPulseEngine';
import { LoggedPrediction } from '../services/predictionLogService';

export type MarkPrediction = (id: string, result: 'yes' | 'no') => void;

export const OutcomeButtons: React.FC<{ entry: LoggedPrediction; onMark: MarkPrediction }> = ({ entry, onMark }) => (
  <div className="flex gap-2" role="group" aria-label={`${entry.area} tahmini tuttu mu?`}>
    {(
      [
        ['yes', 'Oldu', Check, '#6EE7B7'],
        ['no', 'Olmadı', X, '#FDA4AF'],
      ] as const
    ).map(([result, label, Icon, color]) => (
      <button
        key={result}
        type="button"
        aria-pressed={entry.result === result}
        onClick={() => onMark(entry.id, result)}
        className="h-11 px-4 rounded-full border text-sm font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
        style={
          entry.result === result
            ? { background: color, borderColor: color, color: '#060A0E' }
            : { borderColor: `${color}66`, color }
        }
      >
        <Icon className="w-4 h-4" />
        {label}
      </button>
    ))}
  </div>
);

/** The time, renewed every minute, so the list always shows what is happening now. */
function useMinute(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

const EVENING_HOUR = 20;

interface ExpectationListProps {
  events: Expectation[];
  /** The times are calculated at once; the sentences may still be on their way. */
  isLoading?: boolean;
  log: LoggedPrediction[];
  onMark: MarkPrediction;
}

export const ExpectationList: React.FC<ExpectationListProps> = ({ events, isLoading, log, onMark }) => {
  const now = useMinute();
  const isEvening = new Date(now).getHours() >= EVENING_HOUR;
  const nextId = events.find((e) => e.start > now)?.id;
  return (
    <ol className="relative space-y-6 border-l border-[#D4AF37]/25 ml-1.5">
      {events.map((e) => {
        const isOver = e.end < now;
        const isAllDay = e.end - e.start > 23 * 3600_000;
        const isToday = new Date(e.start).toDateString() === new Date(now).toDateString();
        const isNow = isToday && !isAllDay && !isOver && e.start <= now;
        const entry = log.find((p) => p.basis === e.basis && new Date(p.end).toDateString() === new Date(e.end).toDateString());
        const color = e.helps ? '#6EE7B7' : '#FB7185';
        const status = isNow ? 'Şu an' : isToday && e.id === nextId ? 'Sıradaki' : '';
        return (
          <li key={e.id} className="relative pl-6 space-y-1.5">
            <span
              aria-hidden="true"
              className={`absolute -left-[5.5px] top-1.5 w-2.5 h-2.5 rounded-full ${isNow ? 'animate-pulse' : ''}`}
              style={{ background: color, boxShadow: isNow ? `0 0 0 5px ${color}33` : undefined }}
            />
            <p className="flex flex-wrap items-baseline gap-x-2.5 text-sm">
              <span className="font-semibold text-[#FFF8E3]">{e.when}</span>
              <span style={{ color }}>{e.area}</span>
              {status && <span className="font-semibold text-[#F2D680]">{status}</span>}
            </p>
            {isLoading ? (
              <span className="block space-y-2 pt-1" aria-hidden="true">
                <span className="reading-shimmer block h-3 rounded-full w-11/12" />
                <span className="reading-shimmer block h-3 rounded-full w-3/5" />
              </span>
            ) : (
              <p className="font-retro text-[19px] leading-snug text-[#F4EFE0] max-w-prose">{e.text}</p>
            )}
            {entry && !isLoading && (isOver || (isToday && isAllDay && isEvening) || entry.result) && (
              <div className="pt-1.5">
                <OutcomeButtons entry={entry} onMark={onMark} />
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
};
