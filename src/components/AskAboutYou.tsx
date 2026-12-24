import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { redirectFor } from '../services/decisionEngine';
import { LifeQuestion } from '../services/lifeProfileService';
import { hapticTick } from '../services/hapticService';

interface AskAboutYouProps {
  question: LifeQuestion;
  onAnswer: (question: LifeQuestion, answer: string) => void;
  onSkip: (question: LifeQuestion) => void;
}

/** One question to the person, answered with a tap or in their own words. */
export const AskAboutYou: React.FC<AskAboutYouProps> = ({ question, onAnswer, onSkip }) => {
  const still = useReducedMotion();
  const [isTyping, setIsTyping] = useState(false);
  const [text, setText] = useState('');
  const [help, setHelp] = useState<string | null>(null);

  const answer = (value: string) => {
    hapticTick();
    // Someone who writes about danger or illness here needs help, not a stored answer.
    const redirect = redirectFor(value);
    if (redirect) setHelp(redirect);
    else onAnswer(question, value);
  };

  return (
    <motion.div
      initial={still ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-3"
    >
      <div className="space-y-1">
        {question.reason && <p className="text-[13px] leading-relaxed text-[#B9B2A0]">{question.reason}</p>}
        <p className="font-retro text-xl leading-snug text-[#FFF8E3]">{question.text}</p>
      </div>
      {help ? (
        <p role="alert" className="text-[15px] leading-relaxed text-[#EDE7D8]">
          {help}
        </p>
      ) : (
        <>
          {question.options.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {question.options.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => answer(option)}
                  className="min-h-11 px-4 py-2 rounded-full border border-[#D4AF37]/45 bg-[#0B161B]/80 text-sm font-semibold text-[#F2D680] text-left cursor-pointer transition-colors hover:bg-[#D4AF37] hover:text-[#060A0E]"
                >
                  {option}
                </button>
              ))}
            </div>
          )}
          {(isTyping || question.isOpen) && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (text.trim()) answer(text.trim());
              }}
              className="flex items-center gap-2 rounded-full bg-[#F4EFE0]/8 pl-5 pr-1 h-12 focus-within:ring-2 focus-within:ring-[#D4AF37]"
            >
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                autoFocus={isTyping}
                maxLength={120}
                aria-label={question.text}
                placeholder="Kendi cümlenle yaz"
                className="flex-1 min-w-0 bg-transparent text-base text-[#F4EFE0] placeholder:text-[#9AA2A5] outline-none"
              />
              <button
                type="submit"
                disabled={!text.trim()}
                aria-label="Cevabı kaydet"
                className="w-10 h-10 shrink-0 rounded-full bg-[#D4AF37] text-[#060A0E] flex items-center justify-center cursor-pointer disabled:opacity-40"
              >
                <ArrowRight className="w-5 h-5" />
              </button>
            </form>
          )}
          <div className="flex gap-5 text-[13px] font-semibold">
            {!isTyping && !question.isOpen && (
              <button type="button" onClick={() => setIsTyping(true)} className="min-h-11 text-[#F2D680] cursor-pointer">
                Kendim yazayım
              </button>
            )}
            <button type="button" onClick={() => onSkip(question)} className="min-h-11 text-[#9AA2A5] cursor-pointer">
              Bunu geç
            </button>
          </div>
        </>
      )}
    </motion.div>
  );
};
