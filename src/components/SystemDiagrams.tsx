import React from 'react';
import type { EnneagramDossier } from '../services/enneagramEngine';
import { HD_CENTER_NAMES_TR, HD_CHANNELS, HdCenterId, HumanDesignDossier } from '../services/humanDesignEngine';

/** Drawings of the person's own result. Every filled shape and line comes from the calculation. */

const CENTER_AT: Record<HdCenterId, [number, number]> = {
  head: [120, 26], ajna: [120, 80], throat: [120, 136], g: [120, 194], heart: [172, 212],
  spleen: [36, 254], sacral: [120, 256], solar: [204, 254], root: [120, 312],
};
const CENTER_SHAPE: Record<HdCenterId, string> = {
  head: '0,-19 21,15 -21,15',
  ajna: '0,19 21,-15 -21,-15',
  throat: '-18,-18 18,-18 18,18 -18,18',
  g: '0,-23 23,0 0,23 -23,0',
  heart: '0,-13 16,11 -16,11',
  spleen: '19,0 -15,-21 -15,21',
  sacral: '-18,-18 18,-18 18,18 -18,18',
  solar: '-19,0 15,-21 15,21',
  root: '-18,-18 18,-18 18,18 -18,18',
};

export const BodyGraph: React.FC<{ hd: HumanDesignDossier; className?: string }> = ({ hd, className }) => {
  const isActive = (gates: [number, number]) => hd.activeChannels.some((c) => c.gates.join() === gates.join());
  const pairs = new Map<string, { centers: [HdCenterId, HdCenterId]; active: boolean }>();
  for (const { centers, gates } of HD_CHANNELS) {
    const key = [...centers].sort().join('-');
    pairs.set(key, { centers, active: isActive(gates) || Boolean(pairs.get(key)?.active) });
  }
  const names = hd.definedCenters.map((c) => HD_CENTER_NAMES_TR[c]).join(', ');
  return (
    <svg
      viewBox="0 0 240 340"
      role="img"
      aria-label={`Human Design çizimin. Tanımlı merkezler: ${names || 'yok'}`}
      className={className}
    >
      {[...pairs.values()]
        .sort((a, b) => Number(a.active) - Number(b.active))
        .map(({ centers: [a, b], active }) => (
          <line
            key={`${a}-${b}`}
            x1={CENTER_AT[a][0]} y1={CENTER_AT[a][1]} x2={CENTER_AT[b][0]} y2={CENTER_AT[b][1]}
            stroke={active ? 'var(--accent)' : '#D4AF37'}
            strokeOpacity={active ? 1 : 0.2}
            strokeWidth={active ? 4 : 1.2}
          />
        ))}
      {(Object.keys(CENTER_AT) as HdCenterId[]).map((id) => {
        const defined = hd.definedCenters.includes(id);
        return (
          <polygon
            key={id}
            points={CENTER_SHAPE[id]}
            transform={`translate(${CENTER_AT[id].join(' ')})`}
            fill={defined ? 'var(--accent)' : '#0A1319'}
            stroke={defined ? 'var(--accent)' : '#D4AF37'}
            strokeOpacity={defined ? 1 : 0.55}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        );
      })}
    </svg>
  );
};

const pointAt = (type: number, radius: number) => {
  const a = ((type % 9) * 40 - 90) * (Math.PI / 180);
  return { x: 130 + Math.cos(a) * radius, y: 130 + Math.sin(a) * radius };
};
const INNER_LINES = [[3, 6], [6, 9], [9, 3], [1, 4], [4, 2], [2, 8], [8, 5], [5, 7], [7, 1]];

export const EnneagramFigure: React.FC<{ enneagram: EnneagramDossier; className?: string }> = ({
  enneagram: { type, wing, info },
  className,
}) => {
  const line = (from: number, to: number, props: React.SVGProps<SVGLineElement>) => {
    const [a, b] = [pointAt(from, 98), pointAt(to, 98)];
    return <line key={`${from}-${to}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} {...props} />;
  };
  return (
    <svg
      viewBox="0 0 260 260"
      role="img"
      aria-label={`Enneagram çizimin. Tip ${type}, kanat ${wing}, streste ${info.stressArrow}, gelişimde ${info.growthArrow}`}
      className={className}
    >
      <circle cx="130" cy="130" r="98" fill="none" stroke="#D4AF37" strokeOpacity="0.35" />
      {INNER_LINES.map(([a, b]) => line(a, b, { stroke: '#D4AF37', strokeOpacity: 0.2 }))}
      {line(type, info.stressArrow, { stroke: '#FB7185', strokeWidth: 2.4 })}
      {line(type, info.growthArrow, { stroke: '#6EE7B7', strokeWidth: 2.4 })}
      {Array.from({ length: 9 }, (_, i) => i + 1).map((n) => {
        const { x, y } = pointAt(n, 98);
        const own = n === type;
        const ring =
          n === info.stressArrow ? '#FB7185' : n === info.growthArrow ? '#6EE7B7' : n === wing ? 'var(--accent)' : null;
        return (
          <g key={n}>
            <circle
              cx={x} cy={y} r={own ? 21 : 14}
              fill={own ? 'var(--accent)' : '#0A1319'}
              stroke={own ? 'var(--accent)' : ring ?? '#D4AF37'}
              strokeOpacity={own || ring ? 1 : 0.35}
              strokeWidth="1.6"
            />
            <text
              x={x} y={y} textAnchor="middle" dominantBaseline="central"
              fontSize={own ? 20 : 13} fontWeight="700"
              fill={own ? '#060A0E' : ring ?? '#9AA2A5'}
            >
              {n}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

/** Six tosses drawn as lines, the first one at the bottom. Changing lines take the accent colour. */
export const HexagramFigure: React.FC<{ tosses: number[]; className?: string }> = ({ tosses, className }) => (
  <svg viewBox="0 0 120 120" role="img" aria-label="Attığın altı çizgi" className={className}>
    {tosses.map((toss, i) => {
      const y = 104 - i * 19;
      const fill = toss === 6 || toss === 9 ? 'var(--accent)' : '#F4EFE0';
      return toss % 2 === 1 ? (
        <rect key={i} x="8" y={y} width="104" height="9" rx="2" fill={fill} />
      ) : (
        <g key={i} fill={fill}>
          <rect x="8" y={y} width="44" height="9" rx="2" />
          <rect x="68" y={y} width="44" height="9" rx="2" />
        </g>
      );
    })}
  </svg>
);
