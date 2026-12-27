import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { FortuneDossier } from '../types';
import { ChartSigil } from './ChartSigil';

const REVEAL_MS = 4200;

/** Shown once after the birth form: the person's chart is drawn in front of them. */
export const ChartReveal: React.FC<{ dossier: FortuneDossier; onDone: () => void }> = ({
  dossier,
  onDone,
}) => {
  useEffect(() => {
    const timer = setTimeout(onDone, REVEAL_MS);
    return () => clearTimeout(timer);
  }, [onDone]);

  const facts = [
    `Güneş ${dossier.sunSignTr}`,
    !dossier.isTimeApproximate && `Ay ${dossier.moonSignTr}`,
    !dossier.isTimeApproximate && `Yükselen ${dossier.ascendantSignTr}`,
    dossier.numerology.numbers.expression !== null && `İsim sayısı ${dossier.numerology.numbers.expression}`,
  ].filter((f): f is string => Boolean(f));

  return (
    <motion.button
      type="button"
      onClick={onDone}
      aria-label="Harita çizimini geç"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.04 }}
      transition={{ duration: 0.45 }}
      className="fixed inset-0 z-[70] bg-[#05090D] flex flex-col items-center justify-center gap-7 px-6 cursor-pointer text-center"
    >
      <ChartSigil dossier={dossier} className="w-[min(88vw,400px)]" />
      <motion.span
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="font-retro text-[34px] leading-tight font-semibold text-[#F4EFE0] max-w-full break-words"
      >
        {dossier.personName}
      </motion.span>
      <span className="flex flex-wrap justify-center gap-x-5 gap-y-1.5 text-sm text-[#F2D680]">
        {facts.map((fact, i) => (
          <motion.span
            key={fact}
            initial={{ opacity: 0, filter: 'blur(6px)' }}
            animate={{ opacity: 1, filter: 'blur(0px)' }}
            transition={{ delay: 1.3 + i * 0.45, duration: 0.6 }}
          >
            {fact}
          </motion.span>
        ))}
      </span>
    </motion.button>
  );
};
