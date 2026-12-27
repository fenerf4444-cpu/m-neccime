import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ZODIAC_SIGNS } from '../services/astronomyEngine';
import { CelebrityTwinMatch } from '../services/magazineTwinEngine';
import { PlanetPosition } from '../types';

const MINE = '#F2D680';
const THEIRS = '#6EE7B7';
const MY_RING = 121;
const THEIR_RING = 82;
const CORE = 38;
const textGlyph = (glyph: string) => `${glyph}\uFE0E`;

const at = (longitude: number, radius: number) => {
  const a = ((180 - longitude) * Math.PI) / 180;
  return { x: 160 + Math.cos(a) * radius, y: 160 + Math.sin(a) * radius };
};

/** One twelfth of the wheel, between the two edges of the drawing. */
const signSlice = (start: number) => {
  const [a, b, c, d] = [at(start, 136), at(start + 30, 136), at(start + 30, CORE), at(start, CORE)];
  return `M${a.x} ${a.y}A136 136 0 0 0 ${b.x} ${b.y}L${c.x} ${c.y}A${CORE} ${CORE} 0 0 1 ${d.x} ${d.y}Z`;
};

interface TwinSkyProps {
  match: CelebrityTwinMatch;
  myPlanets: PlanetPosition[];
  theirPlanets: PlanetPosition[];
  className?: string;
}

/** Two skies on one wheel: the outer planets are yours, the inner ones theirs. */
export const TwinSky: React.FC<TwinSkyProps> = ({ match, myPlanets, theirPlanets, className }) => {
  const still = useReducedMotion();
  const pairs = match.comparisons.flatMap((c) => {
    const mine = myPlanets.find((p) => p.id === c.id);
    const theirs = theirPlanets.find((p) => p.id === c.id);
    return mine && theirs ? [{ mine, theirs, same: c.match === 'same' }] : [];
  });
  const litSigns = new Set(pairs.filter((p) => p.same).map((p) => p.mine.tropicalSign.id));
  const appear = (delay: number) => ({
    initial: still ? (false as const) : { opacity: 0 },
    animate: { opacity: 1 },
    transition: still ? { duration: 0 } : { delay, duration: 0.6 },
  });

  /** Neighbours step inwards so their glyphs do not cover each other. */
  const ring = (planets: PlanetPosition[], radius: number, tooClose: number) => {
    let step = 0;
    return [...planets]
      .sort((a, b) => a.tropicalLongitude - b.tropicalLongitude)
      .map((p, i, all) => {
        step = i > 0 && p.tropicalLongitude - all[i - 1].tropicalLongitude < tooClose ? (step + 1) % 2 : 0;
        return { planet: p, ...at(p.tropicalLongitude, radius - step * 20) };
      });
  };
  const mine = ring(pairs.map((p) => p.mine), MY_RING, 11);
  const theirs = ring(pairs.map((p) => p.theirs), THEIR_RING, 17);
  const spot = (list: typeof mine, id: string) => list.find((p) => p.planet.id === id)!;

  return (
    <svg
      viewBox="0 0 320 320"
      role="img"
      aria-label={`Senin gökyüzün ile ${match.notable.name} gökyüzünün üst üste çizimi`}
      className={className}
    >
      {[136, CORE].map((r) => (
        <circle key={r} cx="160" cy="160" r={r} fill="none" stroke="#D4AF37" strokeOpacity="0.4" />
      ))}
      {ZODIAC_SIGNS.map((sign) => {
        const [a, b] = [at(sign.startDegree, CORE), at(sign.startDegree, 136)];
        const label = at(sign.startDegree + 15, 149);
        const lit = litSigns.has(sign.id);
        return (
          <g key={sign.id}>
            {lit && <motion.path d={signSlice(sign.startDegree)} fill="#D4AF37" fillOpacity="0.2" {...appear(0.5)} />}
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#D4AF37" strokeOpacity="0.14" />
            <text
              x={label.x}
              y={label.y}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={lit ? 17 : 13}
              fill={lit ? MINE : '#B9B2A0'}
              fillOpacity={lit ? 1 : 0.6}
            >
              {textGlyph(sign.symbol)}
            </text>
          </g>
        );
      })}
      {pairs.filter((p) => p.same).map(({ mine: { id } }) => {
        const [a, b] = [spot(mine, id), spot(theirs, id)];
        return (
          <motion.line key={id} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#F4EFE0" strokeWidth="1.6" strokeDasharray="2 4" strokeLinecap="round" {...appear(0.9)} />
        );
      })}
      {([[mine, MINE], [theirs, THEIRS]] as const).map(([list, color]) =>
        list.map(({ planet, x, y }, i) => (
          <motion.g key={color + planet.id} {...appear(0.2 + i * 0.06)}>
            <circle cx={x} cy={y} r="10" fill="#081218" stroke={color} strokeOpacity="0.8" />
            <text x={x} y={y + 0.5} textAnchor="middle" dominantBaseline="central" fontSize="13" fill={color}>
              {textGlyph(planet.glyph)}
            </text>
          </motion.g>
        ))
      )}
      <text x="160" y="160" textAnchor="middle" dominantBaseline="central" fontSize="24" fontWeight="700" fill="#F4EFE0">
        %{match.similarityScore}
      </text>
    </svg>
  );
};
