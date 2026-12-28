import React, { useEffect, useRef, useState } from 'react';
import { type Coin, type IChingReading, LINE_OF_SUM, LINE_PLACES, type Throw, readCast, throwCoins } from '../../services/iChingEngine';
import { redirectFor } from '../../services/decisionEngine';
import { readTrigrams } from '../../services/systemInsightEngine';
import { playCoinDrop, playOrbChime } from '../../services/ambientAudioService';
import { hapticFlip, hapticSelect } from '../../services/hapticService';
import { FIELD, Facts, PRIMARY, Section } from '../ReadingParts';
import { HexagramFigure } from '../SystemDiagrams';
import { Stage } from './Stage';

/**
 * A Kaiyuan Tongbao, the Tang coin with the square hole. The inscribed side reads top, bottom, right,
 * left; the back is plain but for the crescent many of them carry.
 */
const RING = 'M50 2a48 48 0 1 0 0 96a48 48 0 1 0 0-96ZM39 39h22v22H39Z';
const LAYERS = [-3, -2, -1, 0, 1, 2, 3];

const CoinFace: React.FC<{ side: Coin }> = ({ side }) => (
  <svg viewBox="0 0 100 100" aria-hidden="true" className="absolute inset-0 w-full h-full [backface-visibility:hidden]" style={{ transform: side === 2 ? 'translateZ(4px)' : 'rotateX(180deg) translateZ(4px)' }}>
    <path d={RING} fill="url(#coin-metal)" fillRule="evenodd" />
    <circle cx="50" cy="50" r="44" fill="none" stroke="#5E3F0C" strokeOpacity="0.6" strokeWidth="1.6" />
    <circle cx="50" cy="50" r="46.4" fill="none" stroke="#FFF1C2" strokeOpacity="0.75" strokeWidth="1.4" />
    <rect x="36" y="36" width="28" height="28" fill="none" stroke="#5E3F0C" strokeOpacity="0.65" strokeWidth="1.6" />
    <rect x="37.6" y="37.6" width="24.8" height="24.8" fill="none" stroke="#FFF1C2" strokeOpacity="0.7" strokeWidth="1.2" />
    {side === 2 ? (
      <g lang="zh" fontSize="21" fontWeight="700" fill="#4A3008" textAnchor="middle" dominantBaseline="central" fontFamily="'Songti SC', 'Noto Serif CJK SC', 'Noto Serif SC', SimSun, serif">
        <text x="50" y="21.5">開</text>
        <text x="50" y="79">元</text>
        <text x="79" y="50.5">通</text>
        <text x="21" y="50.5">寶</text>
      </g>
    ) : (
      <path d="M35 21q15 13 30 0q-15 6-30 0Z" fill="#4A3008" fillOpacity="0.85" />
    )}
  </svg>
);

const CoinPiece: React.FC<{ value: Coin; index: number; flying: boolean }> = ({ value, index, flying }) => {
  const vars = {
    '--end': value === 2 ? '0deg' : '180deg',
    '--start': `${(value === 2 ? 0 : 180) - 360 * (4 + index)}deg`,
    '--tilt': `${[-9, 6, 13][index]}deg`,
    '--late': `${index * 75}ms`,
  } as React.CSSProperties;
  return (
    <div className="relative w-22" style={vars}>
      <div className={`coin-shadow absolute inset-x-1 -bottom-3 h-5 rounded-[50%] bg-black/70 blur-md opacity-55 ${flying ? 'is-flying' : ''}`} />
      <div className={`coin-flight relative aspect-square [perspective:700px] ${flying ? 'is-flying' : ''}`}>
        <div className="coin absolute inset-0">
          {LAYERS.map((z) => (
            <svg key={z} viewBox="0 0 100 100" aria-hidden="true" className="absolute inset-0 w-full h-full" style={{ transform: `translateZ(${z}px)` }}>
              <path d={RING} fill="#7A5313" fillRule="evenodd" />
            </svg>
          ))}
          <CoinFace side={2} />
          <CoinFace side={3} />
        </div>
      </div>
    </div>
  );
};

const FLIGHT_MS = 1380;
const sideName = (c: Coin, i: number) => (c === 2 ? (i ? 'yazı' : 'Yazı') : i ? 'tura' : 'Tura');
const isStill = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const ORDINAL = ['İlk', 'İkinci', 'Üçüncü', 'Dördüncü', 'Beşinci', 'Son'];

export const CoinOracle: React.FC<{
  cast: IChingReading | null;
  onCast: (cast: IChingReading | null) => void;
  isThinking: boolean;
  onInterpret: (cast: IChingReading) => void;
}> = ({ cast, onCast, isThinking, onInterpret }) => {
  const [question, setQuestion] = useState(cast?.question ?? '');
  const [redirect, setRedirect] = useState<string | null>(null);
  /** Null until the question is accepted; then the throws that have landed. */
  const [throws, setThrows] = useState<Throw[] | null>(null);
  const [inAir, setInAir] = useState<Throw | null>(null);
  const [auto, setAuto] = useState(false);
  /** Runs while the coins are in the air. */
  const flight = useRef<number | undefined>(undefined);
  const table = useRef<HTMLDivElement>(null);
  const answer = useRef<HTMLDivElement>(null);
  useEffect(() => () => window.clearTimeout(flight.current), []);

  const landed = throws?.length ?? 0;
  const coins = inAir ?? throws?.at(-1) ?? ([2, 3, 2] as Throw);
  const last = !inAir && landed > 0 ? throws![landed - 1] : null;
  const sum = last && last[0] + last[1] + last[2];

  const ask = (e: React.FormEvent) => {
    e.preventDefault();
    const text = question.trim();
    if (!text) return;
    hapticSelect();
    // Health, danger, law and bets are not for a coin toss.
    const refusal = redirectFor(text);
    setRedirect(refusal);
    onCast(null);
    setAuto(false);
    setThrows(refusal ? null : []);
    (document.activeElement as HTMLElement | null)?.blur();
    if (!refusal) window.setTimeout(() => table.current?.scrollIntoView({ behavior: isStill() ? 'auto' : 'smooth', block: 'center' }), 60);
  };

  const toss = () => {
    if (inAir || !throws || landed >= 6) return;
    const next = throwCoins();
    hapticFlip();
    setInAir(next);
    flight.current = window.setTimeout(() => {
      playCoinDrop();
      hapticSelect();
      setInAir(null);
      setThrows([...throws, next]);
    }, isStill() ? 150 : FLIGHT_MS);
  };

  // After the sixth line the answer opens by itself; with `auto` the remaining throws follow one another.
  useEffect(() => {
    if (!throws || inAir) return;
    let next: number | undefined;
    if (landed === 6) {
      next = window.setTimeout(() => {
        playOrbChime();
        onCast(readCast(question.trim(), throws));
        setThrows(null);
        window.setTimeout(() => answer.current?.scrollIntoView({ block: 'start', behavior: 'instant' }), 0);
      }, 1500);
    } else if (auto) next = window.setTimeout(toss, landed === 0 ? 0 : 420);
    return () => window.clearTimeout(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [throws, inAir, auto]);

  const restart = () => {
    onCast(null);
    setThrows(null);
    setQuestion('');
  };

  const halves = cast && readTrigrams(cast.tosses);
  const { focus } = cast ?? {};
  const place = focus?.line ? LINE_PLACES[focus.line - 1] : null;
  const futureTosses = cast?.tosses.map((t) => (t === 6 ? 7 : t === 9 ? 8 : t));

  return (
    <>
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <defs>
          <linearGradient id="coin-metal" x1="0.1" y1="0" x2="0.9" y2="1">
            <stop offset="0%" stopColor="#F9E2A0" />
            <stop offset="38%" stopColor="#D9A93F" />
            <stop offset="70%" stopColor="#A87420" />
            <stop offset="100%" stopColor="#E3BC5C" />
          </linearGradient>
        </defs>
      </svg>

      {!throws && !cast && (
        <form onSubmit={ask} className="space-y-3">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            maxLength={200}
            aria-label="Aklındaki soru"
            placeholder="Bu teklifi kabul edeyim mi?"
            className={FIELD}
          />
          <button type="submit" disabled={!question.trim()} className={PRIMARY}>Paraları elime al</button>
          <p className="text-[15px] leading-relaxed text-[#B9B2A0] max-w-prose">Üç parayı altı kez atacaksın. Her atış bir çizgi olur, çizgiler alttan yukarı dizilir.</p>
        </form>
      )}
      {redirect && !throws && <p aria-live="polite" className="text-base leading-[1.7] text-[#EDE7D8] max-w-prose">{redirect}</p>}

      {throws && (
        <div ref={table} className="space-y-6">
          <p className="font-retro text-[19px] leading-snug text-center text-[#F4EFE0]">“{question.trim()}”</p>
          <div className="relative rounded-[28px] overflow-hidden bg-[radial-gradient(ellipse_at_50%_78%,#4A1D1F_0%,#2A1015_46%,#0C0A0E_100%)] shadow-[inset_0_0_0_1px_rgba(212,175,55,0.28)]">
            <button type="button" onClick={toss} disabled={Boolean(inAir) || auto || landed === 6} aria-label={`${landed + 1}. atış, paraları at`} className="w-full pt-36 pb-10 px-4 flex justify-center gap-4 cursor-pointer disabled:cursor-default">
              {coins.map((value, i) => <CoinPiece key={`${inAir ? landed + 1 : landed}-${i}`} value={value} index={i} flying={Boolean(inAir)} />)}
            </button>
          </div>
          <p aria-live="polite" className="min-h-12 text-center text-[15px] leading-relaxed text-[#E5DFD0]">
            {inAir ? 'Paralar havada' : last && sum ? (
              <>
                {last.map(sideName).join(', ')}: toplam {sum}.
                <span className={`block font-semibold ${LINE_OF_SUM[sum].changes ? 'text-[var(--accent)]' : 'text-[#FFF8E3]'}`}>
                  {ORDINAL[landed - 1]} çizgin {LINE_OF_SUM[sum].name}
                </span>
              </>
            ) : 'Sorunu aklında tut, hazır olunca paralara dokun.'}
          </p>
          <div className="flex items-center justify-center gap-7">
            <HexagramFigure tosses={throws.map((t) => t[0] + t[1] + t[2])} slots className="w-28 shrink-0" />
            <div className="flex flex-col items-start gap-1">
              <button type="button" onClick={toss} disabled={Boolean(inAir) || auto || landed === 6} className={PRIMARY}>
                {landed === 6 ? 'Cevap açılıyor' : `${landed + 1}. atışı yap`}
              </button>
              {landed < 6 && (
                <button type="button" onClick={() => setAuto(true)} disabled={auto} className="min-h-11 px-2 text-[15px] font-semibold text-[#F2D680] cursor-pointer disabled:opacity-45">
                  Kalanını art arda at
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {cast && halves && focus && (
        <div ref={answer} aria-live="polite" className="space-y-10 scroll-mt-20">
          <Stage className="space-y-6">
            <p className="text-center text-[15px] text-[#B9B2A0]">“{cast.question}”</p>
            <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-3 max-w-md mx-auto">
              <figure className={`space-y-3 ${cast.future ? '' : 'col-span-3'}`}>
                <HexagramFigure tosses={cast.tosses} className="w-28 mx-auto" />
                <figcaption className="text-center">
                  <span className="block text-[13px] text-[#9AA2A5]">Şimdi</span>
                  <span className="block font-retro text-[19px] leading-snug font-semibold text-[#FFF8E3]">{cast.primary.number}. {cast.primary.nameTr}</span>
                </figcaption>
              </figure>
              {cast.future && futureTosses && (
                <>
                  <svg viewBox="0 0 30 20" className="w-8 mt-12" aria-hidden="true"><path d="M2 10H25M18 3l8 7-8 7" pathLength="1" className="fx-draw" style={{ '--wait': '900ms' } as React.CSSProperties} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  <figure className="space-y-3 fx-rise" style={{ '--wait': '1200ms' } as React.CSSProperties}>
                    <HexagramFigure tosses={futureTosses} marked={cast.changingLineNumbers} className="w-28 mx-auto" />
                    <figcaption className="text-center">
                      <span className="block text-[13px] text-[#9AA2A5]">Gittiği yer</span>
                      <span className="block font-retro text-[19px] leading-snug font-semibold text-[#FFF8E3]">{cast.future.number}. {cast.future.nameTr}</span>
                    </figcaption>
                  </figure>
                </>
              )}
            </div>
          </Stage>
          <Section title="Cevabın">
            <p className="font-retro text-[22px] leading-snug text-[#FFF8E3]">
              {focus.lead === 'future' && cast.future ? cast.future.bluntVerdict : cast.primary.bluntVerdict}
            </p>
            <Facts
              items={[
                { term: 'Yap', text: focus.lead === 'future' && cast.future ? cast.future.actionRule : cast.primary.actionRule, color: '#7FD6CB' },
                { term: 'Dikkat et', text: focus.lead === 'future' && cast.future ? cast.future.watchOut : cast.primary.watchOut, color: '#F0B088' },
                ...(cast.future
                  ? [focus.lead === 'future'
                      ? { term: 'Geride kalan', value: cast.primary.nameTr, text: cast.primary.bluntVerdict }
                      : { term: 'Neye dönüşüyor?', value: cast.future.nameTr, text: `${cast.future.bluntVerdict} ${cast.future.actionRule}` }]
                  : []),
                ...(place && focus.line ? [{ term: 'Bakacağın çizgi', value: `${focus.line}. çizgi, ${place.name.toLocaleLowerCase('tr-TR')}`, text: place.text }] : []),
                { term: 'Neden bu cevap?', text: focus.text },
                {
                  term: 'İçinde ve dışında', value: `${halves.lower.name}, ${halves.upper.name}`,
                  text: `Alt yarı senin içindeki: ${halves.lower.meaning}. Üst yarı dışarıda karşılaştığın: ${halves.upper.meaning}.`,
                },
              ]}
            />
          </Section>
          <div className="flex flex-wrap gap-3">
            <button type="button" disabled={isThinking} onClick={() => onInterpret(cast)} className={PRIMARY}>Haritamla birlikte yorumla</button>
            <button type="button" onClick={restart} className="min-h-12 px-3 text-[15px] font-semibold text-[#F2D680] cursor-pointer">Başka bir soru sor</button>
          </div>
        </div>
      )}
    </>
  );
};
