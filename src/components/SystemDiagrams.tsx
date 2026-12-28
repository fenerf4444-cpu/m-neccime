import React from 'react';
import type { SystemId } from '../data/systemGuides';
import type { EnneagramDossier } from '../services/enneagramEngine';
import type { CrossReading } from '../services/systemInsightEngine';
import { HD_CENTER_NAMES_TR, HD_CHANNELS, HdCenterId, HumanDesignDossier } from '../services/humanDesignEngine';
import { EFFORT, SUPPORT } from './analysis/AnalysisCharts';
import { Stage, nth } from './systems/Stage';

/** Drawings of the person's own result. Every filled shape and line comes from the calculation; movement only follows it. */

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
    <Stage>
    <svg
      viewBox="0 0 240 340"
      role="img"
      aria-label={`Human Design çizimin. Tanımlı merkezler: ${names || 'yok'}`}
      className={`overflow-visible ${className ?? ''}`}
    >
      <defs>
        <radialGradient id="hd-glow">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.5" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hd-fill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#FFF8E3" />
          <stop offset="55%" stopColor="var(--accent)" />
        </linearGradient>
      </defs>
      {/* The seated body the centres belong to. */}
      <path
        d="M120 2c22 0 33 15 33 34 0 20-9 32-14 40-2 14 4 22 20 27 34 10 52 24 60 60 8 38 14 74 14 104 0 32-34 66-113 66S7 299 7 267c0-30 6-66 14-104 8-36 26-50 60-60 16-5 22-13 20-27-5-8-14-20-14-40C87 17 98 2 120 2Z"
        fill="#1A2747" fillOpacity="0.5" stroke="#F4EFE0" strokeOpacity="0.14"
      />
      {[...pairs.values()]
        .sort((a, b) => Number(a.active) - Number(b.active))
        .map(({ centers: [a, b], active }, i) => {
          const ends = { x1: CENTER_AT[a][0], y1: CENTER_AT[a][1], x2: CENTER_AT[b][0], y2: CENTER_AT[b][1] };
          return (
            <g key={`${a}-${b}`}>
              <line
                {...ends}
                pathLength="1" className="fx-draw" style={nth(i)}
                stroke={active ? 'var(--accent)' : '#F4EFE0'}
                strokeOpacity={active ? 1 : 0.18}
                strokeWidth={active ? 5 : 1.4}
              />
              {active && <line {...ends} className="fx-flow" stroke="#FFF8E3" strokeWidth="2.2" strokeLinecap="round" />}
            </g>
          );
        })}
      {(Object.keys(CENTER_AT) as HdCenterId[]).map((id, i) => {
        const defined = hd.definedCenters.includes(id);
        return (
          <g key={id} transform={`translate(${CENTER_AT[id].join(' ')})`}>
            <g className="fx-pop" style={nth(i, { '--wait': '300ms' })}>
            {defined && <circle r="38" fill="url(#hd-glow)" className="fx-breathe" style={nth(i)} />}
            <polygon
              points={CENTER_SHAPE[id]}
              fill={defined ? 'url(#hd-fill)' : '#0C1426'}
              stroke={defined ? 'url(#hd-fill)' : '#D8D2C2'}
              strokeOpacity={defined ? 1 : 0.5}
              strokeWidth="5"
              strokeLinejoin="round"
              paintOrder="stroke"
            />
            {!defined && <polygon points={CENTER_SHAPE[id]} fill="#0C1426" />}
            </g>
          </g>
        );
      })}
    </svg>
    </Stage>
  );
};

const pointAt = (type: number, radius: number) => {
  const a = ((type % 9) * 40 - 90) * (Math.PI / 180);
  return { x: 130 + Math.cos(a) * radius, y: 130 + Math.sin(a) * radius };
};
const INNER_LINES = [[3, 6], [6, 9], [9, 3], [1, 4], [4, 2], [2, 8], [8, 5], [5, 7], [7, 1]];

export const EnneagramFigure: React.FC<{ enneagram: EnneagramDossier; className?: string }> = ({
  enneagram: { type, wing, info, scores },
  className,
}) => {
  const line = (from: number, to: number, props: React.SVGProps<SVGLineElement>) => {
    const [a, b] = [pointAt(from, 98), pointAt(to, 98)];
    return <line key={`${from}-${to}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} {...props} />;
  };
  /** From the person's own type to where it goes, with the head just short of the circle. */
  const arrow = (to: number, color: string) => {
    const [a, b] = [pointAt(type, 98), pointAt(to, 98)];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const [ux, uy] = [(b.x - a.x) / length, (b.y - a.y) / length];
    const [tx, ty] = [b.x - ux * 19, b.y - uy * 19];
    const [bx, by] = [tx - ux * 11, ty - uy * 11];
    return (
      <g key={`arrow-${to}`}>
        <line x1={a.x} y1={a.y} x2={bx} y2={by} stroke={color} strokeWidth="3" pathLength="1" className="fx-draw" style={nth(0, { '--wait': '900ms' })} />
        <line x1={a.x} y1={a.y} x2={bx} y2={by} stroke="#FFF8E3" strokeWidth="1.4" strokeLinecap="round" className="fx-flow" />
        <polygon className="fx-pop" style={nth(0, { '--wait': '1500ms' })} points={`${tx},${ty} ${bx - uy * 6},${by + ux * 6} ${bx + uy * 6},${by - ux * 6}`} fill={color} />
      </g>
    );
  };
  // How close each type came in the test: the further the shape reaches towards a number, the closer.
  const reach = scores?.map((score, i) => pointAt(i + 1, 12 + ((score + 4) / 8) * 80));
  return (
    <Stage>
    <svg
      viewBox="0 0 260 260"
      role="img"
      aria-label={`Enneagram çizimin. Tip ${type}, kanat ${wing}, streste ${info.stressArrow}, gelişimde ${info.growthArrow}`}
      className={`overflow-visible ${className ?? ''}`}
    >
      <defs>
        <radialGradient id="ennea-glow">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.5" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="130" cy="130" r="98" fill="#1A2747" fillOpacity="0.38" stroke="#F4EFE0" strokeOpacity="0.28" />
      {INNER_LINES.map(([a, b], i) => line(a, b, { stroke: '#F4EFE0', strokeOpacity: 0.2, pathLength: 1, className: 'fx-draw', style: nth(i) }))}
      {reach && (
        <polygon className="fx-pop" style={nth(0, { '--wait': '700ms' })} points={reach.map((p) => `${p.x},${p.y}`).join(' ')} fill="var(--accent)" fillOpacity="0.2" stroke="var(--accent)" strokeOpacity="0.75" strokeWidth="1.4" strokeLinejoin="round" />
      )}
      {arrow(info.stressArrow, EFFORT)}
      {arrow(info.growthArrow, SUPPORT)}
      <circle {...{ cx: pointAt(type, 98).x, cy: pointAt(type, 98).y }} r="42" fill="url(#ennea-glow)" className="fx-breathe" />
      {Array.from({ length: 9 }, (_, i) => i + 1).map((n) => {
        const { x, y } = pointAt(n, 98);
        const own = n === type;
        const ring =
          n === info.stressArrow ? EFFORT : n === info.growthArrow ? SUPPORT : n === wing ? 'var(--accent)' : null;
        return (
          <g key={n} className="fx-pop" style={nth(n)}>
            <circle
              cx={x} cy={y} r={own ? 21 : 14}
              fill={own ? 'var(--accent)' : '#0C1426'}
              stroke={own ? 'var(--accent)' : ring ?? '#F4EFE0'}
              strokeOpacity={own || ring ? 1 : 0.35}
              strokeWidth="1.6"
            />
            <text
              x={x} y={y} textAnchor="middle" dominantBaseline="central"
              fontSize={own ? 20 : 13} fontWeight="700"
              fill={own ? '#060A0E' : ring ? '#FFF8E3' : '#B9B2A0'}
            >
              {n}
            </text>
          </g>
        );
      })}
    </svg>
    </Stage>
  );
};

/** Six tosses drawn as lines, the first one at the bottom. Changing lines take the accent colour. */
export const HexagramFigure: React.FC<{
  tosses: number[];
  /** Draws the places still to be filled. */
  slots?: boolean;
  /** Lines (1 to 6) that came from a change. */
  marked?: number[];
  className?: string;
}> = ({ tosses, slots = false, marked = [], className }) => (
  <svg viewBox="0 0 120 120" role="img" aria-label={tosses.length === 6 ? 'Attığın altı çizgi' : `${tosses.length} çizgi atıldı`} className={className}>
    {slots && [0, 1, 2, 3, 4, 5].map((i) => (
      <rect key={i} x="8.5" y={104.5 - i * 19} width="103" height="8" rx="2" fill="none" stroke="#F4EFE0" strokeOpacity="0.22" strokeDasharray="3 4" />
    ))}
    {tosses.map((toss, i) => {
      const y = 104 - i * 19;
      const changes = toss === 6 || toss === 9;
      const fill = changes || marked.includes(i + 1) ? 'var(--accent)' : '#F4EFE0';
      return (
        // While throwing, only the newest line comes in; a finished figure is built from the bottom up.
        <g key={i} fill={fill} className="fx-grow" style={nth(slots ? 0 : i * 1.8, { transformBox: 'fill-box' })}>
          {toss % 2 === 1 ? <rect x="8" y={y} width="104" height="9" rx="2" /> : (
            <>
              <rect x="8" y={y} width="44" height="9" rx="2" />
              <rect x="68" y={y} width="44" height="9" rx="2" />
            </>
          )}
          {changes && <circle cx="60" cy={y + 4.5} r="3" fill={toss === 9 ? '#060A0E' : 'var(--accent)'} className="fx-breathe" />}
        </g>
      );
    })}
  </svg>
);

/** The systems around one question: those that share the answer send to the middle, the others stand apart. */
export const AgreementFigure: React.FC<{
  cross: CrossReading;
  answer: string;
  nameOf: (id: string) => string;
  selected?: string | null;
  onSelect: (id: SystemId) => void;
  className?: string;
}> = ({ cross, answer, nameOf, selected, onSelect, className }) => {
  const nodes = cross.votes.map((v, i) => {
    const a = ((i / cross.votes.length) * 360 - 90 + 180 / cross.votes.length) * (Math.PI / 180);
    const agrees = v.pace === cross.shared;
    return { ...v, agrees, x: 180 + Math.cos(a) * 128, y: 122 + Math.sin(a) * (agrees ? 74 : 88) };
  });
  return (
    <Stage className={className}>
      <svg
        viewBox="0 0 360 244"
        role="img"
        aria-label={`${answer}. ${nodes.map((n) => `${nameOf(n.id)}: ${n.agrees ? 'aynı cevap' : 'farklı cevap'}`).join(', ')}`}
        className="w-full"
      >
        <defs>
          <radialGradient id="agree-glow">
            <stop offset="0%" stopColor="#F2D680" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#F2D680" stopOpacity="0" />
          </radialGradient>
        </defs>
        {nodes.map((n, i) => (
          <g key={n.id}>
            <line
              x1={n.x} y1={n.y} x2="180" y2="122"
              pathLength={n.agrees ? 1 : undefined}
              className={n.agrees ? 'fx-draw' : undefined}
              style={nth(i * 2)}
              stroke={n.agrees ? '#D4AF37' : '#F4EFE0'}
              strokeOpacity={n.agrees ? 0.7 : 0.28}
              strokeWidth={n.agrees ? 1.6 : 1.2}
              strokeDasharray={n.agrees ? undefined : '2 6'}
            />
            {n.agrees && <line x1={n.x} y1={n.y} x2="180" y2="122" className="fx-flow" stroke="#FFF1C2" strokeWidth="2.6" strokeLinecap="round" />}
          </g>
        ))}
        <circle cx="180" cy="122" r="82" fill="url(#agree-glow)" className="fx-breathe" />
        <circle cx="180" cy="122" r="43" fill="#0C1426" stroke="#F2D680" strokeWidth="1.6" />
        {answer.split(' ').map((word, i, all) => (
          <text key={word} x="180" y={122 + (i - (all.length - 1) / 2) * 18} textAnchor="middle" dominantBaseline="central" fontSize="15" fontWeight="600" fontFamily="Fraunces, Georgia, serif" fill="#FFF8E3">
            {word}
          </text>
        ))}
        {nodes.map((n, i) => (
          // The list below the figure offers the same choice to the keyboard.
          <g key={n.id} onClick={() => onSelect(n.id)} className="cursor-pointer fx-pop" style={nth(i * 2)}>
            <circle cx={n.x} cy={n.y} r="26" fill="transparent" />
            {selected === n.id && <circle cx={n.x} cy={n.y} r="14.5" fill="none" stroke="#FFF8E3" strokeWidth="1.6" />}
            <circle cx={n.x} cy={n.y} r="9" fill={n.agrees ? '#F2D680' : '#0C1426'} stroke={n.agrees ? '#0C1426' : '#B9B2A0'} strokeWidth="1.8" />
            <text x={n.x} y={n.y + (n.y > 122 ? 28 : -20)} textAnchor="middle" fontSize="13.5" fontWeight="600" fill={n.agrees ? '#FFF8E3' : '#B9B2A0'}>
              {nameOf(n.id)}
            </text>
          </g>
        ))}
      </svg>
    </Stage>
  );
};
