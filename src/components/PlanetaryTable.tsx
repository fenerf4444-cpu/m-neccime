import React from 'react';
import { PlanetPosition } from '../types';

interface PlanetaryTableProps {
  planets: PlanetPosition[];
  title?: string;
}

export const PlanetaryTable: React.FC<PlanetaryTableProps> = ({
  planets,
  title = 'Gezegen Konumları ve Asalet Efemerisi',
}) => {
  const dignityColor: Record<string, string> = {
    Yönetici: 'text-emerald-400',
    Yücelim: 'text-sky-400',
    Düşüş: 'text-rose-400',
    Zararlı: 'text-amber-400',
    Dost: 'text-teal-300',
    Nötr: 'text-slate-400',
  };

  return (
    <div className="bg-[#0D111A] border border-[#1E2638] rounded-xl overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 border-b border-[#1E2638] flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-cinzel text-sm sm:text-base font-bold text-slate-100">
          {title}
        </h3>
        <span className="text-xs font-mono text-slate-400">
          Tropikal (Batı) · Sideral (Vedik) · KP
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-slate-300">
          <thead className="bg-[#090D15] text-[11px] font-mono text-slate-400 border-b border-[#1E2638]">
            <tr>
              <th className="py-2.5 px-4 font-medium">Gezegen</th>
              <th className="py-2.5 px-3 font-medium">Tropikal Konum</th>
              <th className="py-2.5 px-3 font-medium">Ev</th>
              <th className="py-2.5 px-3 font-medium">Asalet</th>
              <th className="py-2.5 px-3 font-medium">Sideral Konum</th>
              <th className="py-2.5 px-3 font-medium">Nakshatra / Sub</th>
              <th className="py-2.5 px-4 font-medium text-right">Günlük Hız</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1E2638]/70">
            {planets.map((p) => (
              <tr key={p.id} className="hover:bg-[#121826]/70 transition-colors">
                <td className="py-2.5 px-4 font-medium text-slate-100 whitespace-nowrap">
                  <span className="text-[#E5B869] mr-2 font-semibold">{p.glyph}</span>
                  <span>{p.nameTr}</span>
                </td>
                <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                  <span className="text-slate-100">
                    {String(p.tropicalDegreeInSign).padStart(2, '0')}°{String(p.tropicalMinutes).padStart(2, '0')}'
                  </span>{' '}
                  <span className="text-slate-400">
                    {p.tropicalSign.nameTr} {p.tropicalSign.symbol}
                  </span>
                </td>
                <td className="py-2.5 px-3 font-mono font-semibold text-[#E5B869] whitespace-nowrap">
                  {p.house}. Ev
                </td>
                <td className={`py-2.5 px-3 font-medium whitespace-nowrap ${dignityColor[p.dignity] || 'text-slate-400'}`}>
                  {p.dignity}
                </td>
                <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                  <span className="text-slate-200">
                    {String(p.siderealDegreeInSign).padStart(2, '0')}°{String(p.siderealMinutes || 0).padStart(2, '0')}'
                  </span>{' '}
                  <span className="text-slate-400">{p.siderealSign.nameTr}</span>
                </td>
                <td className="py-2.5 px-3 whitespace-nowrap">
                  <span className="text-slate-200">{p.nakshatraName}</span>{' '}
                  <span className="font-mono text-slate-400">
                    P.{p.nakshatraPada} · {p.subLord}
                  </span>
                </td>
                <td className="py-2.5 px-4 font-mono text-right whitespace-nowrap">
                  {p.isRetrograde ? (
                    <span className="text-rose-400 font-semibold">
                      ℞ {p.speed.toFixed(2)}°/g
                    </span>
                  ) : (
                    <span className="text-emerald-400">
                      {p.speed.toFixed(2)}°/g
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
