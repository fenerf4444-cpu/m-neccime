import React, { useState } from 'react';
import { VedicChartResult } from '../types';
import { ZODIAC_SIGNS } from '../services/astronomyEngine';
import { Layers } from 'lucide-react';

interface VedicKundaliChartProps {
  chart: VedicChartResult;
}

const BHAVA_MEANINGS: Record<number, { name: string; focus: string }> = {
  1: { name: 'Tanu Bhava (1. Ev · Lagna)', focus: 'Beden, mizaç, kimlik, yaşam yönelimi ve genel sağlık.' },
  2: { name: 'Dhana Bhava (2. Ev)', focus: 'Aile kökleri, birikimler, hitabet, ses ve beslenme.' },
  3: { name: 'Sahaja Bhava (3. Ev)', focus: 'Cesaret, girişim, kardeşler, kısa yolculuklar ve ellerle üretim.' },
  4: { name: 'Sukha Bhava (4. Ev)', focus: 'Yuva, anne, iç huzur, gayrimenkul ve kalp dinginliği.' },
  5: { name: 'Putra Bhava (5. Ev)', focus: 'Yaratıcı zeka, Purva Punya (geçmiş birikim), çocuklar ve eğitim.' },
  6: { name: 'Ripu Bhava (6. Ev)', focus: 'Hizmet, günlük disiplin, borçlar, sağlık direnci ve rakipleri aşma.' },
  7: { name: 'Kalatra Bhava (7. Ev)', focus: 'Evlilik, birebir ortaklıklar, denge ve dış dünya aynası.' },
  8: { name: 'Ayur Bhava (8. Ev)', focus: 'Dönüşüm, uzun ömür, miras, gizli ilimler ve psikolojik derinlik.' },
  9: { name: 'Dharma Bhava (9. Ev)', focus: 'Bilgelik, talih, öğretmenler, yüksek felsefe ve uzun yolculuklar.' },
  10: { name: 'Karma Bhava (10. Ev)', focus: 'Kariyer zirvesi, toplumsal statü, otorite ve eylemlerin meyvesi.' },
  11: { name: 'Labha Bhava (11. Ev)', focus: 'Büyük kazanımlar, sosyal çevre, idealler ve arzuların gerçekleşmesi.' },
  12: { name: 'Vyaya Bhava (12. Ev)', focus: 'Bilinçaltı, manevi özgürleşme (Moksha), uzak ülkeler ve inziva.' },
};

const SOUTH_INDIAN_GRID = [
  { signIndex: 11, signTr: 'Balık' },
  { signIndex: 0, signTr: 'Koç' },
  { signIndex: 1, signTr: 'Boğa' },
  { signIndex: 2, signTr: 'İkizler' },
  { signIndex: 10, signTr: 'Kova' },
  { center: true },
  { center: true },
  { signIndex: 3, signTr: 'Yengeç' },
  { signIndex: 9, signTr: 'Oğlak' },
  { center: true },
  { center: true },
  { signIndex: 4, signTr: 'Aslan' },
  { signIndex: 8, signTr: 'Yay' },
  { signIndex: 7, signTr: 'Akrep' },
  { signIndex: 6, signTr: 'Terazi' },
  { signIndex: 5, signTr: 'Başak' },
];

const NORTH_HOUSE_CENTERS: Record<number, { x: number; y: number; numX: number; numY: number; polygon: string }> = {
  1: { x: 250, y: 118, numX: 250, numY: 42, polygon: '250,10 370,130 250,250 130,130' },
  2: { x: 130, y: 74, numX: 130, numY: 32, polygon: '10,10 250,10 130,130' },
  3: { x: 64, y: 136, numX: 28, numY: 130, polygon: '10,10 130,130 10,250' },
  4: { x: 130, y: 250, numX: 46, numY: 254, polygon: '130,130 250,250 130,370 10,250' },
  5: { x: 64, y: 368, numX: 28, numY: 374, polygon: '10,250 130,370 10,490' },
  6: { x: 130, y: 430, numX: 130, numY: 472, polygon: '130,370 250,490 10,490' },
  7: { x: 250, y: 378, numX: 250, numY: 462, polygon: '250,250 370,370 250,490 130,370' },
  8: { x: 370, y: 430, numX: 370, numY: 472, polygon: '370,370 490,490 250,490' },
  9: { x: 436, y: 368, numX: 472, numY: 374, polygon: '490,250 490,490 370,370' },
  10: { x: 370, y: 250, numX: 454, numY: 254, polygon: '370,130 490,250 370,370 250,250' },
  11: { x: 436, y: 136, numX: 472, numY: 130, polygon: '490,10 490,250 370,130' },
  12: { x: 370, y: 74, numX: 370, numY: 32, polygon: '250,10 490,10 370,130' },
};

export const VedicKundaliChart: React.FC<VedicKundaliChartProps> = ({ chart }) => {
  const [chartType, setChartType] = useState<'D1' | 'D9' | 'D10'>('D1');
  const [kundaliStyle, setKundaliStyle] = useState<'north' | 'south'>('north');
  const [selectedHouse, setSelectedHouse] = useState<number>(1);

  const activeHouseLabels: Record<number, { label: string; isRetro?: boolean }[]> = {};
  for (let h = 1; h <= 12; h++) activeHouseLabels[h] = [];

  const activeSignLabels: Record<number, string[]> = {};
  for (let s = 0; s < 12; s++) activeSignLabels[s] = [];

  if (chartType === 'D1') {
    chart.d1Chart.forEach((p) => {
      activeHouseLabels[p.house]?.push({
        label: `${p.nameTr} ${p.siderealDegreeInSign}°`,
        isRetro: p.isRetrograde,
      });
      activeSignLabels[p.siderealSign.index]?.push(
        `${p.nameTr} ${p.siderealDegreeInSign}°${p.isRetrograde ? '℞' : ''}`
      );
    });
  } else {
    const entries = chartType === 'D9' ? chart.d9Chart : chart.d10Chart;
    entries.forEach((dp) => {
      activeHouseLabels[dp.house]?.push({ label: dp.planet });
      activeSignLabels[dp.sign.index]?.push(dp.planet);
    });
  }

  const activeLagnaSignIdx =
    chartType === 'D1'
      ? chart.lagna.siderealSign.index
      : chartType === 'D9'
      ? chart.d9LagnaSign.index
      : chart.d10LagnaSign.index;

  const chartTitle =
    chartType === 'D1'
      ? 'D1 Rasi (Temel Doğum)'
      : chartType === 'D9'
      ? 'D9 Navamsa (Ruh & Eş)'
      : 'D10 Dasamsa (Kariyer)';

  const selectedSignIdx = (activeLagnaSignIdx + selectedHouse - 1) % 12;
  const selectedSign = ZODIAC_SIGNS[selectedSignIdx];
  const selectedBhava = BHAVA_MEANINGS[selectedHouse];
  const planetsInSelectedHouse = activeHouseLabels[selectedHouse] || [];

  return (
    <div className="bg-[#0D111A] border border-[#1E2638] rounded-xl p-4 sm:p-5 flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-[#1E2638]">
        <div>
          <h2 className="font-cinzel text-base font-bold text-slate-100">
            Vedik Kundali ({chartTitle})
          </h2>
          <p className="text-xs font-mono text-slate-400">
            {chart.ayanamsaLabel} · Lagna: {ZODIAC_SIGNS[activeLagnaSignIdx].nameTr}
            {chartType === 'D1' ? ` ${chart.lagna.siderealDegreeInSign}°` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-[#07090E] p-1 rounded-lg border border-[#1E2638] text-xs">
            {(['D1', 'D9', 'D10'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setChartType(t)}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  chartType === t
                    ? 'bg-[#1E2638] text-[#E5B869]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setKundaliStyle(kundaliStyle === 'north' ? 'south' : 'north')}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-[#121826] border border-[#2B364F] text-slate-200 hover:border-[#D4A359] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5 text-[#D4A359]" />
            <span>{kundaliStyle === 'north' ? 'Kuzey Hint' : 'Güney Hint'}</span>
          </button>
        </div>
      </div>

      {kundaliStyle === 'north' ? (
        <div className="w-full max-w-[460px] mx-auto aspect-square">
          <svg viewBox="0 0 500 500" className="w-full h-full select-none" role="img" aria-label="Kuzey Hint Vedik Kundali">
            <rect x="10" y="10" width="480" height="480" fill="#07090E" stroke="#334155" strokeWidth="2" />

            {/* Clickable House Polygons */}
            {Array.from({ length: 12 }, (_, idx) => {
              const houseNum = idx + 1;
              const pos = NORTH_HOUSE_CENTERS[houseNum];
              const isSelected = selectedHouse === houseNum;
              return (
                <polygon
                  key={`poly-${houseNum}`}
                  points={pos.polygon}
                  fill={isSelected ? 'rgba(212, 163, 89, 0.11)' : 'transparent'}
                  onClick={() => setSelectedHouse(houseNum)}
                  className="cursor-pointer transition-colors hover:fill-[#D4A359]/10"
                />
              );
            })}

            <line x1="10" y1="10" x2="490" y2="490" stroke="#263147" strokeWidth="1.2" className="pointer-events-none" />
            <line x1="10" y1="490" x2="490" y2="10" stroke="#263147" strokeWidth="1.2" className="pointer-events-none" />
            <polygon points="250,10 490,250 250,490 10,250" fill="none" stroke="#D4A359" strokeWidth="1.2" strokeOpacity="0.65" className="pointer-events-none" />

            {Array.from({ length: 12 }, (_, idx) => {
              const houseNum = idx + 1;
              const pos = NORTH_HOUSE_CENTERS[houseNum];
              const signIdx = (activeLagnaSignIdx + idx) % 12;
              const signInfo = ZODIAC_SIGNS[signIdx];
              const items = activeHouseLabels[houseNum] || [];
              const startY = pos.y - ((items.length - 1) * 14) / 2;
              const isSelected = selectedHouse === houseNum;

              return (
                <g key={houseNum} className="pointer-events-none">
                  <text
                    x={pos.numX}
                    y={pos.numY}
                    textAnchor="middle"
                    fill={isSelected || houseNum === 1 ? '#E5B869' : '#64748B'}
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight={isSelected || houseNum === 1 ? '700' : '500'}
                  >
                    {houseNum === 1 ? `1·${signInfo.nameTr}` : `${houseNum}·${signInfo.symbol}`}
                  </text>
                  {items.map((item, pIdx) => (
                    <text
                      key={pIdx}
                      x={pos.x}
                      y={startY + pIdx * 15}
                      textAnchor="middle"
                      fill={item.isRetro ? '#FCA5A5' : '#E2E8F0'}
                      fontSize="11"
                      fontWeight="600"
                    >
                      {item.label}{item.isRetro ? ' ℞' : ''}
                    </text>
                  ))}
                </g>
              );
            })}
          </svg>
        </div>
      ) : (
        <div className="grid grid-cols-4 grid-rows-4 w-full max-w-[460px] mx-auto aspect-square border border-[#334155] bg-[#07090E] rounded-lg overflow-hidden text-xs">
          {SOUTH_INDIAN_GRID.map((cell, idx) => {
            if (cell.center) {
              if (idx === 5) {
                return (
                  <div
                    key={idx}
                    className="col-span-2 row-span-2 bg-[#090D15] flex flex-col items-center justify-center p-3 text-center border border-[#1E2638]"
                  >
                    <span className="font-cinzel text-[#E5B869] font-bold text-sm">
                      {chartTitle}
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono mt-1">
                      {chart.ayanamsaLabel}
                    </span>
                    <span className="text-[11px] text-slate-300 font-mono mt-1">
                      Lagna: {ZODIAC_SIGNS[activeLagnaSignIdx].nameTr}
                    </span>
                  </div>
                );
              }
              return null;
            }

            const signIdx = cell.signIndex!;
            const isLagna = signIdx === activeLagnaSignIdx;
            const houseFromLagna = ((signIdx - activeLagnaSignIdx + 12) % 12) + 1;
            const isSelected = selectedHouse === houseFromLagna;
            const planetsInSign = activeSignLabels[signIdx] || [];

            return (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedHouse(houseFromLagna)}
                className={`text-left p-2 border border-[#1E2638] flex flex-col justify-between transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#D4A359]/15'
                    : isLagna
                    ? 'bg-[#D4A359]/5'
                    : 'bg-[#07090E] hover:bg-[#121826]'
                }`}
              >
                <div className="w-full flex items-center justify-between text-[10px] font-mono">
                  <span className={isLagna || isSelected ? 'text-[#E5B869] font-bold' : 'text-slate-400'}>
                    {cell.signTr}
                  </span>
                  <span className="text-slate-500">{isLagna ? 'Lagna' : `${houseFromLagna}.`}</span>
                </div>
                <div className="space-y-0.5 my-auto w-full">
                  {planetsInSign.map((lbl, pIdx) => (
                    <span key={pIdx} className="block text-[11px] font-medium text-slate-200 truncate">
                      {lbl}
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Selected House Bhava Inspector */}
      <div className="mt-4 pt-3 border-t border-[#1E2638] text-xs space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-[#E5B869]">
            {selectedBhava.name} · {selectedSign.symbol} {selectedSign.nameTr} (Yönetici: {selectedSign.rulerTr})
          </span>
          <span className="font-mono text-slate-400">
            {planetsInSelectedHouse.length > 0
              ? planetsInSelectedHouse.map((x) => x.label).join(', ')
              : 'Bu evde gezegen yok'}
          </span>
        </div>
        <p className="text-slate-400">{selectedBhava.focus}</p>
      </div>

      {/* Panchanga 5-Limb Strip */}
      <div className="mt-3 pt-3 border-t border-[#1E2638] grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
        <div>
          <span className="text-[11px] text-slate-400 block">Tithi (Ay Günü)</span>
          <span className="font-medium text-slate-100">{chart.panchanga.tithiName}</span>
        </div>
        <div>
          <span className="text-[11px] text-slate-400 block">Nakshatra</span>
          <span className="font-medium text-[#E5B869]">
            {chart.panchanga.nakshatraName} (P.{chart.panchanga.nakshatraPada})
          </span>
        </div>
        <div>
          <span className="text-[11px] text-slate-400 block">Yoga</span>
          <span className="font-medium text-slate-100">{chart.panchanga.yogaName}</span>
        </div>
        <div>
          <span className="text-[11px] text-slate-400 block">Karana</span>
          <span className="font-medium text-slate-100">{chart.panchanga.karanaName}</span>
        </div>
        <div>
          <span className="text-[11px] text-slate-400 block">Vaara (Gün)</span>
          <span className="font-medium text-slate-100">{chart.panchanga.vaara.split(' ')[0]}</span>
        </div>
      </div>
    </div>
  );
};
