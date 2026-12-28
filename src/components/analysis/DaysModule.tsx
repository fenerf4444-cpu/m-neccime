import React, { useMemo, useState } from 'react';
import { DECISION_TOPICS, buildDayCalendar, describeCalendarForAi, pickDays, type CalendarDay, type DecisionTopic, type Verdict } from '../../services/decisionEngine';
import { hapticTick } from '../../services/hapticService';
import { More, Section } from '../ReadingParts';
import { EFFORT, SUPPORT } from './AnalysisCharts';
import { AskRow, Chips, GoOn, Lead, Note, RemindButton, ShareButton, type ModuleProps } from './shared';

const TONE: Record<Verdict, { word: string; ink: string }> = {
  go: { word: 'Uygun', ink: SUPPORT },
  careful: { word: 'Sıradan', ink: '#F2D680' },
  wait: { word: 'Zorlayıcı', ink: EFFORT },
};
const WEEKDAYS = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'];

const longDay = (d: Date) => d.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
const shortDay = (d: Date) => d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });

/** Shape and colour both carry the rating, so it reads without telling colours apart. */
const Mark: React.FC<{ verdict: Verdict }> = ({ verdict }) => (
  <svg viewBox="0 0 12 12" aria-hidden="true" className="w-3 h-3">
    {verdict === 'go' && <circle cx="6" cy="6" r="5" fill={SUPPORT} />}
    {verdict === 'careful' && <circle cx="6" cy="6" r="2" fill="#F2D680" fillOpacity="0.55" />}
    {verdict === 'wait' && <path d="M2 2L10 10M10 2L2 10" stroke={EFFORT} strokeWidth="2.2" strokeLinecap="round" />}
  </svg>
);

const MonthGrid: React.FC<{ days: CalendarDay[]; selected: number; onSelect: (index: number) => void }> = ({ days, selected, onSelect }) => {
  const lead = (days[0].date.getDay() + 6) % 7;
  return (
    <div className="space-y-2">
      <div aria-hidden="true" className="grid grid-cols-7 text-center text-[13px] text-[#9AA2A5]">
        {WEEKDAYS.map((d) => <span key={d}>{d}</span>)}
      </div>
      <div role="group" aria-label="Önündeki ay" className="grid grid-cols-7 gap-1">
        {days.map((d, i) => {
          const newMonth = i === 0 || d.date.getDate() === 1;
          return (
            <button
              key={d.date.toDateString()}
              type="button"
              aria-pressed={i === selected}
              aria-label={`${longDay(d.date)}: ${TONE[d.verdict].word}`}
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
                {i === 0 ? 'bugün' : newMonth ? d.date.toLocaleDateString('tr-TR', { month: 'short' }) : ''}
              </span>
              <span className="text-base leading-none font-semibold text-[#FFF8E3]">{d.date.getDate()}</span>
              <Mark verdict={d.verdict} />
            </button>
          );
        })}
      </div>
      <p className="flex flex-wrap gap-x-5 gap-y-1 pt-1 text-sm text-[#D8D2C2]">
        {(['go', 'careful', 'wait'] as const).map((v) => (
          <span key={v} className="inline-flex items-center gap-1.5"><Mark verdict={v} /> {TONE[v].word}</span>
        ))}
      </p>
    </div>
  );
};

export const DaysModule: React.FC<ModuleProps & { topic: DecisionTopic; onTopic: (topic: DecisionTopic) => void }> = ({ dossier, actions, topic, onTopic }) => {
  const days = useMemo(() => buildDayCalendar(dossier, topic), [dossier, topic]);
  const { best, worst } = useMemo(() => pickDays(days), [days]);
  const [picked, setPicked] = useState<number | null>(null);
  const index = picked ?? Math.max(0, best[0] ? days.indexOf(best[0]) : 0);
  const day = days[index];
  const label = DECISION_TOPICS.find((t) => t.id === topic)?.label ?? 'Genel';
  const lower = label.toLocaleLowerCase('tr-TR');
  const question = `${label} için önümdeki ayın en uygun günü hangisi?`;

  return (
    <article className="space-y-9">
      <Lead kicker="Uygun gün takvimi" title={best[0] ? `${label} için en uygun gün ${shortDay(best[0].date)}` : `${label} için öne çıkan bir gün yok`}>
        {best[0]
          ? <>{best[0].reasons[0]} {best[0].hours && `En rahat saatler ${best[0].hours}.`}</>
          : 'Önündeki ay bu konuda sakin. Zorlayıcı günlerin dışında sana uyan günü seçebilirsin.'}
      </Lead>
      <Chips
        label="Ne yapacaksın?"
        items={DECISION_TOPICS}
        value={topic}
        onPick={(id) => {
          setPicked(null);
          onTopic(id);
        }}
      />
      <MonthGrid days={days} selected={index} onSelect={setPicked} />

      <section aria-live="polite" className="border-l-2 pl-5 space-y-2" style={{ borderColor: TONE[day.verdict].ink }}>
        <p className="text-sm font-semibold" style={{ color: TONE[day.verdict].ink }}>{TONE[day.verdict].word} bir gün</p>
        <h3 className="font-retro text-[24px] leading-snug font-semibold text-[#FFF8E3]">{longDay(day.date)}</h3>
        <p className="text-base leading-[1.7] text-[#EDE7D8] max-w-prose">{day.reasons.join(' ')}</p>
        {day.hours && <p className="text-[15px] text-[#EDE7D8]">En rahat saatler: <strong className="text-[#7FD6CB]">{day.hours}</strong></p>}
        {day.advice && <p className="text-[15px] leading-relaxed text-[#E5DFD0] max-w-prose">{day.advice}</p>}
      </section>
      <div className="flex flex-wrap gap-2.5">
        {index > 0 && (
          <RemindButton
            key={`${topic}|${index}`}
            onClick={() =>
              actions.onRemind({
                title: `${label}: seçtiğin gün`,
                text: `${label} için ${longDay(day.date)} gününü seçtin. ${day.reasons.join(' ')}${day.hours ? ` En rahat saatler ${day.hours}.` : ''}`,
                date: day.date,
              })
            }
          />
        )}
        {best[0] && (
          <ShareButton
            onClick={() =>
              actions.onShare({
                kind: 'analysis',
                kicker: 'Uygun günüm',
                headline: `${label}: ${shortDay(best[0].date)}`,
                body: best[0].reasons.join(' '),
                sigil: dossier,
              })
            }
          />
        )}
      </div>

      {(best.length > 1 || worst.length > 0) && (
        <div className="grid gap-9 sm:grid-cols-2">
          {[
            { title: 'En uygun günler', list: best },
            { title: 'Beklesen iyi olur', list: worst },
          ].map(({ title, list }) => list.length > 0 && (
            <Section key={title} title={title}>
              <ul className="divide-y divide-[#D4AF37]/16">
                {list.map((d) => (
                  <li key={d.date.getTime()}>
                    <button type="button" onClick={() => setPicked(days.indexOf(d))} className="w-full py-3 flex gap-3 text-left cursor-pointer">
                      <span className="pt-1.5"><Mark verdict={d.verdict} /></span>
                      <span>
                        <span className="block text-base font-semibold text-[#FFF8E3]">{longDay(d.date)}</span>
                        <span className="block text-[15px] leading-relaxed text-[#D8D2C2]">{d.reasons[0]}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </Section>
          ))}
        </div>
      )}
      {day.basis.length > 0 && (
        <div>
          <More label="Bu gün neye dayanıyor?">
            <ul className="space-y-2">{day.basis.map((b) => <li key={b}>{b}</li>)}</ul>
          </More>
        </div>
      )}
      <AskRow question={question} disabled={actions.isThinking} onAsk={() => actions.onAsk(question, describeCalendarForAi(lower, days), 'future')} />
      {dossier.isTimeApproximate && <Note>Doğum saatin bilinmediği için yükselen, tepe noktası ve doğumdaki Ay kullanılmadı.</Note>}
      <Note>Takvim yalnız gününü seçmene yardım eder. Sağlık, hukuk ve büyük para kararlarında önce uzmanına danış.</Note>
      <GoOn items={[{ label: 'Bugünü sor', onClick: () => actions.onOpenTab('today') }, { label: 'Yılın geneli', onClick: () => actions.onOpenModule('year') }]} />
    </article>
  );
};
