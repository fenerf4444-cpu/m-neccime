import React, { useMemo, useState } from 'react';
import { Briefcase, Coins, Heart, HeartPulse, Smile, Users, type LucideIcon } from 'lucide-react';
import { describeMoon } from '../../services/analysis/monthCycles';
import { HEALTH_NOTE, describePeriodForAi, getPeriodReading, type PeriodArea, type PeriodAreaId, type PeriodKind, type PeriodTone } from '../../services/analysis/periodReading';
import { formatDayTr } from '../../services/personalSignalEngine';
import { More, Section } from '../ReadingParts';
import { BalanceBars, MoodWeek } from './AnalysisCharts';
import { MonthGrid } from './MonthGrid';
import { AskRow, Chips, GoOn, Lead, ModuleProps, Note, RemindButton, ShareButton } from './shared';

export const TONE_INK: Record<PeriodTone, string> = { open: '#7FD6CB', mixed: '#F2D680', tense: '#F0B088', quiet: '#B9B2A0' };

export const AREA_ICON: Record<PeriodAreaId, LucideIcon> = { mood: Smile, circle: Users, love: Heart, money: Coins, work: Briefcase, body: HeartPulse };

const VERDICT = { open: 'go', mixed: 'careful', quiet: 'careful', tense: 'wait' } as const;
const WORDS = { go: 'Rahat', careful: 'Sakin ya da değişken', wait: 'Hassas' };

const NAMES: Record<PeriodKind, string[]> = {
  week: ['Bu hafta', 'Gelecek hafta', 'İki hafta sonra'],
  month: ['Bu ay', 'Gelecek ay', 'İki ay sonra'],
};

/** When nearly nothing is left of a period, the next one is of more use. */
function firstOffset(kind: PeriodKind): number {
  const now = new Date();
  if (kind === 'week') return now.getDay() === 0 ? 1 : 0;
  return new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() < 3 ? 1 : 0;
}

const AreaCard: React.FC<{ area: PeriodArea; name: string; facts: () => string } & Pick<ModuleProps, 'actions'>> = ({ area, name, facts, actions }) => {
  const Icon = AREA_ICON[area.id];
  const [lead, ...rest] = area.moments;
  const question = `${name} ${area.question}`;
  const upcoming = lead?.isExact && lead.date > new Date();
  return (
    <section className="space-y-4 border-t border-[#D4AF37]/20 pt-6">
      <header className="flex items-center gap-3">
        <span className="w-11 h-11 shrink-0 rounded-full grid place-items-center bg-[#F4EFE0]/8" style={{ color: TONE_INK[area.tone] }}><Icon className="w-5 h-5" aria-hidden="true" /></span>
        <h3 className="flex-1 font-retro text-[22px] leading-snug font-semibold text-[#F4EFE0]">{area.label}</h3>
        <span className="text-sm font-semibold" style={{ color: TONE_INK[area.tone] }}>{area.word}</span>
      </header>
      {lead ? (
        <div className="space-y-1">
          <p className="text-sm font-semibold text-[#F2D680]">{lead.isExact ? formatDayTr(lead.date) : 'Dönem boyunca'}</p>
          <p className="font-retro text-xl leading-snug font-semibold text-[#FFF8E3] max-w-prose">{lead.what}</p>
          <p className="text-base leading-relaxed text-[#EDE7D8] max-w-prose">{lead.act}</p>
        </div>
      ) : (
        <p className="text-base leading-relaxed text-[#EDE7D8] max-w-prose">{area.text}</p>
      )}
      {rest.length > 0 && (
        <ul className="space-y-2.5">
          {rest.map((m) => (
            <li key={m.basis} className="border-l-2 pl-4 text-[15px] leading-relaxed text-[#E5DFD0] max-w-prose" style={{ borderColor: m.helps ? TONE_INK.open : TONE_INK.tense }}>
              <span className="text-[13px] text-[#B9B2A0]">{m.isExact ? formatDayTr(m.date) : 'Dönem boyunca'}</span>
              <span className="block"><strong className="text-[#FFF8E3]">{m.what}</strong> {m.act}</span>
            </li>
          ))}
        </ul>
      )}
      {area.id === 'body' && <Note>{HEALTH_NOTE}</Note>}
      <div className="flex flex-wrap items-center gap-2.5">
        {upcoming && <RemindButton onClick={() => actions.onRemind({ title: `Analiz · ${area.label}`, text: `${lead.what} ${lead.act}`, date: lead.date })} />}
        <button type="button" disabled={actions.isThinking} onClick={() => actions.onAsk(question, facts(), area.id === 'love' ? 'love' : 'future')} className="min-h-11 px-3.5 text-sm font-semibold text-[#F2D680] cursor-pointer disabled:opacity-45">
          Bunu Müneccime’ye sor
        </button>
      </div>
      {area.basis.length > 0 && (
        <div>
          <More label="Neye dayanıyor?"><ul className="space-y-2">{area.basis.map((b) => <li key={b}>{b}</li>)}</ul></More>
        </div>
      )}
    </section>
  );
};

export const PeriodModule: React.FC<ModuleProps & { kind: PeriodKind }> = ({ kind, dossier, actions }) => {
  const [offset, setOffset] = useState(() => firstOffset(kind));
  const [picked, setPicked] = useState<number | null>(null);
  const reading = useMemo(() => getPeriodReading(dossier, kind, offset), [dossier, kind, offset]);
  const today = reading.days.findIndex((d) => d.date.toDateString() === new Date().toDateString());
  const index = picked ?? (today >= 0 ? today : 0);
  const day = reading.days[index];
  const name = NAMES[kind][offset];
  const question = `${name} beni ne bekliyor, ilk ne yapmalıyım?`;

  return (
    <article className="space-y-9">
      <Chips
        label={kind === 'week' ? 'Hangi hafta?' : 'Hangi ay?'}
        items={NAMES[kind].map((label, i) => ({ id: String(i), label }))}
        value={String(offset)}
        onPick={(id) => {
          setOffset(Number(id));
          setPicked(null);
        }}
      />
      <Lead kicker={`${name} · ${reading.range}`} title={reading.headline}>
        <strong className="text-[#FFF8E3]">Kısaca: </strong>{reading.advice} {reading.plain}
      </Lead>

      <Section title="Ruh halin gün gün">
        {kind === 'week' ? (
          <MoodWeek days={reading.days} selected={index} onSelect={setPicked} />
        ) : (
          <MonthGrid label="Ruh hali takvimi" days={reading.days.map((d) => ({ date: d.date, verdict: VERDICT[d.tone] }))} words={WORDS} selected={index} onSelect={setPicked} />
        )}
        <div aria-live="polite" className="border-l-2 pl-5 space-y-1.5" style={{ borderColor: TONE_INK[day.tone] }}>
          <p className="text-sm font-semibold" style={{ color: TONE_INK[day.tone] }}>{day.word}</p>
          <h4 className="font-retro text-xl font-semibold text-[#FFF8E3]">{day.date.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}</h4>
          <p className="text-base leading-relaxed text-[#EDE7D8] max-w-prose">{day.text}</p>
          {day.topic && <p className="text-[15px] text-[#D8D2C2]">Günün konusu: {day.topic}</p>}
        </div>
        {day.basis.length > 0 && (
          <div>
            <More label="Bu gün neye dayanıyor?"><ul className="space-y-2">{day.basis.map((b) => <li key={b}>{b}</li>)}</ul></More>
          </div>
        )}
      </Section>

      <Section title={`${name} altı konuda`}>
        <BalanceBars rows={reading.areas.map((a) => ({ label: a.label, word: a.word, support: a.support, effort: a.effort }))} />
      </Section>
      {reading.areas.map((a) => (
        <AreaCard key={a.id} area={a} name={name} facts={() => describePeriodForAi(reading, [a.id])} actions={actions} />
      ))}

      {(reading.moons.length > 0 || reading.retrogrades.length > 0) && (
        <Section title="Gökyüzünde bu dönem">
          <ul className="space-y-4">
            {reading.moons.map((m) => {
              const { title, text } = describeMoon(m);
              return (
                <li key={m.date.getTime()} className="space-y-0.5">
                  <p className="text-sm font-semibold text-[#F2D680]">{formatDayTr(m.date)} · {title}</p>
                  <p className="text-[15px] leading-relaxed text-[#E5DFD0] max-w-prose">{text}</p>
                </li>
              );
            })}
            {reading.retrogrades.map((r) => (
              <li key={`${r.planet}${r.from.getTime()}`} className="space-y-0.5">
                <p className="text-sm font-semibold text-[#F2D680]">{formatDayTr(r.from)} – {formatDayTr(r.to)} · {r.nameTr} geri harekette</p>
                <p className="text-[15px] leading-relaxed text-[#E5DFD0] max-w-prose">{r.advice}</p>
              </li>
            ))}
          </ul>
        </Section>
      )}
      {reading.timeUnknown && <Note>Doğum saatin bilinmediği için evler, yükselen ve doğumdaki Ay kullanılmadı. Saatini eklersen yorum daha kişisel olur.</Note>}
      <AskRow question={question} disabled={actions.isThinking} onAsk={() => actions.onAsk(question, describePeriodForAi(reading), 'future')} />
      <div className="flex flex-wrap gap-2.5">
        <ShareButton onClick={() => actions.onShare({ kind: 'analysis', kicker: `${name} · ${reading.range}`, headline: reading.headline, body: `${reading.advice} ${reading.plain}`, sigil: dossier })} />
      </div>
      <GoOn
        items={[
          kind === 'week'
            ? { label: 'Bu ayın geneli', onClick: () => actions.onOpenModule('month') }
            : { label: 'Yılın geneli', onClick: () => actions.onOpenModule('year') },
          { label: 'Uygun gün seç', onClick: () => actions.onOpenModule('days') },
        ]}
      />
    </article>
  );
};
