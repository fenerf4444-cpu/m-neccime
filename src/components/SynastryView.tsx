import React, { useState, useMemo } from 'react';
import { BirthInput, SavedBirthProfile } from '../types';
import { computeSynastryResult } from '../services/synastryEngine';
import { WesternChartSvg } from './WesternChartSvg';
import { Users, ShieldAlert } from 'lucide-react';

interface SynastryViewProps {
  primaryInput: BirthInput;
  savedProfiles: SavedBirthProfile[];
}

export const SynastryView: React.FC<SynastryViewProps> = ({ primaryInput, savedProfiles }) => {
  const alternative =
    savedProfiles.find(
      (p) =>
        p.input.name !== primaryInput.name ||
        p.input.birthDate !== primaryInput.birthDate ||
        p.input.birthTime !== primaryInput.birthTime
    )?.input || {
      name: 'Partner Haritası',
      birthDate: '1993-08-21',
      birthTime: '11:15',
      location: {
        city: 'Ankara',
        country: 'Türkiye',
        latitude: 39.9334,
        longitude: 32.8597,
        timezone: 3,
      },
      houseSystem: primaryInput.houseSystem,
      ayanamsa: primaryInput.ayanamsa,
    };

  const [partnerInput, setPartnerInput] = useState<BirthInput>(alternative);
  const [aspectFilter, setAspectFilter] = useState<'all' | 'Uyumlu' | 'Zorlayıcı'>('all');

  const synastry = useMemo(
    () => computeSynastryResult(primaryInput, partnerInput),
    [primaryInput, partnerInput]
  );

  const filteredAspects = synastry.crossAspects.filter(
    (a) => aspectFilter === 'all' || a.nature === aspectFilter
  );

  const { ashtakoota } = synastry;
  const scorePercent = Math.round((ashtakoota.totalPoints / ashtakoota.maxPoints) * 100);

  return (
    <div className="space-y-6">
      {/* Synastry Partner Control Bar */}
      <section className="bg-[#0D111A] border border-[#1E2638] rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-[#1E2638]">
          <div className="flex items-center gap-3">
            <Users className="w-5 h-5 text-[#D4A359] shrink-0" />
            <div>
              <h2 className="font-cinzel text-base sm:text-lg font-bold text-slate-100">
                Çift Harita Sinastrisi & Vedik Ashtakoota (36 Guna)
              </h2>
              <p className="text-xs text-slate-400">
                İç Halka: <strong className="text-slate-200">{primaryInput.name}</strong> · Dış Halka:{' '}
                <strong className="text-sky-300">{partnerInput.name}</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-400">Kayıtlı Profilden Seç:</span>
            {savedProfiles.map((prof) => {
              const isPartner =
                prof.input.name === partnerInput.name &&
                prof.input.birthDate === partnerInput.birthDate;
              return (
                <button
                  key={prof.id}
                  type="button"
                  onClick={() => setPartnerInput(prof.input)}
                  className={`px-3 py-1.5 rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                    isPartner
                      ? 'border-sky-400 bg-sky-500/10 text-sky-300'
                      : 'border-[#1E2638] bg-[#090D15] text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {prof.input.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Inline Quick Partner Editor */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <label htmlFor="partner-name" className="block text-slate-400 mb-1">
              Karşı Harita Etiketi
            </label>
            <input
              id="partner-name"
              type="text"
              value={partnerInput.name}
              onChange={(e) => setPartnerInput((prev) => ({ ...prev, name: e.target.value }))}
              className="w-full bg-[#07090E] border border-[#1E2638] rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-[#D4A359]"
            />
          </div>
          <div>
            <label htmlFor="partner-date" className="block text-slate-400 mb-1">
              Doğum Tarihi
            </label>
            <input
              id="partner-date"
              type="date"
              value={partnerInput.birthDate}
              onChange={(e) => setPartnerInput((prev) => ({ ...prev, birthDate: e.target.value }))}
              className="w-full bg-[#07090E] border border-[#1E2638] rounded-lg px-3 py-2 font-mono text-slate-100 focus:outline-none focus:border-[#D4A359]"
            />
          </div>
          <div>
            <label htmlFor="partner-time" className="block text-slate-400 mb-1">
              Doğum Saati
            </label>
            <input
              id="partner-time"
              type="time"
              value={partnerInput.birthTime}
              onChange={(e) => setPartnerInput((prev) => ({ ...prev, birthTime: e.target.value }))}
              className="w-full bg-[#07090E] border border-[#1E2638] rounded-lg px-3 py-2 font-mono text-slate-100 focus:outline-none focus:border-[#D4A359]"
            />
          </div>
        </div>
      </section>

      {/* Bi-Wheel Astrolabe + Ashtakoota Match */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6">
          <WesternChartSvg
            chart={synastry.personAChart}
            transitPlanets={synastry.personBChart.planets}
            outerLabel={partnerInput.name}
            synastryAspects={synastry.crossAspects}
            defaultShowTransitRing={true}
            titleOverride={`Bi-Wheel Sinastri (${primaryInput.name} & ${partnerInput.name})`}
          />
        </div>

        <div className="lg:col-span-6 space-y-5">
          {/* Vedic Ashtakoota Scoreboard */}
          <section className="bg-[#0D111A] border border-[#1E2638] rounded-xl p-5">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#1E2638]">
              <div>
                <h3 className="font-cinzel text-base font-bold text-slate-100">
                  Vedik Ashtakoota (36 Guna Ay Uyumu)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">{ashtakoota.verdict}</p>
              </div>
              <div className="text-right font-mono">
                <span className="text-2xl font-bold text-[#E5B869]">
                  {ashtakoota.totalPoints}
                </span>
                <span className="text-xs text-slate-400"> / {ashtakoota.maxPoints} (%{scorePercent})</span>
              </div>
            </div>

            {(ashtakoota.nadiDoshaPresent || ashtakoota.bhakootDoshaPresent) && (
              <div className="mt-3 p-3 rounded-lg bg-[#090D15] border border-[#1E2638] flex items-start gap-2 text-xs text-amber-300">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {ashtakoota.nadiDoshaPresent && 'Nadi Dosha (Aynı Nadi ekseni) aktif. '}
                  {ashtakoota.bhakootDoshaPresent && 'Bhakoot Dosha (Ay burcu gerilimi) aktif.'}
                </span>
              </div>
            )}

            <div className="divide-y divide-[#1E2638] mt-3">
              {ashtakoota.kootas.map((k) => (
                <div key={k.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <span className="font-semibold text-slate-100">{k.name}</span>{' '}
                    <span className="text-slate-400">· {k.subtitle}</span>
                    <div className="text-[11px] font-mono text-slate-400 truncate mt-0.5">
                      {k.personAValue} ↔ {k.personBValue}
                    </div>
                  </div>
                  <div className="text-right font-mono shrink-0">
                    <span className={k.points >= k.maxPoints * 0.6 ? 'text-emerald-400 font-semibold' : 'text-amber-300 font-semibold'}>
                      {k.points}
                    </span>
                    <span className="text-slate-500"> / {k.maxPoints}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Western Cross-Aspects List */}
          <section className="bg-[#0D111A] border border-[#1E2638] rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-[#1E2638]">
              <h3 className="font-cinzel text-base font-bold text-slate-100">
                Çapraz Sinastri Açıları ({filteredAspects.length})
              </h3>
              <div className="flex gap-1 p-1 bg-[#07090E] border border-[#1E2638] rounded-lg text-[11px]">
                {(['all', 'Uyumlu', 'Zorlayıcı'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setAspectFilter(f)}
                    className={`px-2 py-1 rounded font-medium cursor-pointer ${
                      aspectFilter === f ? 'bg-[#1E2638] text-[#E5B869]' : 'text-slate-400'
                    }`}
                  >
                    {f === 'all' ? 'Tümü' : f}
                  </button>
                ))}
              </div>
            </div>

            {filteredAspects.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">
                Seçilen filtrede dar orblu çapraz açı bulunamadı.
              </p>
            ) : (
              <div className="divide-y divide-[#1E2638] max-h-[320px] overflow-y-auto pr-1">
                {filteredAspects.slice(0, 18).map((asp, idx) => (
                  <div key={idx} className="py-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span className="font-medium text-slate-100">
                        <span className="font-mono text-[#E5B869]">{asp.personAPlanet.glyph}</span>{' '}
                        {asp.personAPlanet.nameTr} {asp.aspectSymbol}{' '}
                        <span className="font-mono text-sky-300">{asp.personBPlanet.glyph}</span>{' '}
                        {asp.personBPlanet.nameTr}
                      </span>
                      <span className="font-mono text-[11px]" style={{ color: asp.color }}>
                        {asp.aspectNameTr} · {asp.orb.toFixed(1)}°
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">{asp.interpretation}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
