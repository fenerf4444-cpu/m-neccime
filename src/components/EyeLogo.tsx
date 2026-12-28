import React, { useId } from 'react';
import { useReducedMotion } from 'motion/react';

/** The same eye as the app icon and the opening screen in index.html. */
const OPEN = 'M98 256C142 186 196 154 256 154S370 186 414 256C370 326 316 358 256 358S142 326 98 256Z';
const SHUT = 'M98 256C142 290 196 306 256 306S370 290 414 256C370 290 316 306 256 306S142 290 98 256Z';

/** The app's logo. It blinks now and then, and stays open for people who asked for less motion. */
export const EyeLogo: React.FC<{ className?: string }> = ({ className }) => {
  const still = useReducedMotion();
  const lids = useId();
  const blink = !still && (
    <animate attributeName="d" dur="7s" repeatCount="indefinite" keyTimes="0;0.6;0.615;0.64;1" values={`${OPEN};${OPEN};${SHUT};${OPEN};${OPEN}`} />
  );
  return (
    <svg viewBox="60 60 392 392" className={className} fill="none" aria-hidden="true">
      <clipPath id={lids}>
        <path d={OPEN}>{blink}</path>
      </clipPath>
      <path
        d="M256 76v38M256 398v38M76 256h-6M436 256h6M128 128l27 27M357 357l27 27M384 128l-27 27M155 357l-27 27"
        stroke="#D4AF37"
        strokeOpacity="0.85"
        strokeWidth="16"
        strokeLinecap="round"
      />
      <g clipPath={`url(#${lids})`}>
        <path d="M90 140h332v232H90z" fill="#0B161B" />
        <circle cx="256" cy="256" r="48" fill="#1F8A82" stroke="#F2D680" strokeWidth="13" />
        <circle cx="256" cy="256" r="19" fill="#060A0E" />
      </g>
      <path d={OPEN} stroke="#F2D680" strokeWidth="17" strokeLinejoin="round">
        {blink}
      </path>
    </svg>
  );
};
