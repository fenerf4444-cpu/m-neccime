import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Pencil, X } from 'lucide-react';
import type { BirthInput, FortuneDossier } from '../types';
import type { PredictionReminder } from '../services/predictionReminderService';
import { ArchiveRecord, OWN_LABELS, isDream } from '../services/archiveMemoryService';
import {
  LifeProfile,
  LifeQuestion,
  countAnswersToday,
  listKnownFacts,
  readInterests,
} from '../services/lifeProfileService';
import { ChartSurprise, describeRarity } from '../services/chartSurpriseEngine';
import { DailyCard } from '../services/dailyCardService';
import type { ShareCardPayload } from '../services/shareCardGenerator';
import { getTarotCardImageUrl } from '../services/tarotEngine';
import { strongestElement } from '../services/chartElement';
import { type DailyOpening, OPENING_SCOPE } from '../services/dailyOpening';
import { DailyPulse, linkCardToDay } from '../services/dailyPulseEngine';
import { moonLight } from '../services/moonPhase';
import type { DecisionResult, DecisionTopic } from '../services/decisionEngine';
import { LoggedPrediction, duePredictions } from '../services/predictionLogService';
import { CardReading, DayReading, DecisionAnswer } from '../services/dayReadingService';
import { playAstrolabeTick } from '../services/ambientAudioService';
import { hapticTick } from '../services/hapticService';
import { AskAboutYou } from './AskAboutYou';
import { AskFirst } from './AskFirst';
import { ChartSigil } from './ChartSigil';
import { DailyNotesCard } from './DailyNotesCard';
import { DailyCardRitual, LocalNotice } from './DailyCardRitual';
import { MoonDisc } from './MoonDisc';
import { DAY_TONE, WeekSky, nightPhase } from './WeekSky';
import { ExpectationList, MarkPrediction, OutcomeButtons } from './ExpectationList';

/** Colour of the element most of the person's planets stand in; the whole screen takes it on. */
const ELEMENT_ACCENT: Record<string, string> = {
  Ateş: '#FFB27A',
  Toprak: '#BFD98F',
  Hava: '#9AD5F0',
  Su: '#B3B4FF',
};

export function accentForChart(dossier: FortuneDossier): string {
  return ELEMENT_ACCENT[strongestElement(dossier)] ?? '#F2D680';
}

export interface TodayViewProps {
  dossier: FortuneDossier;
  /** Only while the open chart is a saved one. */
  onFixName?: () => void;
  pulse: DailyPulse;
  surprises: ChartSurprise[];
  /** The greeting of this day; it changes every day. */
  opening: DailyOpening | null;
  reading: DayReading | null;
  isReadingLoading: boolean;
  onRetryReading: () => void;
  card: DailyCard | null;
  cardReading: CardReading | null;
  isCardLoading: boolean;
  onDrawCard: () => void;
  onRetryCard: () => void;
  log: LoggedPrediction[];
  onMark: MarkPrediction;
  onExplain: (question: string, result: DecisionResult) => Promise<DecisionAnswer | null>;
  life: LifeProfile;
  nextQuestion: () => LifeQuestion | null;
  onAnswerLife: (question: LifeQuestion, answer: string) => void;
  onSkipLife: (question: LifeQuestion) => void;
  /** The person told something new since the reading was written. */
  isReadingOutdated: boolean;
  onRenewReading: () => void;
  input: BirthInput;
  reminders: PredictionReminder[];
  records: ArchiveRecord[];
  onForgetFact: (fact: string) => void;
  onAsk: (question: string) => void;
  onOpenChat: () => void;
  onOpenDays: (topic: DecisionTopic) => void;
  onShare: (payload: ShareCardPayload) => void;
}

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

/** Getting to know someone takes days; a long form would only be closed. */
const QUESTIONS_PER_DAY = 4;

export const TodayView: React.FC<TodayViewProps> = ({
  dossier,
  onFixName,
  pulse,
  surprises,
  opening,
  reading,
  isReadingLoading,
  onRetryReading,
  card,
  cardReading,
  isCardLoading,
  onDrawCard,
  onRetryCard,
  log,
  onMark,
  onExplain,
  life,
  nextQuestion,
  onAnswerLife,
  onSkipLife,
  isReadingOutdated,
  onRenewReading,
  input,
  reminders,
  records,
  onForgetFact,
  onAsk,
  onOpenChat,
  onOpenDays,
  onShare,
}) => {
  const still = useReducedMotion();
  const [dayIndex, setDayIndex] = useState(0);
  const told = useMemo(() => listKnownFacts(life, records), [life, records]);
  const interest = useMemo(() => readInterests(records)[0], [records]);
  const answeredToday = countAnswersToday(life);
  const lifeQuestion = answeredToday < QUESTIONS_PER_DAY ? nextQuestion() : null;
  const lastTalk = records.find((r) => !isDream(r) && !OWN_LABELS.includes(r.question));
  const day = pulse.week[dayIndex];
  const phase = nightPhase(day.date);
  const luck = useMemo(() => card && linkCardToDay(card, dossier).luck, [card, dossier]);
  // Marking one must not make the row vanish under the finger, so the list is kept as it opened.
  const [earlierIds] = useState(() => {
    const midnight = new Date().setHours(0, 0, 0, 0);
    return duePredictions(log.filter((p) => p.end < midnight)).map((p) => p.id);
  });
  const earlier = log.filter((p) => earlierIds.includes(p.id));
  const marked = log.filter((p) => p.result);
  const hits = marked.filter((p) => p.result === 'yes').length;
  const numbers = dossier.numerology.numbers;
  const today = new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className="lg:grid lg:grid-cols-12 lg:gap-10 px-5 sm:px-2 pt-5 pb-12">
      <header className="lg:col-span-5 lg:sticky lg:top-20 lg:self-start space-y-5">
        <p className="text-sm text-[#B9B2A0]">
          {onFixName ? (
            <button
              type="button"
              onClick={onFixName}
              aria-label={`${dossier.personName}, adı düzelt`}
              className="inline-flex items-center gap-1.5 min-h-11 -my-3 font-semibold text-[#F4EFE0] cursor-pointer"
            >
              {dossier.personName} <Pencil className="w-3.5 h-3.5 text-[#F2D680]" />
            </button>
          ) : (
            dossier.personName
          )}{' '}
          · {today}
        </p>
        <ChartSigil
          key={`${dossier.personName}-${opening?.headline}`}
          dossier={dossier}
          highlight={opening?.planetIds}
          className="w-[min(78vw,340px)] mx-auto"
        />
        {opening && (
          <>
            <div className="space-y-2">
              <p className="text-sm font-semibold text-[var(--accent)]">{OPENING_SCOPE[opening.scope]}</p>
              <h1 className="font-retro text-[32px] sm:text-[38px] leading-[1.14] font-semibold text-[#FFF8E3]">
                {opening.headline.split(' ').map((word, i) => (
                  <motion.span
                    key={`${opening.headline}-${i}`}
                    className="inline-block mr-[0.26em]"
                    initial={still ? false : { opacity: 0, y: 18, filter: 'blur(8px)' }}
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    transition={{ delay: 0.5 + i * 0.09, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {word}
                  </motion.span>
                ))}
              </h1>
            </div>
            <p className="text-base leading-[1.7] text-[#EDE7D8] max-w-prose">{opening.story}</p>
            <Basis lines={[opening.basis]} />
          </>
        )}
      </header>

      <div className="lg:col-span-7 mt-10 lg:mt-0 space-y-14">
        {(earlier.length > 0 || marked.length >= 3) && (
          <Rise className="space-y-4">
            {earlier.length > 0 && <Title>Bunlar oldu mu?</Title>}
            {earlier.map((p) => (
              <div key={p.id} className="space-y-2">
                <p className="text-[15px] leading-relaxed text-[#E5DFD0]">
                  <span className="text-[13px] text-[#9AA2A5]">
                    {new Date(p.end - 1).toLocaleDateString('tr-TR', { weekday: 'long' })}, {p.area}
                  </span>
                  <br />
                  {p.text}
                </p>
                <OutcomeButtons entry={p} onMark={onMark} />
              </div>
            ))}
            {marked.length >= 3 && (
              <p className="text-sm font-semibold text-[var(--accent)]">
                İşaretlediğin {marked.length} tahminden {hits} tanesi oldu.
              </p>
            )}
          </Rise>
        )}

        <Rise className="space-y-6">
          <div className="space-y-1">
            <Title>Bugün seni neler bekliyor?</Title>
            <p className="text-sm font-semibold" style={{ color: DAY_TONE[pulse.today.tone].ink }}>
              {DAY_TONE[pulse.today.tone].label} bir gün
            </p>
          </div>
          {/* The device's own opening would only repeat the header. */}
          {reading && !reading.isLocal && (
            <p className="text-base leading-[1.72] text-[#EDE7D8] max-w-prose">{reading.opening}</p>
          )}
          <ExpectationList
            events={reading?.today ?? pulse.todayEvents}
            isLoading={!reading}
            log={log}
            onMark={onMark}
          />
          {reading ? (
            <div className="space-y-5" aria-live="polite">
              <dl className="grid sm:auto-cols-fr sm:grid-flow-col gap-px rounded-2xl overflow-hidden bg-[#D4AF37]/16">
                <div className="bg-[#0A1316] p-4 space-y-1">
                  <dt className="text-[13px] font-semibold text-[#7FD6CB]">Bugün yap</dt>
                  <dd className="text-[15px] leading-relaxed text-[#E5DFD0]">{reading.open}</dd>
                </div>
                {reading.careful && (
                <div className="bg-[#120E14] p-4 space-y-1">
                  <dt className="text-[13px] font-semibold text-[#F0B088]">Bugün yapma</dt>
                  <dd className="text-[15px] leading-relaxed text-[#E5DFD0]">{reading.careful}</dd>
                </div>
                )}
              </dl>
              {reading.isLocal && (
                <LocalNotice text={reading.notice} onRetry={onRetryReading} isLoading={isReadingLoading} />
              )}
              {reading.question && (
                <button
                  type="button"
                  onClick={() => onAsk(reading.question)}
                  className="group w-full min-h-11 py-2 flex items-center justify-between gap-3 text-left border-y border-[#D4AF37]/25 cursor-pointer"
                >
                  <span className="font-retro text-[15px] text-[#F2D680]">{reading.question}</span>
                  <ArrowRight className="w-4 h-4 shrink-0 text-[#F2D680] transition-transform group-hover:translate-x-1" />
                </button>
              )}
            </div>
          ) : (
            <p role="status" className="text-sm text-[#B9B2A0]">
              Bugünün gökyüzünü haritanla karşılaştırıyorum.
            </p>
          )}
          <Basis lines={(reading?.today ?? pulse.todayEvents).map((e) => e.basis)} label="Bugün neye dayanıyor?" />
        </Rise>

        {(lifeQuestion || isReadingOutdated) && (
          <Rise className="space-y-4">
            <Title>Seni biraz tanıyayım</Title>
            {isReadingOutdated && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[15px] leading-relaxed text-[#EDE7D8]">
                  {reading?.notice
                    ? `${reading.notice} Eski yorumun duruyor.`
                    : 'Not aldım. Artık yorumlarında bunu hesaba katıyorum.'}
                </p>
                <button
                  type="button"
                  disabled={isReadingLoading}
                  onClick={onRenewReading}
                  className="min-h-11 px-5 rounded-full bg-[#D4AF37] text-sm font-bold text-[#060A0E] cursor-pointer disabled:opacity-60"
                >
                  {isReadingLoading ? 'Yeniden okuyorum' : 'Bugünü buna göre oku'}
                </button>
              </div>
            )}
            {lifeQuestion && (
              <AskAboutYou key={lifeQuestion.id} question={lifeQuestion} onAnswer={onAnswerLife} onSkip={onSkipLife} />
            )}
          </Rise>
        )}

        <DailyNotesCard input={input} reminders={reminders} isOffer />

        <Rise className="space-y-5">
          <div className="space-y-1">
            <Title>Önce bana sor</Title>
            <p className="text-[15px] leading-relaxed text-[#B9B2A0]">
              Bir şey yapmadan önce yaz, bugün uygun mu söyleyeyim.
            </p>
          </div>
          <AskFirst key={dossier.personName} dossier={dossier} onExplain={onExplain} onAsk={onAsk} onOpenDays={onOpenDays} />
        </Rise>

        <Rise className="space-y-6">
          <Title>Günün şanslı kartı</Title>
          <DailyCardRitual
            key={dossier.personName}
            drawn={card}
            reading={cardReading}
            isLoading={isCardLoading}
            luck={luck}
            onDraw={onDrawCard}
            onRetry={onRetryCard}
            onShare={() =>
              card &&
              onShare({
                kind: 'daily_card',
                kicker: 'Bugünün kartı',
                headline: `${card.card.nameTr}${card.isReversed ? ' (ters)' : ''}`,
                body: cardReading?.doToday || (card.isReversed ? card.card.reversedMeaning : card.card.uprightMeaning),
                scene: { type: 'card', image: getTarotCardImageUrl(card.card), isReversed: card.isReversed },
              })
            }
          />
        </Rise>

        <Rise className="space-y-5">
          <Title>Bu hafta seni neler bekliyor?</Title>
          <ExpectationList
            events={reading?.week ?? pulse.weekEvents}
            isLoading={!reading}
            log={log}
            onMark={onMark}
          />
          <h3 className="pt-2 text-sm font-semibold text-[#B9B2A0]">Gün gün bak</h3>
          <WeekSky week={pulse.week} selected={dayIndex} onSelect={setDayIndex} />
          <motion.div
            key={dayIndex}
            initial={still ? false : { opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.35 }}
            className="min-h-40 space-y-3 text-[15px] leading-relaxed text-[#E5DFD0]"
          >
            <div className="flex items-center gap-4">
              <MoonDisc phase={phase} large className="w-22 h-22 -ml-1 shrink-0" />
              <p>
                <span className="block font-retro text-xl leading-snug font-semibold text-[#FFF8E3]">
                  {day.date.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}
                </span>
                <span className="block font-semibold" style={{ color: DAY_TONE[day.tone].ink }}>
                  {DAY_TONE[day.tone].label} bir gün
                </span>
                <span className="block text-sm text-[#B9B2A0]">
                  Ay %{Math.round(moonLight(phase) * 100)} aydınlık, {phase < 0.5 ? 'büyüyor' : 'küçülüyor'}
                </span>
              </p>
            </div>
            {day.open && (
              <p>
                {day.open.text} <span className="text-[13px] text-[#7FD6CB]">{day.open.when}</span>
              </p>
            )}
            {day.careful && (
              <p>
                {day.careful.text} <span className="text-[13px] text-[#F0B088]">{day.careful.when}</span>
              </p>
            )}
            {!day.open && !day.careful && <p>{day.headline}.</p>}
          </motion.div>
        </Rise>

        <Rise className="space-y-5">
          <Title>{numbers.expression === null ? 'Sayıların' : 'İsminin sayısı'}</Title>
          <dl className="grid grid-flow-col auto-cols-fr divide-x divide-[#D4AF37]/20 text-center">
            {[
              ['İsim', numbers.expression],
              ['Yaşam yolu', numbers.lifePath],
              ['Bugün', numbers.personalDay],
            ].filter(([, value]) => value !== null).map(([label, value]) => (
              <div key={label} className="flex flex-col-reverse gap-1">
                <dt className="text-[13px] text-[#B9B2A0]">{label}</dt>
                <dd className="font-retro text-[44px] leading-none font-semibold text-[var(--accent)]">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="text-base leading-[1.72] text-[#EDE7D8] max-w-prose">
            {reading?.nameLine || dossier.numerology.nameExpressionStory || dossier.numerology.personalDayStory}
          </p>
        </Rise>

        {surprises.length > 0 && (
          <Rise className="space-y-2">
            <Title>Haritanda ne var?</Title>
            <div className="divide-y divide-[#D4AF37]/16">
              {surprises.map((s) => (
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
            <Title>Senin hakkında bildiklerim</Title>
            {interest && interest.count > 1 && (
              <p className="text-[15px] leading-relaxed text-[#E5DFD0]">
                Bana en çok bunu sordun: {interest.label} ({interest.count} soru).
              </p>
            )}
            {told.length > 0 && (
              <p className="text-[13px] text-[#9AA2A5]">
                Yorumlarımı bunlara göre yazıyorum. Yanlış ya da eskiyse çarpıya dokun, unutayım.
              </p>
            )}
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
                      className="w-11 h-11 flex items-center justify-center text-[#9AA2A5] hover:text-[#F0B088] cursor-pointer"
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
