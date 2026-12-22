import React, { useState } from 'react';
import { ShadbalaPlanetScore } from '../types';

interface ShadbalaViewProps {
  shadbala: ShadbalaPlanetScore[];
}

const AXES = [
  { key: 'sthanaBala', label: 'STHANA', max: 240, title: 'Konum & Asalet Gücü' },
  { key: 'digBala', label: 'DİG', max: 60, title: 'Yön Gücü' },
  { key: 'kalaBala', label: 'KALA', max: 240, title: 'Zamansal Güç (Natonnata/Paksha)' },
  { key: 'chestaBala', label: 'CHESTA', max: 60, title: 'Hareket & Retro Gücü' },
  { key: 'naisargikaBala', label: 'NAİSARGİKA', max: 60, title: 'Doğal Parlaklık' },
  { key: 'drikBala', label: 'DRİK', max: 60, title: 'Gezegensel Bakış Etkisi' },
] as const;

export const ShadbalaView: React.FC<ShadbalaViewProps> = ({ shadbala }) => {
  const [selectedPlanetName, setSelectedPlanetName] = useState<string>(shadbala[0]?.planet || 'Sun');
  const activePlanet = shadbala.find((p) => p.planet === selectedPlanetName) || shadbala[0];

  const cx = 150;
  const cy = 140;
  const maxR = 92;

  const getAxisPoint = (idx: number, ratio: number) => {
    const angle = (-90 + idx * 60) * (Math.PI / 180);
    return {
      x: cx + maxR * ratio * Math.cos(angle),
      y: cy + maxR * ratio * Math.sin(angle),
    };
  };

  const gridLevels = [0.25, 0.5, 0.75, 1];

  const polygonPoints = activePlanet
    ? AXES.map((axis, idx) => {
        const val = activePlanet[axis.key];
        const ratio = Math.max(0.08, Math.min(1, val / axis.max));
        const pt = getAxisPoint(idx, ratio);
        return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
      }).join(' ')
    : '';

  return (
    <div className="bg-[#0D111A] border border-[#1E2638] rounded-xl overflow-hidden">
      <div className="px-4 sm:px-6 py-4 border-b border-[#1E2638] flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-cinzel text-base sm:text-lg font-bold text-slate-100">
            Shadbala (6 Boyutlu Gezegen Güç Analizi)
          </h2>
          <p className="text-xs text-slate-400">
            1 Rupa = 60 Virupa · Doğum saati Natonnata, Paksha Ay açısı, Declination Ayana ve 7 gezegen Graha Drishti ile hesaplanır
          </p>
        </div>
        {activePlanet && (
          <span className="text-xs font-mono text-[#E5B869]">
            Odak: {activePlanet.planetTr} ({activePlanet.totalRupas.toFixed(2)} Rupa)
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Interactive 6-Axis Spider Radar Chart */}
        <div className="lg:col-span-4 p-4 sm:p-5 border-b lg:border-b-0 lg:border-r border-[#1E2638] bg-[#090D15] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-cinzel font-bold text-slate-100">
                {activePlanet?.planetTr} Altı Eksen Profili
              </span>
              <span className={`font-mono text-[11px] ${activePlanet?.isStrong ? 'text-emerald-400' : 'text-amber-400'}`}>
                %{activePlanet?.strengthPercentage}
              </span>
            </div>

            <svg viewBox="0 0 300 280" className="w-full max-w-[300px] mx-auto select-none" role="img" aria-label="Shadbala 6 boyutlu güç grafiği">
              {gridLevels.map((lvl) => {
                const pts = AXES.map((_, idx) => {
                  const p = getAxisPoint(idx, lvl);
                  return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                }).join(' ');
                return (
                  <polygon
                    key={lvl}
                    points={pts}
                    fill="none"
                    stroke="#1E293B"
                    strokeWidth="0.9"
                  />
                );
              })}

              {AXES.map((axis, idx) => {
                const outer = getAxisPoint(idx, 1);
                const lblPos = getAxisPoint(idx, 1.24);
                return (
                  <g key={axis.key}>
                    <line x1={cx} y1={cy} x2={outer.x} y2={outer.y} stroke="#1E293B" strokeWidth="0.9" />
                    <text
                      x={lblPos.x}
                      y={lblPos.y + 3}
                      textAnchor="middle"
                      fill="#94A3B8"
                      fontSize="9"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {axis.label}
                    </text>
                  </g>
                );
              })}

              {polygonPoints && (
                <polygon
                  points={polygonPoints}
                  fill="rgba(212, 163, 89, 0.22)"
                  stroke="#E5B869"
                  strokeWidth="1.8"
                />
              )}

              {activePlanet &&
                AXES.map((axis, idx) => {
                  const val = activePlanet[axis.key];
                  const ratio = Math.max(0.08, Math.min(1, val / axis.max));
                  const pt = getAxisPoint(idx, ratio);
                  return (
                    <circle
                      key={`pt-${axis.key}`}
                      cx={pt.x}
                      cy={pt.y}
                      r="3"
                      fill="#E5B869"
                      stroke="#07090E"
                      strokeWidth="1"
                    />
                  );
                })}
            </svg>
          </div>

          {activePlanet && (
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 pt-3 border-t border-[#1E2638] text-[11px] font-mono">
              {AXES.map((axis) => (
                <div key={axis.key} className="flex items-center justify-between">
                  <span className="text-slate-400" title={axis.title}>{axis.label}</span>
                  <span className="text-slate-200">{activePlanet[axis.key]} V</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Precision Clickable Table */}
        <div className="lg:col-span-8 overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-[#090D15] text-[11px] font-mono text-slate-400 border-b border-[#1E2638]">
              <tr>
                <th className="py-3 px-4 font-medium">Gezegen</th>
                <th className="py-3 px-3 font-medium text-right">Sthana</th>
                <th className="py-3 px-3 font-medium text-right">Dig</th>
                <th className="py-3 px-3 font-medium text-right">Kala</th>
                <th className="py-3 px-3 font-medium text-right">Chesta</th>
                <th className="py-3 px-3 font-medium text-right">Naisargika</th>
                <th className="py-3 px-3 font-medium text-right">Drik</th>
                <th className="py-3 px-3 font-medium text-right">Toplam</th>
                <th className="py-3 px-4 font-medium">Eşik & Durum</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2638]/70">
              {shadbala.map((item) => {
                const isSelected = activePlanet?.planet === item.planet;
                const barWidth = Math.min(item.strengthPercentage, 100);
                return (
                  <tr
                    key={item.planet}
                    onClick={() => setSelectedPlanetName(item.planet)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-[#121826]' : 'hover:bg-[#121826]/60'
                    }`}
                  >
                    <td className="py-3 px-4 font-semibold whitespace-nowrap">
                      <span className={isSelected ? 'text-[#E5B869]' : 'text-slate-100'}>
                        {item.planetTr}
                      </span>{' '}
                      <span className="font-mono text-slate-500 font-normal">({item.planet})</span>
                    </td>
                    <td className="py-3 px-3 font-mono text-right">{item.sthanaBala}</td>
                    <td className="py-3 px-3 font-mono text-right">{item.digBala}</td>
                    <td className="py-3 px-3 font-mono text-right">{item.kalaBala}</td>
                    <td className="py-3 px-3 font-mono text-right">{item.chestaBala}</td>
                    <td className="py-3 px-3 font-mono text-right">{item.naisargikaBala}</td>
                    <td className="py-3 px-3 font-mono text-right">{item.drikBala}</td>
                    <td className="py-3 px-3 font-mono text-right font-semibold text-[#E5B869] whitespace-nowrap">
                      {item.totalRupas.toFixed(2)} R
                    </td>
                    <td className="py-3 px-4 min-w-[155px]">
                      <div className="flex items-center justify-between text-[11px] font-mono mb-1">
                        <span className={item.isStrong ? 'text-emerald-400' : 'text-amber-400'}>
                          {item.isStrong ? '✓ Yeterli' : '△ Düşük'} ({item.requiredRupas.toFixed(1)}R)
                        </span>
                        <span className="text-slate-200">%{item.strengthPercentage}</span>
                      </div>
                      <div className="w-full h-1.5 bg-[#1E2638] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${item.isStrong ? 'bg-emerald-400' : 'bg-amber-400'}`}
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
