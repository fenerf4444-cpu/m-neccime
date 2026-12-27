import React, { useId } from 'react';
import moonLarge from '../assets/moon/moon.webp';
import moonSmall from '../assets/moon/moon-small.webp';
import { litPath, moonLight } from '../services/moonPhase';

/** A photograph of the Moon, lit the way it stands in the sky at the given phase (0 new, 0.5 full). */
export const MoonDisc: React.FC<{ phase: number; large?: boolean; className?: string }> = ({ phase, large = false, className }) => {
  const id = useId();
  const light = moonLight(phase);
  return (
    <svg viewBox="0 0 120 120" role="img" aria-label={`Ay, yüzde ${Math.round(light * 100)} aydınlık`} className={`overflow-visible ${className ?? ''}`}>
      <defs>
        <radialGradient id={`${id}g`}>
          <stop offset="70%" stopColor="#F2E6C4" stopOpacity={0.08 + light * 0.3} />
          <stop offset="100%" stopColor="#F2E6C4" stopOpacity="0" />
        </radialGradient>
        <filter id={`${id}b`} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.6" /></filter>
        <clipPath id={`${id}c`}><circle cx="60" cy="60" r="47" /></clipPath>
        <mask id={`${id}m`} maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="120">
          <path d={litPath(phase, 60, 48)} fill="#fff" filter={`url(#${id}b)`} />
        </mask>
      </defs>
      <circle cx="60" cy="60" r="60" fill={`url(#${id}g)`} />
      <g clipPath={`url(#${id}c)`}>
        <rect x="12" y="12" width="96" height="96" fill="#0C1322" />
        {/* Earthshine keeps the dark side just visible. */}
        <image href={large ? moonLarge : moonSmall} x="12" y="12" width="96" height="96" opacity="0.13" />
        <image href={large ? moonLarge : moonSmall} x="12" y="12" width="96" height="96" mask={`url(#${id}m)`} />
      </g>
    </svg>
  );
};
