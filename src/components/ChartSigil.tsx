import React, { useMemo } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { FortuneDossier, PlanetId } from '../types';
import { ZODIAC_SIGNS } from '../services/astronomyEngine';

const BODIES: PlanetId[] = [
  'sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto',
];
const NATURE_COLOR = { Uyumlu: '#6EE7B7', Zorlayıcı: '#FB7185', Nötr: '#F2D680' };
const textGlyph = (glyph: string) => `${glyph}\uFE0E`;

interface ChartSigilProps {
  dossier: FortuneDossier;
  /** Planets of the trait being told; everything else steps back. */
  highlight?: PlanetId[];
  /** Seconds before the drawing starts. */
  delay?: number;
  className?: string;
}

/** The person's own sky as a drawing: every point and line comes from the calculated chart. */
export const ChartSigil: React.FC<ChartSigilProps> = ({
  dossier,
  highlight = [],
  delay = 0,
  className = '',
}) => {
  const still = useReducedMotion();
  const timeUnknown = dossier.isTimeApproximate;

  const { planets, lines, moonNow, turn } = useMemo(() => {
    const chart = dossier.westernChart;
    // With a known birth time the rising sign sits on the left, as on a printed chart.
    const turnBy = timeUnknown ? 0 : chart.ascendant.tropicalLongitude;
    const at = (longitude: number, radius: number) => {
      const a = ((180 - (longitude - turnBy)) * Math.PI) / 180;
      return { x: 160 + Math.cos(a) * radius, y: 160 + Math.sin(a) * radius };
    };
    // Without a birth time the Moon can be anywhere within half a sign, so it is not drawn.
    const shown = chart.planets.filter((p) => BODIES.includes(p.id) && !(timeUnknown && p.id === 'moon'));
    const ids = new Set(shown.map((p) => p.id));

    // Neighbours are moved to an inner ring so their signs do not cover each other.
    const sorted = [...shown].sort((a, b) => a.tropicalLongitude - b.tropicalLongitude);
    let ring = 0;
    const placed = sorted.map((p, i) => {
      const gap = i === 0 ? 360 : p.tropicalLongitude - sorted[i - 1].tropicalLongitude;
      ring = gap < 9 ? (ring + 1) % 3 : 0;
      return { ...p, dot: at(p.tropicalLongitude, 92), sign: at(p.tropicalLongitude, [109, 76, 120][ring]) };
    });

    return {
      turn: at,
      planets: placed,
      lines: chart.aspects
        .filter((a) => ids.has(a.planet1.id) && ids.has(a.planet2.id) && a.type !== 'conjunction')
        .sort((a, b) => a.orb - b.orb)
        .slice(0, 14)
        .map((a) => ({
          key: `${a.planet1.id}-${a.planet2.id}-${a.type}`,
          ids: [a.planet1.id, a.planet2.id],
          from: at(a.planet1.tropicalLongitude, 92),
          to: at(a.planet2.tropicalLongitude, 92),
          color: NATURE_COLOR[a.nature],
          strength: 1 - a.orb / 9,
        })),
      moonNow: dossier.todayTransits.find((p) => p.id === 'moon'),
    };
  }, [dossier, timeUnknown]);

  const draw = (order: number, duration = 0.9) =>
    still ? { duration: 0 } : { delay: delay + order, duration, ease: [0.22, 1, 0.36, 1] as const };
  const lit = (ids: PlanetId[]) => highlight.length === 0 || ids.some((id) => highlight.includes(id));
  const moonAt = moonNow && turn(moonNow.tropicalLongitude, 147);

  return (
    <svg
      viewBox="0 0 320 320"
      role="img"
      aria-label={`${dossier.personName} için doğum haritası çizimi`}
      className={className}
    >
      <defs>
        <radialGradient id="sigil-core">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.3" />
          <stop offset="70%" stopColor="var(--accent)" stopOpacity="0.05" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <motion.circle
        cx="160"
        cy="160"
        r="156"
        fill="url(#sigil-core)"
        initial={still ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={draw(0, 1.6)}
      />

      {[134, 92].map((r, i) => (
        <motion.circle
          key={r}
          cx="160"
          cy="160"
          r={r}
          fill="none"
          stroke="#D4AF37"
          strokeOpacity={i === 0 ? 0.6 : 0.28}
          strokeWidth="0.9"
          initial={still ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={draw(i * 0.15, 1.3)}
        />
      ))}

      {ZODIAC_SIGNS.map((sign, i) => {
        const [a, b] = [turn(sign.startDegree, 128), turn(sign.startDegree, 140)];
        const label = turn(sign.startDegree + 15, 147);
        const nearMoon = moonNow?.tropicalSign.id === sign.id;
        return (
          <motion.g
            key={sign.id}
            initial={still ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={draw(0.3 + i * 0.04, 0.5)}
          >
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#D4AF37" strokeOpacity="0.6" strokeWidth="0.9" />
            {!nearMoon && (
              <text x={label.x} y={label.y} textAnchor="middle" dominantBaseline="central" fontSize="11" fill="#B9B2A0" fillOpacity="0.75">
                {textGlyph(sign.symbol)}
              </text>
            )}
          </motion.g>
        );
      })}

      {lines.map((l, i) => (
        <motion.line
          key={l.key}
          x1={l.from.x}
          y1={l.from.y}
          x2={l.to.x}
          y2={l.to.y}
          stroke={l.color}
          strokeWidth={lit(l.ids) ? 1.1 : 0.7}
          strokeLinecap="round"
          initial={still ? false : { pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: (lit(l.ids) ? 0.3 : 0.1) + l.strength * (lit(l.ids) ? 0.55 : 0.14) }}
          transition={draw(1.1 + i * 0.07, 0.8)}
        />
      ))}

      {planets.map((p, i) => {
        const strong = lit([p.id]) && highlight.length > 0;
        return (
          <motion.g
            key={p.id}
            initial={still ? false : { opacity: 0, scale: 0.2 }}
            animate={{ opacity: lit([p.id]) ? 1 : 0.55, scale: 1 }}
            transition={draw(0.6 + i * 0.07, 0.6)}
            style={{ transformOrigin: `${p.dot.x}px ${p.dot.y}px`, transformBox: 'view-box' }}
          >
            {strong && !still && (
              <motion.circle
                cx={p.dot.x}
                cy={p.dot.y}
                fill="none"
                stroke="var(--accent)"
                initial={{ r: 5, opacity: 0 }}
                animate={{ r: [5, 15], opacity: [0.8, 0] }}
                transition={{ duration: 2.6, repeat: Infinity, ease: 'easeOut', delay: delay + 2 }}
              />
            )}
            <circle cx={p.dot.x} cy={p.dot.y} r={strong ? 4.2 : 2.8} fill={strong ? 'var(--accent)' : '#F2D680'} />
            <text
              x={p.sign.x}
              y={p.sign.y}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={strong ? 17 : 14}
              fill={strong ? '#FFF8E3' : '#E5DFD0'}
            >
              {textGlyph(p.glyph)}
            </text>
          </motion.g>
        );
      })}

      {moonAt && (
        <motion.g
          initial={still ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={draw(1.8, 0.8)}
        >
          <title>Ay şu an burada</title>
          <circle cx={moonAt.x} cy={moonAt.y} r="11" fill="#F4EFE0" fillOpacity="0.12" />
          <circle cx={moonAt.x} cy={moonAt.y} r="5.5" fill="#F4EFE0" />
          <circle cx={moonAt.x + 2.4} cy={moonAt.y - 1.2} r="4.6" fill="#0B131B" />
        </motion.g>
      )}
    </svg>
  );
};
