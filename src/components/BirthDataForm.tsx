import React, { useState, useEffect } from 'react';
import { BirthInput, LocationCoordinates, SavedBirthProfile, AstronomicalTelemetry } from '../types';
import { MapPin, Calendar, Clock, SlidersHorizontal, BookmarkPlus, Trash2, Check } from 'lucide-react';

interface BirthDataFormProps {
  currentInput: BirthInput;
  telemetry: AstronomicalTelemetry;
  savedProfiles: SavedBirthProfile[];
  onCalculate: (data: BirthInput) => void;
  onSaveProfile: (data: BirthInput) => void;
  onDeleteProfile: (id: string) => void;
  isExpanded: boolean;
  onToggleExpand: () => void;
}

const PRESET_CITIES: LocationCoordinates[] = [
  { city: 'İstanbul', country: 'Türkiye', latitude: 41.0082, longitude: 28.9784, timezone: 3 },
  { city: 'Ankara', country: 'Türkiye', latitude: 39.9334, longitude: 32.8597, timezone: 3 },
  { city: 'İzmir', country: 'Türkiye', latitude: 38.4237, longitude: 27.1428, timezone: 3 },
  { city: 'Antalya', country: 'Türkiye', latitude: 36.8969, longitude: 30.7133, timezone: 3 },
  { city: 'Bursa', country: 'Türkiye', latitude: 40.1885, longitude: 29.0610, timezone: 3 },
  { city: 'Adana', country: 'Türkiye', latitude: 37.0000, longitude: 35.3213, timezone: 3 },
  { city: 'Trabzon', country: 'Türkiye', latitude: 41.0027, longitude: 39.7168, timezone: 3 },
  { city: 'Gaziantep', country: 'Türkiye', latitude: 37.0662, longitude: 37.3833, timezone: 3 },
  { city: 'Londra', country: 'Birleşik Krallık', latitude: 51.5074, longitude: -0.1278, timezone: 0 },
  { city: 'Berlin', country: 'Almanya', latitude: 52.5200, longitude: 13.4050, timezone: 1 },
  { city: 'Paris', country: 'Fransa', latitude: 48.8566, longitude: 2.3522, timezone: 1 },
  { city: 'New York', country: 'ABD', latitude: 40.7128, longitude: -74.0060, timezone: -5 },
  { city: 'Tokyo', country: 'Japonya', latitude: 35.6762, longitude: 139.6503, timezone: 9 },
];

export const BirthDataForm: React.FC<BirthDataFormProps> = ({
  currentInput,
  telemetry,
  savedProfiles,
  onCalculate,
  onSaveProfile,
  onDeleteProfile,
  isExpanded,
  onToggleExpand,
}) => {
  const [name, setName] = useState(currentInput.name);
  const [birthDate, setBirthDate] = useState(currentInput.birthDate);
  const [birthTime, setBirthTime] = useState(currentInput.birthTime);
  const [selectedCity, setSelectedCity] = useState(currentInput.location.city);
  const [customLat, setCustomLat] = useState(currentInput.location.latitude);
  const [customLon, setCustomLon] = useState(currentInput.location.longitude);
  const [customTz, setCustomTz] = useState(currentInput.location.timezone);
  const [isCustomLoc, setIsCustomLoc] = useState(
    !PRESET_CITIES.some((c) => c.city === currentInput.location.city)
  );
  const [houseSystem, setHouseSystem] = useState(currentInput.houseSystem);
  const [ayanamsa, setAyanamsa] = useState(currentInput.ayanamsa);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setName(currentInput.name);
    setBirthDate(currentInput.birthDate);
    setBirthTime(currentInput.birthTime);
    setSelectedCity(currentInput.location.city);
    setCustomLat(currentInput.location.latitude);
    setCustomLon(currentInput.location.longitude);
    setCustomTz(currentInput.location.timezone);
    setHouseSystem(currentInput.houseSystem);
    setAyanamsa(currentInput.ayanamsa);
    setIsCustomLoc(!PRESET_CITIES.some((c) => c.city === currentInput.location.city));
  }, [currentInput]);

  const buildPayload = (): BirthInput => {
    const matched = PRESET_CITIES.find((c) => c.city === selectedCity);
    const location: LocationCoordinates = {
      city: isCustomLoc ? 'Özel Koordinat' : selectedCity,
      country: isCustomLoc ? 'Özel' : matched?.country || 'Türkiye',
      latitude: Number(customLat) || 41.0082,
      longitude: Number(customLon) || 28.9784,
      timezone: Number(customTz) || 0,
    };

    return {
      name: name.trim() || 'Kozmik Yolcu',
      birthDate,
      birthTime,
      location,
      houseSystem,
      ayanamsa,
    };
  };

  const handleCityChange = (cityName: string) => {
    setSelectedCity(cityName);
    const found = PRESET_CITIES.find((c) => c.city === cityName);
    if (found) {
      setCustomLat(found.latitude);
      setCustomLon(found.longitude);
      setCustomTz(found.timezone);
      setIsCustomLoc(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCalculate(buildPayload());
  };

  const handleSave = () => {
    const payload = buildPayload();
    onCalculate(payload);
    onSaveProfile(payload);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <section className="bg-[#0D111A] border border-[#1E2638] rounded-xl overflow-hidden">
      {/* Compact Observatory Summary Ribbon */}
      <div className="px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 border-b border-[#1E2638]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
          <h1 className="font-cinzel text-base sm:text-lg font-bold text-slate-100 truncate">
            {currentInput.name}
          </h1>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="text-xs font-mono text-slate-300">
            {currentInput.birthDate} {currentInput.birthTime}
          </span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="text-xs text-slate-400">
            {currentInput.location.city} ({currentInput.location.latitude.toFixed(2)}°N, {currentInput.location.longitude.toFixed(2)}°E)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-slate-400">
          <span className="hidden lg:inline">
            JD <strong className="text-slate-200">{telemetry.julianDay.toFixed(4)}</strong>
          </span>
          <span className="hidden xl:inline">
            LST <strong className="text-slate-200">{telemetry.lstDeg.toFixed(2)}°</strong>
          </span>
          <span className="hidden sm:inline">
            {telemetry.houseSystemLabel} · {telemetry.ayanamsaLabel} ({telemetry.ayanamsaDeg.toFixed(2)}°)
          </span>
          <button
            type="button"
            onClick={onToggleExpand}
            className="px-3 py-1.5 rounded-lg border border-[#2B364F] bg-[#121826] hover:border-[#D4A359] text-slate-200 font-sans text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#D4A359]" />
            <span>{isExpanded ? 'Paneli Daralt' : 'Bilgileri Düzenle & Profiller'}</span>
          </button>
        </div>
      </div>

      {/* Expandable Parameter Console */}
      {isExpanded && (
        <div className="p-4 sm:p-6 space-y-5 bg-[#0A0E15]">
          {/* Saved Profiles Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#1E2638]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-400 mr-1">Kayıtlı Profiller:</span>
              {savedProfiles.map((prof) => {
                const isSelected =
                  prof.input.name === currentInput.name &&
                  prof.input.birthDate === currentInput.birthDate &&
                  prof.input.birthTime === currentInput.birthTime;

                return (
                  <div
                    key={prof.id}
                    className={`inline-flex items-center rounded-lg border text-xs transition-colors ${
                      isSelected
                        ? 'border-[#D4A359] bg-[#D4A359]/10 text-[#E5B869]'
                        : 'border-[#1E2638] bg-[#121826] text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onCalculate(prof.input)}
                      className="px-3 py-1.5 font-medium whitespace-nowrap cursor-pointer"
                    >
                      {prof.input.name}
                    </button>
                    {savedProfiles.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteProfile(prof.id)}
                        title="Profili Sil"
                        aria-label={`${prof.input.name} profilini sil`}
                        className="pr-2 pl-1 py-1.5 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleSave}
              className="px-3 py-1.5 rounded-lg border border-[#2B364F] bg-[#121826] hover:border-[#D4A359] text-xs font-medium text-slate-200 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {savedNotice ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-300">Profil Kaydedildi</span>
                </>
              ) : (
                <>
                  <BookmarkPlus className="w-3.5 h-3.5 text-[#D4A359]" />
                  <span>Bu Haritayı Kaydet</span>
                </>
              )}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label htmlFor="birth-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                  İsim / Harita Etiketi
                </label>
                <input
                  id="birth-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Örn: Aslı Yılmaz"
                  className="w-full bg-[#07090E] border border-[#1E2638] rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-[#D4A359] transition-colors"
                />
              </div>

              <div>
                <label htmlFor="birth-date" className="block text-xs font-medium text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#D4A359]" />
                  <span>Doğum Tarihi</span>
                </label>
                <input
                  id="birth-date"
                  type="date"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="w-full bg-[#07090E] border border-[#1E2638] rounded-lg px-3 py-2 text-sm font-mono text-slate-100 focus:outline-none focus:border-[#D4A359] transition-colors"
                />
              </div>

              <div>
                <label htmlFor="birth-time" className="block text-xs font-medium text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#D4A359]" />
                  <span>Doğum Saati (24s)</span>
                </label>
                <input
                  id="birth-time"
                  type="time"
                  value={birthTime}
                  onChange={(e) => setBirthTime(e.target.value)}
                  className="w-full bg-[#07090E] border border-[#1E2638] rounded-lg px-3 py-2 text-sm font-mono text-slate-100 focus:outline-none focus:border-[#D4A359] transition-colors"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="birth-city" className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#D4A359]" />
                    <span>Doğum Yeri</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsCustomLoc(!isCustomLoc)}
                    className="text-[11px] text-[#D4A359] hover:text-[#E5B869] cursor-pointer"
                  >
                    {isCustomLoc ? 'Şehir Listesi' : 'Manuel Enlem/Boylam'}
                  </button>
                </div>

                {!isCustomLoc ? (
                  <select
                    id="birth-city"
                    value={selectedCity}
                    onChange={(e) => handleCityChange(e.target.value)}
                    className="w-full bg-[#07090E] border border-[#1E2638] rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-[#D4A359] transition-colors"
                  >
                    {PRESET_CITIES.map((c) => (
                      <option key={c.city} value={c.city} className="bg-[#0D111A]">
                        {c.city} ({c.country}) · UTC{c.timezone >= 0 ? `+${c.timezone}` : c.timezone}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="grid grid-cols-3 gap-1.5">
                    <input
                      type="number"
                      step="0.0001"
                      aria-label="Enlem"
                      placeholder="Enlem"
                      value={customLat}
                      onChange={(e) => setCustomLat(Number(e.target.value))}
                      className="bg-[#07090E] border border-[#1E2638] rounded-lg px-2 py-2 text-xs font-mono text-slate-100 focus:outline-none focus:border-[#D4A359]"
                    />
                    <input
                      type="number"
                      step="0.0001"
                      aria-label="Boylam"
                      placeholder="Boylam"
                      value={customLon}
                      onChange={(e) => setCustomLon(Number(e.target.value))}
                      className="bg-[#07090E] border border-[#1E2638] rounded-lg px-2 py-2 text-xs font-mono text-slate-100 focus:outline-none focus:border-[#D4A359]"
                    />
                    <input
                      type="number"
                      step="0.5"
                      aria-label="Saat Dilimi UTC"
                      placeholder="UTC"
                      value={customTz}
                      onChange={(e) => setCustomTz(Number(e.target.value))}
                      className="bg-[#07090E] border border-[#1E2638] rounded-lg px-2 py-2 text-xs font-mono text-slate-100 focus:outline-none focus:border-[#D4A359]"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-[#1E2638] items-end">
              <div>
                <label htmlFor="house-system" className="block text-xs font-medium text-slate-400 mb-1.5">
                  Ev Sistemi (House System)
                </label>
                <select
                  id="house-system"
                  value={houseSystem}
                  onChange={(e) => setHouseSystem(e.target.value as BirthInput['houseSystem'])}
                  className="w-full bg-[#07090E] border border-[#1E2638] rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-[#D4A359]"
                >
                  <option value="placidus">Placidus (Gerçek Yarı-Yay Hesabı)</option>
                  <option value="whole_sign">Whole Sign (Tüm Burç · Helenistik & Vedik)</option>
                  <option value="equal">Equal House (Eşit 30° Evler)</option>
                </select>
              </div>

              <div>
                <label htmlFor="ayanamsa-model" className="block text-xs font-medium text-slate-400 mb-1.5">
                  Vedik Ayanamsa Modeli
                </label>
                <select
                  id="ayanamsa-model"
                  value={ayanamsa}
                  onChange={(e) => setAyanamsa(e.target.value as BirthInput['ayanamsa'])}
                  className="w-full bg-[#07090E] border border-[#1E2638] rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-[#D4A359]"
                >
                  <option value="lahiri">Lahiri (Chitra Paksha · Standart)</option>
                  <option value="raman">B.V. Raman</option>
                  <option value="kp">Krishnamurti Paddhati (KP)</option>
                </select>
              </div>

              <div>
                <button
                  type="submit"
                  className="w-full bg-[#D4A359] hover:bg-[#E5B869] text-[#07090E] font-semibold text-sm py-2 px-4 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  Haritayı Hesapla
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};
