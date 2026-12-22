import React, { useState } from 'react';
import { AshtakavargaData } from '../types';

interface AshtakavargaViewProps {
  ashtakavarga: AshtakavargaData;
}

export const AshtakavargaView: React.FC<AshtakavargaViewProps> = ({ ashtakavarga }) => {
  const [selectedHouse, setSelectedHouse] = useState<number | null>(null);
  const planetEntries = Object.entries(ashtakavarga.planetBindus) as [string, number[]][];

  const getHeatCellClass = (val: number, isHighlightedHouse: boolean) => {
    const ring = isHighlightedHouse ? 'ring-1 ring-inset ring-[#D4A359]' : '';
    if (val >= 7) return `bg-emerald-500/25 text-emerald-300 font-bold ${ring}`;
    if (val >= 5) return `bg-sky-500/20 text-sky-300 font-semibold ${ring}`;
    if (val >= 3) return `bg-[#121826] text-slate-300 ${ring}`;
    return `bg-rose-500/15 text-rose-300 ${ring}`;
  };

  return (
    <div className="bg-[#0D111A] border border-[#1E2638] rounded-xl p-4 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#1E2638]">
        <div>
          <h2 className="font-cinzel text-base sm:text-lg font-bold text-slate-100">
            Sarvashtakavarga & Bhinnashtakavarga Isı Haritası
          </h2>
          <p className="text-xs text-slate-400">
            28+ Bindu güçlü yaşam alanını, 25 altı ise dikkat gerektiren evi gösterir · Herhangi bir eve tıklayarak katkıları inceleyin
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono">
          <span className="text-slate-400">
            Min {Math.min(...ashtakavarga.sarvashtakavarga)} · Maks {Math.max(...ashtakavarga.sarvashtakavarga)}
          </span>
          <span className="text-[#E5B869] font-semibold">
            Toplam: {ashtakavarga.totalBindus} Bindu
          </span>
        </div>
      </div>

      {/* 12-House Clickable Sarvashtakavarga Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {ashtakavarga.sarvashtakavarga.map((bindu, idx) => {
          const houseNum = idx + 1;
          const isSelected = selectedHouse === houseNum;
          let statusLabel = 'Dengeli';
          let statusColor = 'text-slate-300';
          if (bindu >= 30) {
            statusLabel = 'Çok Güçlü';
            statusColor = 'text-emerald-400';
          } else if (bindu >= 28) {
            statusLabel = 'Güçlü';
            statusColor = 'text-sky-400';
          } else if (bindu < 25) {
            statusLabel = 'Dikkat';
            statusColor = 'text-rose-400';
          }

          return (
            <button
              key={houseNum}
              type="button"
              onClick={() => setSelectedHouse(isSelected ? null : houseNum)}
              className={`text-left p-3 rounded-lg border flex flex-col justify-between gap-2 transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[#121826] border-[#D4A359]'
                  : 'bg-[#090D15] border-[#1E2638] hover:border-[#2C3752]'
              }`}
            >
              <div className="w-full flex items-baseline justify-between">
                <span className="text-xs font-medium text-slate-400">{houseNum}. Ev</span>
                <span className="font-mono text-xl font-bold text-[#E5B869]">{bindu}</span>
              </div>
              <div className="w-full h-1 bg-[#1E2638] rounded-full overflow-hidden">
                <div
                  className={`h-full ${bindu >= 28 ? 'bg-emerald-400' : bindu < 25 ? 'bg-rose-400' : 'bg-[#D4A359]'}`}
                  style={{ width: `${Math.min(100, (bindu / 48) * 100)}%` }}
                />
              </div>
              <div className={`text-[11px] font-mono ${statusColor}`}>{statusLabel}</div>
            </button>
          );
        })}
      </div>

      {/* Discrete Heatmap Matrix */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
          <span>
            {selectedHouse
              ? `${selectedHouse}. Ev Seçili — Gezegenlerin bireysel Bindu katkıları vurgulanıyor`
              : 'Bhinnashtakavarga (0–8 Bindu Dağılım Matrisi)'}
          </span>
          <div className="flex items-center gap-3">
            <span className="text-rose-300">■ 0–2 Zayıf</span>
            <span className="text-slate-300">■ 3–4 Dengeli</span>
            <span className="text-sky-300">■ 5–6 Güçlü</span>
            <span className="text-emerald-300">■ 7–8 Zirve</span>
          </div>
        </div>

        <div className="overflow-x-auto border border-[#1E2638] rounded-lg">
          <table className="w-full text-left text-xs text-slate-300 border-collapse">
            <thead className="bg-[#090D15] text-[11px] font-mono text-slate-400 border-b border-[#1E2638]">
              <tr>
                <th className="py-2.5 px-4 font-medium">Gezegen</th>
                {Array.from({ length: 12 }, (_, i) => {
                  const h = i + 1;
                  return (
                    <th
                      key={i}
                      onClick={() => setSelectedHouse(selectedHouse === h ? null : h)}
                      className={`py-2.5 px-2 text-center font-medium cursor-pointer ${
                        selectedHouse === h ? 'text-[#E5B869]' : ''
                      }`}
                    >
                      {h}.Ev
                    </th>
                  );
                })}
                <th className="py-2.5 px-3 text-right font-medium">Top.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2638]/70 font-mono">
              {planetEntries.map(([planetName, row]) => {
                const rowSum = row.reduce((a, b) => a + b, 0);
                return (
                  <tr key={planetName}>
                    <td className="py-2 px-4 font-sans font-medium text-slate-100 whitespace-nowrap bg-[#090D15]/40">
                      {planetName}
                    </td>
                    {row.map((val, cIdx) => (
                      <td
                        key={cIdx}
                        onClick={() => setSelectedHouse(selectedHouse === cIdx + 1 ? null : cIdx + 1)}
                        className={`py-2 px-2 text-center border-l border-[#1E2638]/60 cursor-pointer transition-colors ${getHeatCellClass(
                          val,
                          selectedHouse === cIdx + 1
                        )}`}
                      >
                        {val}
                      </td>
                    ))}
                    <td className="py-2 px-3 text-right text-[#E5B869] font-semibold border-l border-[#1E2638]/60">
                      {rowSum}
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
