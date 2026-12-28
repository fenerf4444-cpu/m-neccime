import React, { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { DECISION_TOPICS, DecisionResult, DecisionTopic, Verdict, decide, isBigStep, redirectFor, topicOf } from '../services/decisionEngine';
import { DecisionAnswer } from '../services/dayReadingService';
import { hapticTick } from '../services/hapticService';
import { FortuneDossier } from '../types';

const COLOR: Record<Verdict, string> = { go: '#7FD6CB', careful: '#F2D680', wait: '#F0B088' };

interface AskFirstProps {
  dossier: FortuneDossier;
  /** Puts the calculated answer into words; null when the AI cannot answer now. */
  onExplain: (question: string, result: DecisionResult) => Promise<DecisionAnswer | null>;
  onAsk: (question: string) => void;
  /** Opens the calendar of the coming month for the same subject. */
  onOpenDays: (topic: DecisionTopic) => void;
}

type State =
  | { question: string; redirect: string }
  | { question: string; result: DecisionResult; words: DecisionAnswer | null; isLoading: boolean };

export const AskFirst: React.FC<AskFirstProps> = ({ dossier, onExplain, onAsk, onOpenDays }) => {
  const still = useReducedMotion();
  const [text, setText] = useState('');
  const [state, setState] = useState<State | null>(null);
  const requestRef = useRef(0);

  const ask = async (question: string, topic = topicOf(question)) => {
    hapticTick();
    const request = ++requestRef.current;
    const redirect = redirectFor(question);
    if (redirect) {
      setState({ question, redirect });
      return;
    }
    const result = decide(dossier, topic, new Date(), isBigStep(question));
    setState({ question, result, words: null, isLoading: true });
    const words = await onExplain(question, result);
    if (requestRef.current === request) setState({ question, result, words, isLoading: false });
  };

  return (
    <div className="space-y-5">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) void ask(text.trim());
        }}
        className="flex items-center gap-2 rounded-full bg-[#F4EFE0]/8 pl-5 pr-1.5 h-14 focus-within:ring-2 focus-within:ring-[#D4AF37]"
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={200}
          aria-label="Ne yapmak üzeresin?"
          placeholder="Bugün ona yazayım mı?"
          className="flex-1 min-w-0 bg-transparent text-base text-[#F4EFE0] placeholder:text-[#9AA2A5] outline-none"
        />
        <button
          type="submit"
          disabled={!text.trim()}
          aria-label="Sor"
          className="w-11 h-11 shrink-0 rounded-full bg-[#D4AF37] text-[#060A0E] flex items-center justify-center cursor-pointer disabled:opacity-40"
        >
          <ArrowRight className="w-5 h-5" />
        </button>
      </form>
      <div className="flex flex-wrap gap-2">
        {DECISION_TOPICS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setText('');
              void ask(t.question, t.id);
            }}
            className="h-11 px-4 rounded-full border border-[#D4AF37]/35 text-sm text-[#EDE7D8] hover:bg-[#D4AF37]/12 cursor-pointer"
          >
            {t.label}
          </button>
        ))}
      </div>

      {state && (
        <motion.div
          key={state.question}
          initial={still ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          aria-live="polite"
          className="space-y-4"
        >
          <p className="text-[15px] text-[#B9B2A0]">{state.question}</p>
          {'redirect' in state ? (
            <p className="text-base leading-[1.7] text-[#EDE7D8] max-w-prose">{state.redirect}</p>
          ) : (
            <>
              <p
                className="font-retro text-[34px] leading-none font-semibold"
                style={{ color: COLOR[state.result.verdict] }}
              >
                {state.result.headline}
              </p>
              <div className="space-y-2 text-base leading-[1.7] text-[#EDE7D8] max-w-prose">
                <p>{state.words?.answer ?? state.result.reasons.join(' ')}</p>
                {state.words ? (
                  <p>{state.words.how}</p>
                ) : state.isLoading ? (
                  <span role="status" aria-label="Haritana bakıyorum" className="reading-shimmer block h-3 w-2/3 rounded-full" />
                ) : (
                  <p>{state.result.advice}</p>
                )}
              </div>
              {state.result.better && (
                <p className="text-[15px] text-[#EDE7D8]">
                  Daha uygun zaman: <span className="font-semibold text-[#7FD6CB]">{state.result.better}</span>
                </p>
              )}
              <div className="flex flex-wrap items-start gap-x-6">
                {state.result.basis.length > 0 && (
                  <details className="text-[13px] text-[#9AA2A5]">
                    <summary className="inline-flex min-h-11 items-center cursor-pointer font-semibold text-[var(--accent)]">
                      Nereden biliyorum?
                    </summary>
                    <ul className="space-y-1.5 leading-relaxed">
                      {state.result.basis.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  </details>
                )}
                <button
                  type="button"
                  onClick={() => onAsk(state.question)}
                  className="min-h-11 text-[13px] font-semibold text-[#F2D680] cursor-pointer"
                >
                  Bunu konuşalım
                </button>
                {state.result.topic !== 'general' && (
                  <button
                    type="button"
                    onClick={() => onOpenDays(state.result.topic)}
                    className="min-h-11 text-[13px] font-semibold text-[#F2D680] cursor-pointer"
                  >
                    Ayın uygun günlerini gör
                  </button>
                )}
              </div>
            </>
          )}
        </motion.div>
      )}
      <p className="text-[13px] leading-relaxed text-[#9AA2A5]">
        Haritan ve bugünün gökyüzüyle hesaplanır. Son karar her zaman senin.
      </p>
    </div>
  );
};
