import React, { useState } from 'react';
import { VimshottariPeriod } from '../types';
import { ChevronDown, ChevronRight } from 'lucide-react';

interface VimshottariDasaViewerProps {
  periods: VimshottariPeriod[];
}

export const VimshottariDasaViewer: React.FC<VimshottariDasaViewerProps> = ({ periods }) => {
  const activeIdx = periods.findIndex((p) => p.isActive);
  const [expandedIndex, setExpandedIndex] = useState<number | null>(activeIdx !== -1 ? activeIdx : 0);

  const activeMahadasa = periods.find((p) => p.isActive) || periods[0];
  const activeBhukti = activeMahadasa?.subPeriods.find((sp) => sp.isActive);

  return (
    <div className="bg-[#0D111A] border border-[#1E2638] rounded-xl p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#1E2638]">
        <div>
          <h2 className="font-cinzel text-base sm:text-lg font-bold text-slate-100">
            Vimshottari Dasa Zaman Çizelgesi (120 Yıllık Döngü)
          </h2>
          <p className="text-xs text-slate-400">
            Doğum Ay Nakshatrasının yöneticisinden başlayan Mahadasa ve Antardasa (Bhukti) periyotları
          </p>
        </div>
      </div>

      {/* Active Cosmic Period Banner */}
      {activeMahadasa && (
        <div className="p-4 rounded-lg bg-[#090D15] border border-[#D4A359]/40 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-mono text-[#E5B869]">
              Aktif Kozmik Dönem · İlerleme %{activeMahadasa.progressPercent}
            </span>
            <h3 className="text-base sm:text-lg font-bold text-slate-100">
              {activeMahadasa.lordTr} Mahadasa
              {activeBhukti ? ` · ${activeBhukti.bhuktiLordTr} Antardasa` : ''}
            </h3>
            {activeBhukti && (
              <p className="text-xs font-mono text-slate-400">
                Aktif Bhukti Aralığı: {activeBhukti.startDate} → {activeBhukti.endDate}
              </p>
            )}
          </div>

          <div className="text-left sm:text-right font-mono text-xs space-y-1.5 min-w-[200px]">
            <div className="text-slate-200">
              {activeMahadasa.startDate} → {activeMahadasa.endDate}
            </div>
            <div className="w-full h-1.5 bg-[#1E2638] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#D4A359] rounded-full"
                style={{ width: `${activeMahadasa.progressPercent}%` }}
              />
            </div>
            <div className="text-[11px] text-slate-400">
              Süre: {activeMahadasa.years} Yıl
            </div>
          </div>
        </div>
      )}

      {/* 9 Mahadasas Accordion */}
      <div className="divide-y divide-[#1E2638] border border-[#1E2638] rounded-lg overflow-hidden">
        {periods.map((period, idx) => {
          const isExpanded = expandedIndex === idx;
          return (
            <div key={period.lord} className={period.isActive ? 'bg-[#121826]/60' : 'bg-[#090D15]'}>
              <button
                type="button"
                onClick={() => setExpandedIndex(isExpanded ? null : idx)}
                className="w-full px-4 py-3 flex items-center justify-between gap-4 text-left hover:bg-[#121826] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4 text-[#D4A359] shrink-0" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                  )}
                  <span className="font-semibold text-sm text-slate-100 truncate">
                    {period.lordTr}
                  </span>
                  {period.isActive && (
                    <span className="text-xs font-mono text-[#E5B869] shrink-0">
                      · Aktif Dönem
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-5 text-xs font-mono text-slate-400 shrink-0">
                  <span>{period.years} Yıl</span>
                  <span className="hidden sm:inline">
                    {period.startDate} — {period.endDate}
                  </span>
                </div>
              </button>

              {isExpanded && (
                <div className="px-4 pb-4 pt-2 border-t border-[#1E2638]/70 bg-[#07090E] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {period.subPeriods.map((bhukti, bIdx) => (
                    <div
                      key={bIdx}
                      className={`px-3 py-2 rounded-lg border text-xs font-mono flex items-center justify-between gap-2 ${
                        bhukti.isActive
                          ? 'border-[#D4A359] bg-[#D4A359]/10 text-[#E5B869]'
                          : 'border-[#1E2638] bg-[#0D111A] text-slate-300'
                      }`}
                    >
                      <span className="font-medium truncate">{bhukti.bhuktiLordTr}</span>
                      <span className="text-[11px] text-slate-400 shrink-0">
                        {bhukti.startDate.slice(0, 7)} → {bhukti.endDate.slice(0, 7)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
