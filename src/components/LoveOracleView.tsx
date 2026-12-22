import React, { useState, useMemo } from 'react';
import { BirthInput, SavedBirthProfile } from '../types';
import { buildSynastryNarrative, SynastryNarrativeReport } from '../services/fortuneNarrativeEngine';
import { PRESET_CITIES } from './BirthRitualForm';
import { Heart, ArrowRight, MapPin, Calendar } from 'lucide-react';

interface LoveOracleViewProps {
  primaryInput: BirthInput;
  savedProfiles: SavedBirthProfile[];
  onAskOracleLove: (report: SynastryNarrativeReport) => void;
}

export const LoveOracleView: React.FC<LoveOracleViewProps> = ({
  primaryInput,
  savedProfiles,
  onAskOracleLove,
}) => {
  const defaultPartner =
    savedProfiles.find(
      (p) =>
        p.input.name !== primaryInput.name ||
        p.input.birthDate !== primaryInput.birthDate
    )?.input || {
      name: 'Kalbimdeki Kişi',
      birthDate: '1993-08-21',
      birthTime: '14:00',
      location: PRESET_CITIES[0],
      houseSystem: 'placidus' as const,
      ayanamsa: 'lahiri' as const,
    };

  const [partnerName, setPartnerName] = useState(defaultPartner.name);
  const [partnerDate, setPartnerDate] = useState(defaultPartner.birthDate);
  const [partnerTime, setPartnerTime] = useState(defaultPartner.birthTime);
  const [unknownPartnerTime, setUnknownPartnerTime] = useState(true);
  const [partnerCity, setPartnerCity] = useState(defaultPartner.location.city);

  const partnerInput: BirthInput = useMemo(() => {
    const cityObj = PRESET_CITIES.find((c) => c.city === partnerCity) || PRESET_CITIES[0];
    return {
      name: partnerName.trim() || 'Karşı Taraf',
      birthDate: partnerDate,
      birthTime: unknownPartnerTime ? '12:00' : partnerTime || '12:00',
      location: cityObj,
      houseSystem: 'placidus',
      ayanamsa: 'lahiri',
    };
  }, [partnerName, partnerDate, partnerTime, unknownPartnerTime, partnerCity]);

  const narrative = useMemo(
    () => buildSynastryNarrative(primaryInput, partnerInput),
    [primaryInput, partnerInput]
  );

  return (
    <div className="space-y-6">
      {/* Partner Input Card */}
      <section className="bg-[#0D111A] border border-[#1E2638] rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#1E2638]">
          <div>
            <span className="text-xs text-[#D4A359] block">
              Gerçek Harita Çakışması & Ruhsal Uyum
            </span>
            <h1 className="font-cinzel text-2xl font-bold text-[#F6E3BC] mt-0.5">
              İki Kalbin Küredeki Buluşması
            </h1>
          </div>

          <button
            type="button"
            onClick={() => onAskOracleLove(narrative)}
            className="px-4 py-2.5 rounded-lg bg-[#D4A359] hover:bg-[#E5B869] text-[#07090E] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Müneccime İkimizi Anlatsın</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="partner-name" className="block text-xs font-medium text-slate-300 mb-1.5">
              Karşı Tarafın Adı
            </label>
            <input
              id="partner-name"
              type="text"
              value={partnerName}
              onChange={(e) => setPartnerName(e.target.value)}
              className="w-full bg-[#07090E] border border-[#1E2638] rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-[#D4A359]"
            />
          </div>

          <div>
            <label htmlFor="partner-date" className="text-xs font-medium text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#D4A359]" />
              <span>Doğum Günü</span>
            </label>
            <input
              id="partner-date"
              type="date"
              value={partnerDate}
              onChange={(e) => setPartnerDate(e.target.value)}
              className="w-full bg-[#07090E] border border-[#1E2638] rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-[#D4A359]"
            />
          </div>

          <div>
            <label htmlFor="partner-city" className="text-xs font-medium text-slate-300 mb-1.5 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#D4A359]" />
              <span>Doğduğu Şehir</span>
            </label>
            <select
              id="partner-city"
              value={partnerCity}
              onChange={(e) => setPartnerCity(e.target.value)}
              className="w-full bg-[#07090E] border border-[#1E2638] rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-[#D4A359]"
            >
              {PRESET_CITIES.map((c) => (
                <option key={c.city} value={c.city} className="bg-[#0D111A]">
                  {c.city}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="partner-time" className="block text-xs font-medium text-slate-300 mb-1.5">
              Doğum Saati
            </label>
            <input
              id="partner-time"
              type="time"
              value={partnerTime}
              onChange={(e) => setPartnerTime(e.target.value)}
              disabled={unknownPartnerTime}
              className="w-full bg-[#07090E] border border-[#1E2638] rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-[#D4A359] disabled:opacity-40"
            />
            <label className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={unknownPartnerTime}
                onChange={(e) => setUnknownPartnerTime(e.target.checked)}
                className="accent-[#D4A359]"
              />
              <span>Saatini bilmiyorum</span>
            </label>
          </div>
        </div>
      </section>

      {/* Narrative Compatibility Result — ZERO raw numbers */}
      <section className="bg-[#0D111A] border border-[#1E2638] rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3 pb-4 border-b border-[#1E2638]">
          <Heart className="w-5 h-5 text-[#E5B869] shrink-0" />
          <div>
            <span className="text-xs text-slate-400 block">
              {narrative.personAName} · {narrative.personBName}
            </span>
            <h2 className="font-cinzel text-xl font-bold text-[#F6E3BC]">
              {narrative.headline}
            </h2>
          </div>
        </div>

        <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-prose">
          {narrative.chemistrySummary}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <div className="space-y-3">
            <h3 className="font-cinzel text-sm font-bold text-emerald-300">
              Sizi Birbirinize Çeken Güçler
            </h3>
            <ul className="space-y-2.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
              {narrative.strengths.map((s, idx) => (
                <li key={idx} className="pb-2.5 border-b border-[#1E2638] last:border-b-0">
                  {s}
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="font-cinzel text-sm font-bold text-amber-300">
              İncelik ve Sabır İsteyen Alanlar
            </h3>
            <ul className="space-y-2.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
              {narrative.watchOuts.map((w, idx) => (
                <li key={idx} className="pb-2.5 border-b border-[#1E2638] last:border-b-0">
                  {w}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="pt-4 border-t border-[#1E2638]">
          <p className="text-sm text-[#E5B869] leading-relaxed">
            Kader Mesajı: {narrative.fateMessage}
          </p>
        </div>
      </section>
    </div>
  );
};
