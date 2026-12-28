import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { ENNEAGRAM_QUESTIONS, ENNEAGRAM_TYPES, type EnneagramAnswers, type EnneagramResult, finishEnneagram, rankEnneagram } from '../../services/enneagramEngine';
import { hapticSelect, hapticTick } from '../../services/hapticService';

const TOTAL = ENNEAGRAM_QUESTIONS.length;
const CARD = 'w-full min-h-15 px-5 py-4 rounded-2xl border text-left text-base leading-snug cursor-pointer transition-colors';

/** One question at a time: the closest answer, then the furthest. The last word is the person's own. */
export const EnneagramQuiz: React.FC<{ onDone: (result: EnneagramResult) => void; onLastStep: () => void; onCancel: () => void }> = ({ onDone, onLastStep, onCancel }) => {
  const [answers, setAnswers] = useState<EnneagramAnswers>({});
  const [at, setAt] = useState(0);
  const step = ENNEAGRAM_QUESTIONS[at];
  const most = step && answers[step.id]?.most;

  const pick = (type: number) => {
    if (most === undefined) {
      hapticTick();
      setAnswers({ ...answers, [step.id]: { most: type } });
    } else if (type === most) {
      // A second tap on the closest answer takes it back.
      const { [step.id]: _, ...rest } = answers;
      setAnswers(rest);
    } else {
      hapticSelect();
      setAnswers({ ...answers, [step.id]: { most, least: type } });
      setAt(at + 1);
      if (at + 1 === TOTAL) onLastStep();
    }
  };

  const back = () => {
    if (step && most !== undefined) {
      const { [step.id]: _, ...rest } = answers;
      setAnswers(rest);
      return;
    }
    if (at === 0) return onCancel();
    const { [ENNEAGRAM_QUESTIONS[at - 1].id]: _, ...rest } = answers;
    setAnswers(rest);
    setAt(at - 1);
  };

  return (
    <div className="space-y-7">
      <div className="flex items-center gap-4">
        <button type="button" onClick={back} aria-label={at === 0 && most === undefined ? 'Testten çık' : 'Bir adım geri'} className="w-11 h-11 -ml-2 grid place-items-center rounded-full text-[#F2D680] cursor-pointer">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1 h-1.5 rounded-full bg-[#F4EFE0]/10 overflow-hidden" role="progressbar" aria-label="Test ilerlemesi" aria-valuemin={0} aria-valuemax={TOTAL} aria-valuenow={at}>
          <div className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-500" style={{ width: `${(at / TOTAL) * 100}%` }} />
        </div>
        <span className="text-sm tabular-nums text-[#B9B2A0]">{Math.min(at + 1, TOTAL)} / {TOTAL}</span>
      </div>

      {step ? (
        <fieldset key={step.id} className="space-y-5 fx-rise">
          <legend className="font-retro text-[26px] leading-tight font-semibold text-[#FFF8E3]">{step.question}</legend>
          <p aria-live="polite" className={`text-[15px] font-semibold ${most === undefined ? 'text-[#7FD6CB]' : 'text-[#F0B088]'}`}>
            {most === undefined ? 'Sana en yakın olanı seç' : 'Şimdi sana en uzak olanı seç'}
          </p>
          <div className="space-y-3">
            {step.options.map((o) => (
              <button
                key={o.type}
                type="button"
                aria-pressed={most === o.type}
                onClick={() => pick(o.type)}
                className={`${CARD} ${most === o.type ? 'bg-[#7FD6CB] border-[#7FD6CB] text-[#060A0E] font-semibold' : 'bg-[#0A1319]/70 border-[#D4AF37]/30 text-[#F4EFE0]'}`}
              >
                {o.label}
                {most === o.type && <span className="block pt-1 text-[13px] font-semibold">En yakın. Değiştirmek için dokun.</span>}
              </button>
            ))}
          </div>
        </fieldset>
      ) : (
        <fieldset className="space-y-5 fx-rise">
          <legend className="font-retro text-[26px] leading-tight font-semibold text-[#FFF8E3]">Son söz senin: hangisi seni anlatıyor?</legend>
          <p className="text-[15px] leading-relaxed text-[#B9B2A0] max-w-prose">Cevaplarına en yakın üç tip bunlar. Olmak istediğini değil, zor günde olduğun kişiyi seç.</p>
          <div className="space-y-3">
            {rankEnneagram(answers).slice(0, 3).map((type) => {
              const { coreDesire, coreFear, blindSpot } = ENNEAGRAM_TYPES[type];
              return (
                <button key={type} type="button" onClick={() => onDone(finishEnneagram(answers, type))} className={`${CARD} space-y-2 bg-[#0A1319]/70 border-[#D4AF37]/30 hover:border-[#D4AF37]`}>
                  <span className="block text-[15px] text-[#E5DFD0]"><strong className="text-[#7FD6CB]">İstediğin:</strong> {coreDesire}.</span>
                  <span className="block text-[15px] text-[#E5DFD0]"><strong className="text-[#F0B088]">Korktuğun:</strong> {coreFear}.</span>
                  <span className="block font-retro text-lg leading-snug text-[#FFF8E3]">{blindSpot}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
      )}
    </div>
  );
};
