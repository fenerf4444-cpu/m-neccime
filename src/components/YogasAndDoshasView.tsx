import React, { useState } from 'react';
import { VedicYogaInfo, VedicDoshaInfo } from '../types';

interface YogasAndDoshasViewProps {
  yogas: VedicYogaInfo[];
  doshas: VedicDoshaInfo[];
}

export const YogasAndDoshasView: React.FC<YogasAndDoshasViewProps> = ({ yogas, doshas }) => {
  const [yogaFilter, setYogaFilter] = useState<'active' | 'all'>('active');

  const activeYogasCount = yogas.filter((y) => y.isPresent).length;
  const visibleYogas = yogaFilter === 'active' ? yogas.filter((y) => y.isPresent) : yogas;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Yogas Column */}
      <section className="bg-[#0D111A] border border-[#1E2638] rounded-xl p-4 sm:p-6 flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-[#1E2638]">
          <div>
            <h2 className="font-cinzel text-base font-bold text-slate-100">
              Vedik Yogalar ({activeYogasCount} Aktif)
            </h2>
            <p className="text-xs text-slate-400">
              Raja, Dhana, Mahapurusha ve Viparita gezegen kombinasyonları
            </p>
          </div>

          <div className="flex bg-[#07090E] p-1 rounded-lg border border-[#1E2638] text-xs">
            <button
              type="button"
              onClick={() => setYogaFilter('active')}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                yogaFilter === 'active' ? 'bg-[#1E2638] text-[#E5B869]' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Aktif ({activeYogasCount})
            </button>
            <button
              type="button"
              onClick={() => setYogaFilter('all')}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                yogaFilter === 'all' ? 'bg-[#1E2638] text-[#E5B869]' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Tümü ({yogas.length})
            </button>
          </div>
        </div>

        {visibleYogas.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-400 border border-dashed border-[#1E2638] rounded-lg">
            Bu haritada klasik temel Raja/Mahapurusha yogaları aktif değil. Tüm listeyi görmek için &quot;Tümü&quot; sekmesini seçebilirsiniz.
          </div>
        ) : (
          <div className="divide-y divide-[#1E2638]">
            {visibleYogas.map((yoga) => (
              <div key={yoga.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-sm font-semibold text-slate-100">{yoga.name}</h3>
                  <span
                    className={`text-[11px] font-mono shrink-0 ${
                      yoga.isPresent ? 'text-emerald-400' : 'text-slate-500'
                    }`}
                  >
                    {yoga.isPresent ? `✓ Aktif · ${yoga.type}` : `Pasif · ${yoga.type}`}
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{yoga.description}</p>
                {yoga.isPresent && (
                  <p className="text-xs text-slate-200 leading-relaxed">
                    <strong className="text-[#E5B869] font-medium">Etki:</strong> {yoga.result}
                  </p>
                )}
                <div className="text-[11px] font-mono text-slate-400">
                  Gezegenler: {yoga.planetsInvolved.join(' · ')}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Doshas Column */}
      <section className="bg-[#0D111A] border border-[#1E2638] rounded-xl p-4 sm:p-6 flex flex-col">
        <div className="pb-4 mb-4 border-b border-[#1E2638]">
          <h2 className="font-cinzel text-base font-bold text-slate-100">
            Dosha Analizi ve Nötralizasyon (Bhanga)
          </h2>
          <p className="text-xs text-slate-400">
            Manglik, Kal Sarpa ve Satürn-Ay yerleşimi denge değerlendirmesi
          </p>
        </div>

        <div className="divide-y divide-[#1E2638]">
          {doshas.map((dosha) => {
            const statusText = !dosha.isPresent
              ? 'Yok'
              : dosha.isCancelled
              ? 'İptal (Bhanga)'
              : `Mevcut · ${dosha.severity}`;
            const statusColor = !dosha.isPresent
              ? 'text-slate-400'
              : dosha.isCancelled
              ? 'text-emerald-400'
              : 'text-amber-400';

            return (
              <div key={dosha.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-sm font-semibold text-slate-100">{dosha.name}</h3>
                  <span className={`text-xs font-mono shrink-0 ${statusColor}`}>
                    {statusText}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{dosha.description}</p>
                <div className="text-xs text-slate-400">
                  <strong className="text-slate-200 font-medium">Önerilen Denge Pratiği:</strong> {dosha.remedy}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
