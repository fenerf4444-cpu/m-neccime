import React from 'react';
import type { SystemId } from '../../data/systemGuides';
import { nth } from './Stage';

/** The sign of each system, drawn in one line weight and always quietly moving. */

const GOLD = '#D4AF37';
const INK = '#F4EFE0';
const at = (r: number, turn: number): [number, number] => {
  const a = (turn * 360 - 90) * (Math.PI / 180);
  return [40 + Math.cos(a) * r, 40 + Math.sin(a) * r];
};
const orbit = (time: string) => ({ '--time': time }) as React.CSSProperties;
const ring = (r: number, opacity = 0.5) => <circle cx="40" cy="40" r={r} fill="none" stroke={GOLD} strokeOpacity={opacity} strokeWidth="1.2" />;

const DRAWINGS: Record<SystemId, React.ReactNode> = {
  western: (
    <>
      {ring(33)}{ring(22, 0.3)}
      {Array.from({ length: 12 }, (_, i) => {
        const [[a, b], [c, d]] = [at(28, i / 12), at(33, i / 12)];
        return <line key={i} x1={a} y1={b} x2={c} y2={d} stroke={GOLD} strokeWidth="1.2" />;
      })}
      <circle cx="40" cy="40" r="6" fill={GOLD} />
      <g className="fx-orbit" style={orbit('9s')}><circle cx="40" cy="18" r="3" fill={INK} /></g>
      <g className="fx-orbit" style={orbit('23s')}><circle cx="25" cy="24" r="2.2" fill="#7FD6CB" /></g>
    </>
  ),
  vedic: (
    <g fill="none" stroke={GOLD} strokeWidth="1.3" strokeLinejoin="round">
      <path d="M10 10H70V70H10ZM10 10L70 70M70 10L10 70M40 10L70 40L40 70L10 40Z" strokeOpacity="0.75" />
      <path d="M40 10L55 25L40 40L25 25Z" fill={GOLD} fillOpacity="0.4" className="fx-breathe" />
      <circle cx="40" cy="25" r="3.2" fill={INK} stroke="none" />
    </g>
  ),
  chinese: (
    <g className="fx-orbit" style={orbit('26s')}>
      <circle cx="40" cy="40" r="29" fill="#0A1319" stroke={GOLD} strokeWidth="1.3" />
      <path d="M40 11a29 29 0 0 1 0 58a14.5 14.5 0 0 1 0-29a14.5 14.5 0 0 0 0-29Z" fill={INK} />
      <circle cx="40" cy="25.5" r="4.2" fill={INK} /><circle cx="40" cy="54.5" r="4.2" fill="#0A1319" />
    </g>
  ),
  maya: (
    <>
      <g className="fx-orbit" style={orbit('40s')}>
        {Array.from({ length: 20 }, (_, i) => {
          const [x, y] = at(32, i / 20);
          return <circle key={i} cx={x} cy={y} r={i % 5 ? 1.6 : 3} fill={GOLD} fillOpacity={i % 5 ? 0.6 : 1} />;
        })}
      </g>
      {ring(25, 0.4)}
      {[0, 1, 2].map((i) => <circle key={i} cx={31 + i * 9} cy="31" r="3" fill={INK} />)}
      {[0, 1].map((i) => <rect key={i} x="25" y={39 + i * 9} width="30" height="5" rx="1.5" fill={GOLD} />)}
    </>
  ),
  nucum: (
    <>
      {ring(33)}
      <path d="M48 17A24 24 0 1 0 48 63A19 19 0 1 1 48 17Z" fill={INK} />
      <g className="fx-breathe"><path d="M54 30l2.6 7.2 7.6 .2-6 4.7 2.1 7.4-6.3-4.3-6.3 4.3 2.1-7.4-6-4.7 7.6-.2Z" fill={GOLD} /></g>
      <g className="fx-orbit" style={orbit('28s')}><circle cx="40" cy="7" r="2.8" fill="#7FD6CB" /></g>
    </>
  ),
  numerology: (
    <>
      <g className="fx-orbit" style={orbit('46s')}><circle cx="40" cy="40" r="33" fill="none" stroke={GOLD} strokeWidth="1.3" strokeDasharray="15 8.04" /></g>
      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n, i) => (
        <text key={n} x={24 + (i % 3) * 16} y={24 + Math.floor(i / 3) * 16} textAnchor="middle" dominantBaseline="central" fontSize="13" fontWeight="700" fill={i % 2 ? GOLD : INK} className="fx-breathe" style={nth(i)}>{n}</text>
      ))}
    </>
  ),
  hd: (
    <>
      <path d="M40 14V66M40 40L20 54M40 40L60 54" stroke={GOLD} strokeOpacity="0.4" strokeWidth="1.4" />
      <path d="M40 14V66M20 54L40 40L60 54" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" className="fx-flow" />
      <path d="M40 6l9 12H31Z" fill={GOLD} /><path d="M33 23h14v11H33Z" fill="#0A1319" stroke={GOLD} strokeWidth="1.3" />
      <path d="M40 37l8 8-8 8-8-8Z" fill={INK} className="fx-breathe" /><path d="M33 60h14v13H33Z" fill={GOLD} />
      <circle cx="18" cy="55" r="6" fill="#0A1319" stroke={GOLD} strokeWidth="1.3" /><circle cx="62" cy="55" r="6" fill="#0A1319" stroke={GOLD} strokeWidth="1.3" />
    </>
  ),
  enneagram: (
    <>
      {ring(31)}
      <path d={`M${at(31, 0)}L${at(31, 3 / 9)}L${at(31, 6 / 9)}Z`} fill="none" stroke={GOLD} strokeWidth="1.4" />
      <path d={`M${[1, 4, 2, 8, 5, 7].map((n) => at(31, n / 9).join(' ')).join('L')}Z`} fill="none" stroke={INK} strokeOpacity="0.5" strokeWidth="1.2" />
      <path d={`M${[1, 4, 2, 8, 5, 7].map((n) => at(31, n / 9).join(' ')).join('L')}Z`} fill="none" stroke="#7FD6CB" strokeWidth="2" strokeLinecap="round" className="fx-flow" />
      {Array.from({ length: 9 }, (_, i) => <circle key={i} cx={at(31, i / 9)[0]} cy={at(31, i / 9)[1]} r="3" fill={i % 3 ? INK : GOLD} />)}
    </>
  ),
  ebced: (
    <>
      <g className="fx-orbit" style={orbit('60s')}>
        {Array.from({ length: 8 }, (_, i) => <rect key={i} x="37" y="5" width="6" height="6" transform={`rotate(${i * 45} 40 40) rotate(45 40 8)`} fill={GOLD} fillOpacity={i % 2 ? 0.45 : 1} />)}
      </g>
      {ring(24, 0.4)}
      <text x="40" y="41" textAnchor="middle" dominantBaseline="central" fontSize="25" fill={INK} lang="ar">ابجد</text>
    </>
  ),
  iching: (
    <>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const y = 62 - i * 10.4;
        const own = i === 2;
        return (
          <g key={i} fill={own ? GOLD : INK} className={own ? 'fx-breathe' : undefined}>
            {i % 2 ? <><rect x="14" y={y} width="22" height="5" rx="1" /><rect x="44" y={y} width="22" height="5" rx="1" /></> : <rect x="14" y={y} width="52" height="5" rx="1" />}
          </g>
        );
      })}
    </>
  ),
};

export const SystemEmblem: React.FC<{ id: SystemId; className?: string }> = ({ id, className }) => (
  <svg viewBox="0 0 80 80" aria-hidden="true" className={className}>{DRAWINGS[id]}</svg>
);
