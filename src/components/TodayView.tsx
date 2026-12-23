import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, X } from 'lucide-react';
import { FortuneDossier } from '../types';
import { ArchiveRecord, OWN_LABELS, listToldFacts } from '../services/archiveMemoryService';
import { ChartSurprise, describeRarity } from '../services/chartSurpriseEngine';
import { DailyCard } from '../services/dailyCardService';
import { DailyPulse, DayTone } from '../services/dailyPulseEngine';
import { CardReading, DayReading } from '../services/dayReadingService';
import { playAstrolabeTick } from '../services/ambientAudioService';
import { hapticTick } from '../services/hapticService';
import { ChartSigil } from './ChartSigil';
import { DailyCardRitual, LocalNotice, ReadingSkeleton } from './DailyCardRitual';

/** Colour of the element most of the person's planets stand in; the whole screen takes it on. */
const ELEMENT_ACCENT: Record<string, string> = {
  Ateş: '#FFB27A',
  Toprak: '#BFD98F',
  Hava: '#9AD5F0',
  Su: '#B3B4FF',
};

export function accentForChart(dossier: FortuneDossier): string {
  const weights: Record<string, number> = {};
  for (const p of dossier.westernChart.planets) {
    const weight = p.id === 'sun' || p.id === 'moon' ? 2 : ['mercury', 'venus', 'mars'].includes(p.id) ? 1 : 0;
    if (dossier.isTimeApproximate && p.id === 'moon') continue;
    weights[p.tropicalSign.element] = (weights[p.tropicalSign.element] ?? 0) + weight;
  }
  const strongest = Object.entries(weights).sort((a, b) => b[1] - a[1])[0]?.[0];
  return ELEMENT_ACCENT[strongest] ?? '#F2D680';
}

export interface TodayViewProps {
  dossier: FortuneDossier;
  pulse: DailyPulse;
  surprises: ChartSurprise[];
  surpriseIndex: number;
  reading: DayReading | null;
  isReadingLoading: boolean;
  onRetryReading: () => void;
  card: DailyCard | null;
  cardReading: CardReading | null;
  isCardLoading: boolean;
  onDrawCard: () => void;
  onRetryCard: () => void;
  records: ArchiveRecord[];
  onForgetFact: (fact: string) => void;
  onAsk: (question: string) => void;
  onOpenChat: () => void;
}

const TONE: Record<DayTone, { label: string; color: string; height: string }> = {
  open: { label: 'Açık', color: '#6EE7B7', height: '100%' },
  mixed: { label: 'Karışık', color: '#F2D680', height: '66%' },
  quiet: { label: 'Sakin', color: '#9AA2A5', height: '48%' },
  tense: { label: 'Zorlu', color: '#FB7185', height: '34%' },
};

/** Rises into place the first time it is scrolled to. */
const Rise: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => {
  const still = useReducedMotion();
  return (
    <motion.section
      initial={still ? false : { opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -60px 0px' }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.section>
  );
};

const Title: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h2 className="font-retro text-[22px] leading-snug font-semibold text-[#F4EFE0]">{children}</h2>
);

const Basis: React.FC<{ lines: string[]; label?: string }> = ({ lines, label = 'Nereden biliyorum?' }) => (
  <details className="text-[13px] text-[#9AA2A5]">
    <summary className="inline-flex min-h-11 items-center cursor-pointer font-semibold text-[var(--accent)]">
      {label}
    </summary>
    <ul className="space-y-1.5 leading-relaxed">
      {lines.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  </details>
);

export const TodayView: React.FC<TodayViewProps> = ({
  dossier,
  pulse,
  surprises,
  surpriseIndex,
  reading,
  isReadingLoading,
  onRetryReading,
  card,
  cardReading,
  isCardLoading,
  onDrawCard,
  onRetryCard,
  records,
  onForgetFact,
  onAsk,
  onOpenChat,
}) => {
  const still = useReducedMotion();
  const [dayIndex, setDayIndex] = useState(0);
  const surprise = surprises[surpriseIndex] ?? surprises[0];
  const others = surprises.filter((s) => s !== surprise);
  const told = useMemo(() => listToldFacts(records), [records]);
  const lastTalk = records.find((r) => !OWN_LABELS.includes(r.question));
  const day = pulse.week[dayIndex];
  const numbers = dossier.numerology.numbers;
  const today = new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className="lg:grid lg:grid-cols-12 lg:gap-10 px-5 sm:px-2 pt-5 pb-12">
      <header className="lg:col-span-5 lg:sticky lg:top-20 lg:self-start space-y-5">
        <p className="text-sm text-[#B9B2A0]">
          {dossier.personName} · {today}
        </p>
        <ChartSigil
          key={`${dossier.personName}-${surprise.key}`}
          dossier={dossier}
          highlight={surprise.planetIds}
          className="w-[min(78vw,340px)] mx-auto"
        />
        <h1 className="font-retro text-[32px] sm:text-[38px] leading-[1.14] font-semibold text-[#FFF8E3]">
          {surprise.headline.split(' ').map((word, i) => (
            <motion.span
              key={`${surprise.key}-${i}`}
              className="inline-block mr-[0.26em]"
              initial={still ? false : { opacity: 0, y: 18, filter: 'blur(8px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ delay: 0.5 + i * 0.09, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            >
              {word}
            </motion.span>
          ))}
        </h1>
        <p className="text-base leading-[1.7] text-[#EDE7D8] max-w-prose">{surprise.story}</p>
        {surprise.percent !== undefined && surprise.percent <= 20 && (
          <p className="text-sm font-semibold text-[var(--accent)]">
            Bu durumun sıklığı {describeRarity(surprise.percent)}.
          </p>
        )}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <Basis
            lines={[
              surprise.basis,
              ...(surprise.percent === undefined
                ? []
                : ['Sıklık, aynı hesapla çıkarılmış 6.000 rastgele doğum haritasında sayıldı.']),
            ]}
          />
        </div>
      </header>

      <div className="lg:col-span-7 mt-10 lg:mt-0 space-y-14">
        <Rise className="space-y-5">
          <div className="flex items-baseline justify-between gap-3">
            <Title>Bugün</Title>
            <span className="text-sm font-semibold" style={{ color: TONE[pulse.today.tone].color }}>
              {TONE[pulse.today.tone].label} bir gün
            </span>
          </div>
          {reading ? (
            <div className="space-y-5" aria-live="polite">
              {/* The device's own text would only repeat the lines above and below. */}
              {!reading.isLocal &&
                [reading.opening, reading.today].map((text) => (
                  <p key={text} className="text-base leading-[1.72] text-[#EDE7D8] max-w-prose">
                    {text}
                  </p>
                ))}
              <dl className="grid sm:grid-cols-2 gap-px rounded-2xl overflow-hidden bg-[#D4AF37]/16">
                <div className="bg-[#0A1316] p-4 space-y-1">
                  <dt className="text-[13px] font-semibold text-[#6EE7B7]">İşine yarar</dt>
                  <dd className="text-[15px] leading-relaxed text-[#E5DFD0]">{reading.open}</dd>
                </div>
                <div className="bg-[#120E14] p-4 space-y-1">
                  <dt className="text-[13px] font-semibold text-[#FDA4AF]">Uzak dur</dt>
                  <dd className="text-[15px] leading-relaxed text-[#E5DFD0]">{reading.careful}</dd>
                </div>
              </dl>
              {reading.isLocal && (
                <LocalNotice text={reading.notice} onRetry={onRetryReading} isLoading={isReadingLoading} />
              )}
              {reading.question && (
                <button
                  type="button"
                  onClick={() => onAsk(reading.question)}
                  className="group w-full min-h-12 py-3 flex items-center justify-between gap-3 text-left border-y border-[#D4AF37]/25 cursor-pointer"
                >
                  <span className="font-retro italic text-lg text-[#F2D680]">{reading.question}</span>
                  <ArrowRight className="w-5 h-5 shrink-0 text-[#F2D680] transition-transform group-hover:translate-x-1" />
                </button>
              )}
            </div>
          ) : (
            <ReadingSkeleton label="Bugünün gökyüzünü haritanla karşılaştırıyorum." />
          )}
          {pulse.today.basis.length > 0 && <Basis lines={pulse.today.basis} label="Bugün neye dayanıyor?" />}
        </Rise>

        <Rise className="space-y-6">
          <Title>Günün kartı</Title>
          <DailyCardRitual
            key={dossier.personName}
            drawn={card}
            reading={cardReading}
            isLoading={isCardLoading}
            onDraw={onDrawCard}
            onRetry={onRetryCard}
          />
        </Rise>

        <Rise className="space-y-5">
          <Title>Önündeki yedi gün</Title>
          <div className="grid grid-cols-7 gap-1.5" role="group" aria-label="Günler">
            {pulse.week.map((d, i) => {
              const tone = TONE[d.tone];
              const selected = i === dayIndex;
              return (
                <button
                  key={d.date.toISOString()}
                  type="button"
                  aria-pressed={selected}
                  aria-label={`${d.date.toLocaleDateString('tr-TR', { weekday: 'long' })}, ${tone.label}`}
                  onClick={() => {
                    hapticTick();
                    playAstrolabeTick('house');
                    setDayIndex(i);
                  }}
                  className={`rounded-xl px-1 pt-2.5 pb-2 flex flex-col items-center gap-2 cursor-pointer transition-colors ${
                    selected ? 'bg-[#F4EFE0]/10' : 'hover:bg-[#F4EFE0]/5'
                  }`}
                >
                  <span className="h-20 w-full flex items-end justify-center">
                    <motion.span
                      className="block w-2.5 rounded-full"
                      style={{ background: `linear-gradient(to top, ${tone.color}22, ${tone.color})` }}
                      initial={still ? { height: tone.height } : { height: 0 }}
                      whileInView={{ height: tone.height }}
                      viewport={{ once: true }}
                      transition={{ delay: 0.15 + i * 0.07, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </span>
                  <span className={`text-[13px] font-semibold ${selected ? 'text-[#FFF8E3]' : 'text-[#B9B2A0]'}`}>
                    {d.date.toLocaleDateString('tr-TR', { weekday: 'short' })}
                  </span>
                </button>
              );
            })}
          </div>
          <motion.div
            key={dayIndex}
            initial={still ? false : { opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.35 }}
            className="min-h-40 space-y-3 text-[15px] leading-relaxed text-[#E5DFD0]"
          >
            <p>
              <span className="font-semibold text-[#FFF8E3]">
                {day.date.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}
              </span>
              <span className="font-semibold" style={{ color: TONE[day.tone].color }}>
                {' '}
                {TONE[day.tone].label}
              </span>
            </p>
            {day.open && (
              <p>
                {day.open.text} <span className="text-[13px] text-[#6EE7B7]">{day.open.when}</span>
              </p>
            )}
            {day.careful && (
              <p>
                {day.careful.text} <span className="text-[13px] text-[#FDA4AF]">{day.careful.when}</span>
              </p>
            )}
            {!day.open && !day.careful && <p>{day.headline}.</p>}
          </motion.div>
          {reading?.week && !reading.isLocal && (
            <p className="text-base leading-[1.72] text-[#EDE7D8] max-w-prose">{reading.week}</p>
          )}
        </Rise>

        <Rise className="space-y-5">
          <Title>İsminin sayısı</Title>
          <dl className="grid grid-cols-3 divide-x divide-[#D4AF37]/20 text-center">
            {[
              ['İsim', numbers.expression],
              ['Yaşam yolu', numbers.lifePath],
              ['Bugün', numbers.personalDay],
            ].map(([label, value]) => (
              <div key={label} className="flex flex-col-reverse gap-1">
                <dt className="text-[13px] text-[#B9B2A0]">{label}</dt>
                <dd className="font-retro text-[44px] leading-none font-semibold text-[var(--accent)]">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="text-base leading-[1.72] text-[#EDE7D8] max-w-prose">
            {reading?.nameLine || dossier.numerology.nameExpressionStory}
          </p>
        </Rise>

        {others.length > 0 && (
          <Rise className="space-y-2">
            <Title>Haritanda başka ne var?</Title>
            <div className="divide-y divide-[#D4AF37]/16">
              {others.map((s) => (
                <details key={s.key} className="group py-1">
                  <summary className="min-h-14 flex items-center justify-between gap-4 cursor-pointer list-none font-retro text-lg text-[#F4EFE0]">
                    {s.headline}
                    <ArrowRight className="w-4 h-4 shrink-0 text-[#F2D680] transition-transform group-open:rotate-90" />
                  </summary>
                  <div className="pb-4 space-y-2 text-[15px] leading-relaxed text-[#E5DFD0]">
                    <p>{s.story}</p>
                    <p className="text-[13px] text-[#9AA2A5]">
                      {s.basis}
                      {s.percent !== undefined && s.percent <= 20 && `. Sıklığı ${describeRarity(s.percent)}.`}
                    </p>
                  </div>
                </details>
              ))}
            </div>
          </Rise>
        )}

        {(told.length > 0 || lastTalk) && (
          <Rise className="space-y-4">
            <Title>Konuşmalarımızdan</Title>
            {told.length > 0 && (
              <ul className="flex flex-wrap gap-2">
                {told.map((fact) => (
                  <li
                    key={fact}
                    className="pl-4 rounded-full bg-[#F4EFE0]/8 text-sm text-[#EDE7D8] flex items-center"
                  >
                    {fact}
                    <button
                      type="button"
                      onClick={() => onForgetFact(fact)}
                      aria-label={`"${fact}" bilgisini unut`}
                      className="w-11 h-11 flex items-center justify-center text-[#9AA2A5] hover:text-[#FDA4AF] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {lastTalk && (
              <button
                type="button"
                onClick={onOpenChat}
                className="group w-full min-h-12 py-2 flex items-center justify-between gap-3 text-left cursor-pointer"
              >
                <span className="text-[15px] leading-relaxed text-[#E5DFD0]">
                  {lastTalk.dateLabelTr}: “{lastTalk.question.slice(0, 110)}”
                </span>
                <span className="shrink-0 text-sm font-semibold text-[#F2D680]">Devam et</span>
              </button>
            )}
          </Rise>
        )}
      </div>
    </div>
  );
};
