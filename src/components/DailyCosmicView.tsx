import React, { useState } from 'react';
import { DailyCosmicOverview, PersonalTransitAspect } from '../types';
import { StreakState } from '../services/dailyTransits';
import {
  Sun,
  Moon,
  Clock,
  Compass,
  Heart,
  Briefcase,
  Activity,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from 'lucide-react';

interface DailyCosmicViewProps {
  weather: DailyCosmicOverview;
  personalTransits: PersonalTransitAspect[];
  streak: StreakState;
  userName: string;
  targetDate: Date;
  onChangeTargetDate: (next: Date) => void;
}

const MoonPhaseDial: React.FC<{ angle: number }> = ({ angle }) => {
  const rad = (angle * Math.PI) / 180;
  const rx = Math.abs(Math.cos(rad)) * 18;
  const isWaxing = angle <= 180;
  const sweepOuter = isWaxing ? 1 : 0;
  const sweepInner =
    angle < 90 || (angle > 180 && angle < 270) ? (isWaxing ? 0 : 1) : isWaxing ? 1 : 0;

  return (
    <svg viewBox="0 0 48 48" className="w-11 h-11 shrink-0" aria-hidden="true">
      <circle cx="24" cy="24" r="19" fill="#07090E" stroke="#1E2638" strokeWidth="1.5" />
      <circle cx="24" cy="24" r="18" fill="#0B0F18" />
      {angle >= 5 && angle <= 355 && (
        <path
          d={`M 24 6 A 18 18 0 0 ${sweepOuter} 24 42 A ${rx.toFixed(2)} 18 0 0 ${sweepInner} 24 6 Z`}
          fill="#E5B869"
          opacity="0.92"
        />
      )}
      <circle cx="24" cy="24" r="18" fill="none" stroke="#D4A359" strokeWidth="0.8" strokeOpacity="0.45" />
    </svg>
  );
};

export const DailyCosmicView: React.FC<DailyCosmicViewProps> = ({
  weather,
  personalTransits,
  streak,
  userName,
  targetDate,
  onChangeTargetDate,
}) => {
  const [selectedSign, setSelectedSign] = useState<string>('all');

  const filteredHoroscopes =
    selectedSign === 'all'
      ? weather.horoscopes
      : weather.horoscopes.filter((h) => h.signId === selectedSign);

  const shiftDays = (delta: number) => {
    const next = new Date(targetDate.getTime() + delta * 86400000);
    onChangeTargetDate(next);
  };

  const handleDateInput = (val: string) => {
    if (!val) return;
    const [y, m, d] = val.split('-').map(Number);
    const next = new Date(targetDate.getTime());
    next.setFullYear(y, m - 1, d);
    onChangeTargetDate(next);
  };

  const handleTimeInput = (val: string) => {
    if (!val) return;
    const [h, min] = val.split(':').map(Number);
    const next = new Date(targetDate.getTime());
    next.setHours(h, min, 0, 0);
    onChangeTargetDate(next);
  };

  const isLiveToday =
    new Date().toDateString() === targetDate.toDateString();

  // Proportional 24h Solar Day Bar
  const srPct = Math.max(0, Math.min(100, (weather.muhurtas.sunriseMin / 1440) * 100));
  const ssPct = Math.max(srPct + 5, Math.min(100, (weather.muhurtas.sunsetMin / 1440) * 100));
  const solarNoonPct = (srPct + ssPct) / 2;
  const targetMins = targetDate.getHours() * 60 + targetDate.getMinutes();
  const curTimePct = Math.max(0, Math.min(100, (targetMins / 1440) * 100));

  return (
    <div className="space-y-6">
      {/* Observatory Sky Overview + Time-Machine Scrubber */}
      <section className="bg-[#0D111A] border border-[#1E2638] rounded-xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#1E2638]">
          <div>
            <p className="text-xs font-mono text-slate-400">
              Gök Kubbe Gözlemi · {weather.currentTimeStr} · {streak.currentStreak}. gün ({streak.milestoneTitle})
            </p>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-100 font-cinzel mt-1">
              {weather.currentDate}
            </h2>
          </div>

          {/* Sky Time-Machine Scrubber */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => shiftDays(-1)}
              title="1 gün geri"
              aria-label="1 gün geri"
              className="p-2 rounded-lg border border-[#1E2638] bg-[#07090E] text-slate-300 hover:border-[#D4A359] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <input
              type="date"
              aria-label="Gözlem Tarihi"
              value={weather.targetIsoDate}
              onChange={(e) => handleDateInput(e.target.value)}
              className="bg-[#07090E] border border-[#1E2638] rounded-lg px-2.5 py-1.5 font-mono text-slate-100 focus:outline-none focus:border-[#D4A359]"
            />

            <input
              type="time"
              aria-label="Gözlem Saati"
              value={`${String(targetDate.getHours()).padStart(2, '0')}:${String(targetDate.getMinutes()).padStart(2, '0')}`}
              onChange={(e) => handleTimeInput(e.target.value)}
              className="bg-[#07090E] border border-[#1E2638] rounded-lg px-2.5 py-1.5 font-mono text-slate-100 focus:outline-none focus:border-[#D4A359]"
            />

            <button
              type="button"
              onClick={() => shiftDays(1)}
              title="1 gün ileri"
              aria-label="1 gün ileri"
              className="p-2 rounded-lg border border-[#1E2638] bg-[#07090E] text-slate-300 hover:border-[#D4A359] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {!isLiveToday && (
              <button
                type="button"
                onClick={() => onChangeTargetDate(new Date())}
                className="px-3 py-1.5 rounded-lg bg-[#D4A359] text-[#07090E] font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Şimdi</span>
              </button>
            )}
          </div>
        </div>

        {/* Sun / Moon + 4 Astronomical Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 py-5 border-b border-[#1E2638]">
          <div className="flex items-center gap-3.5">
            <MoonPhaseDial angle={weather.moonPhaseAngle} />
            <div>
              <span className="text-[11px] font-mono text-slate-400 block">Ay Fazı & Konak</span>
              <span className="text-sm font-semibold text-slate-100 block mt-0.5">
                {weather.moonPhaseName}
              </span>
              <span className="text-xs font-mono text-[#E5B869]">
                %{weather.moonIlluminationPercent} Işık · {weather.moonNakshatra}
              </span>
            </div>
          </div>

          <div>
            <span className="text-[11px] font-mono text-slate-400 block">Güneş & Ay Burcu</span>
            <div className="flex items-center gap-3 mt-1 text-sm font-semibold text-slate-100">
              <span className="flex items-center gap-1.5">
                <Sun className="w-4 h-4 text-[#D4A359]" /> {weather.sunSign}
              </span>
              <span className="text-slate-600">·</span>
              <span className="flex items-center gap-1.5">
                <Moon className="w-4 h-4 text-sky-300" /> {weather.moonSign}
              </span>
            </div>
            <span className="text-xs text-slate-400 block mt-0.5">
              Hakim Element: {weather.dominantElement}
            </span>
          </div>

          <div>
            <span className="text-[11px] font-mono text-slate-400 block">Frekans & Renk Uyum</span>
            <span className="text-lg font-bold text-[#E5B869] font-mono block mt-0.5">
              Sayı {weather.cosmicLuckyNumber}
            </span>
            <span className="text-xs text-slate-400 block">{weather.cosmicEnergyColor}</span>
          </div>

          <div>
            <span className="text-[11px] font-mono text-slate-400 block">Retro Gezegenler</span>
            <span className="text-sm font-semibold text-slate-100 block mt-1">
              {weather.retrogradePlanets.length > 0
                ? weather.retrogradePlanets.join(' · ')
                : 'Tüm gezegenler ileri harekette'}
            </span>
            <span className="text-xs font-mono text-slate-400 block mt-0.5">
              {weather.retrogradePlanets.length} retro · {weather.liveAspects.length} majör açı
            </span>
          </div>
        </div>

        {/* Live Sky Ephemeris Strip */}
        <div className="py-5 border-b border-[#1E2638]">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400">
              Seçili Anın Gezegen Efemerisi (Tropikal)
            </h3>
            <span className="text-[11px] font-mono text-slate-500">
              Gerçek yörünge boylamları
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2 text-xs">
            {weather.dailyTransits.map((tp) => (
              <div
                key={tp.id}
                className="bg-[#090D15] border border-[#1E2638] rounded-lg px-2.5 py-2"
              >
                <div className="flex items-center justify-between text-slate-300">
                  <span className="font-medium truncate">
                    {tp.glyph} {tp.nameTr}
                  </span>
                  {tp.isRetrograde && <span className="text-[10px] font-mono text-rose-400">R</span>}
                </div>
                <div className="font-mono text-[11px] text-[#E5B869] mt-1">
                  {tp.tropicalDegreeInSign}°{String(tp.tropicalMinutes).padStart(2, '0')}′ {tp.tropicalSign.symbol}
                </div>
                <div className="text-[10px] text-slate-400 truncate">{tp.tropicalSign.nameTr}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Proportional 24h Solar Day & Muhurta Timetable */}
        <div className="pt-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400 flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-[#D4A359]" />
              <span>24 Saatlik Güneş Yörüngesi & Muhurta Zamanları</span>
            </h3>
            <span className="text-xs font-mono text-slate-400">
              Gün Doğumu {weather.muhurtas.sunrise} · Gün Batımı {weather.muhurtas.sunset}
            </span>
          </div>

          {/* Calibrated Solar Day Track */}
          <div className="space-y-1.5">
            <div className="relative h-3 w-full bg-[#07090E] border border-[#1E2638] rounded-full overflow-hidden">
              <div
                className="absolute top-0 bottom-0 bg-[#D4A359]/25"
                style={{ left: `${srPct}%`, width: `${ssPct - srPct}%` }}
                title="Gündüz Dilimi"
              />
              <div
                className="absolute top-0 bottom-0 w-1 bg-sky-400"
                style={{ left: `${solarNoonPct}%` }}
                title="Abhijit Öğle Zirvesi"
              />
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-[#E5B869]"
                style={{ left: `${curTimePct}%` }}
                title="Seçili Saat"
              />
            </div>
            <div className="flex justify-between text-[10px] font-mono text-slate-500">
              <span>00:00</span>
              <span className="text-[#E5B869]">Doğuş {weather.muhurtas.sunrise}</span>
              <span className="text-sky-400">Abhijit (Öğle)</span>
              <span className="text-[#E5B869]">Batış {weather.muhurtas.sunset}</span>
              <span>24:00</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs font-mono">
            <div className="bg-[#090D15] border border-[#1E2638] rounded-lg p-3">
              <span className="font-sans text-[11px] text-emerald-400 block">Brahma Muhurta · Meditasyon</span>
              <span className="text-sm font-semibold text-slate-100 mt-1 block">{weather.muhurtas.brahma}</span>
            </div>
            <div className="bg-[#090D15] border border-[#1E2638] rounded-lg p-3">
              <span className="font-sans text-[11px] text-sky-400 block">Abhijit Muhurta · En Uğurlu</span>
              <span className="text-sm font-semibold text-slate-100 mt-1 block">{weather.muhurtas.abhijit}</span>
            </div>
            <div className="bg-[#090D15] border border-[#1E2638] rounded-lg p-3">
              <span className="font-sans text-[11px] text-rose-400 block">Rahu Kalam · Sakınılacak</span>
              <span className="text-sm font-semibold text-slate-100 mt-1 block">{weather.muhurtas.rahuKalam}</span>
            </div>
            <div className="bg-[#090D15] border border-[#1E2638] rounded-lg p-3">
              <span className="font-sans text-[11px] text-amber-400 block">Gulika Kalam · Satürn Saati</span>
              <span className="text-sm font-semibold text-slate-100 mt-1 block">{weather.muhurtas.gulikaKalam}</span>
            </div>
            <div className="bg-[#090D15] border border-[#1E2638] rounded-lg p-3">
              <span className="font-sans text-[11px] text-orange-400 block">Yamagandam · Bekleme</span>
              <span className="text-sm font-semibold text-slate-100 mt-1 block">{weather.muhurtas.yamagandam}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Personal Natal Transits + Live Sky Aspects */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-[#0D111A] border border-[#1E2638] rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-[#1E2638]">
            <div>
              <h3 className="font-cinzel text-base font-bold text-slate-100 flex items-center gap-2">
                <Compass className="w-4 h-4 text-[#D4A359]" />
                <span>{userName} · Kişisel Natal Transit Etkileri</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Seçili tarihteki gezegenlerin doğum haritanızdaki gezegenlerle kurduğu dar orblu açılar
              </p>
            </div>
            <span className="text-xs font-mono text-slate-400">{personalTransits.length} aktif transit</span>
          </div>

          {personalTransits.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              Seçili tarihte doğum haritanızdaki ana gezegenlere 3.5° orb içinde kesinleşen transit açısı bulunmuyor.
            </p>
          ) : (
            <div className="divide-y divide-[#1E2638]">
              {personalTransits.map((tr, idx) => {
                const natureColor =
                  tr.nature === 'Uyumlu'
                    ? 'text-emerald-400'
                    : tr.nature === 'Zorlayıcı'
                    ? 'text-rose-400'
                    : 'text-[#E5B869]';
                return (
                  <div key={idx} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                      <span className="text-xs sm:text-sm font-medium text-slate-100">
                        <span className="font-mono text-[#E5B869]">{tr.transitGlyph}</span> {tr.transitPlanetTr}{' '}
                        <span className="font-mono text-slate-400">{tr.aspectSymbol}</span>{' '}
                        <span className="font-mono text-sky-300">{tr.natalGlyph}</span> Natal {tr.natalPlanetTr}
                      </span>
                      <span className={`text-[11px] font-mono ${natureColor}`}>
                        {tr.aspectNameTr} · {tr.orb.toFixed(2)}°
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">{tr.interpretation}</p>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 bg-[#0D111A] border border-[#1E2638] rounded-xl p-5">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#1E2638]">
            <div>
              <h3 className="font-cinzel text-base font-bold text-slate-100 flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#D4A359]" />
                <span>Gökyüzündeki Canlı Açılar</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">Seçili anda gök kubbede aktif majör açılar</p>
            </div>
          </div>

          {weather.liveAspects.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              Seçili anda gezegenler arasında kesin majör açı oluşmuyor.
            </p>
          ) : (
            <div className="divide-y divide-[#1E2638] max-h-[380px] overflow-y-auto pr-1">
              {weather.liveAspects.slice(0, 10).map((asp, idx) => (
                <div key={idx} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="text-slate-200 font-medium">
                    <span className="font-mono text-[#E5B869] mr-1">{asp.planet1.glyph}</span>
                    {asp.planet1.nameTr}
                    <span className="font-mono text-slate-400 mx-1.5">{asp.symbol}</span>
                    <span className="font-mono text-[#E5B869] mr-1">{asp.planet2.glyph}</span>
                    {asp.planet2.nameTr}
                  </div>
                  <div className="font-mono text-[11px] text-right shrink-0" style={{ color: asp.color }}>
                    {asp.typeTr} · {asp.orb.toFixed(1)}°
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* 12 Signs Daily Horoscopes */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-slate-100 font-cinzel">
              12 Burç İçin Transit Analizleri
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Güneş ({weather.sunSign}) ve Ay ({weather.moonSign}) açılarının burçlara yansıması
            </p>
          </div>

          <div className="flex flex-wrap gap-1 bg-[#0D111A] p-1 rounded-lg border border-[#1E2638] text-xs">
            <button
              type="button"
              onClick={() => setSelectedSign('all')}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap cursor-pointer ${
                selectedSign === 'all' ? 'bg-[#D4A359] text-[#07090E]' : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              Tümü (12)
            </button>
            {weather.horoscopes.map((h) => (
              <button
                key={h.signId}
                type="button"
                onClick={() => setSelectedSign(h.signId)}
                className={`px-2 py-1 rounded-md font-medium transition-colors flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                  selectedSign === h.signId ? 'bg-[#D4A359] text-[#07090E]' : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <span>{h.symbol}</span>
                <span className="hidden md:inline">{h.signNameTr}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredHoroscopes.map((item) => (
            <article
              key={item.signId}
              className="bg-[#0D111A] rounded-xl border border-[#1E2638] p-5 flex flex-col justify-between hover:border-[#2C3752] transition-colors"
            >
              <div>
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#1E2638]">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl text-[#E5B869] font-serif">{item.symbol}</span>
                    <div>
                      <h4 className="font-cinzel font-bold text-slate-100 text-base">{item.signNameTr}</h4>
                      <span className="text-[11px] font-mono text-slate-400">{item.element} Elementi</span>
                    </div>
                  </div>
                  <div className="text-right text-[11px] font-mono">
                    <span className="text-[#E5B869] block">Sayı {item.luckyNumber}</span>
                    <span className="text-slate-400">{item.luckyTime}</span>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-4">{item.general}</p>

                <div className="space-y-3 pt-3 border-t border-[#1E2638] text-xs">
                  <div className="flex items-start gap-2.5">
                    <Heart className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-slate-200 block">Aşk & İlişkiler</span>
                      <span className="text-slate-400 leading-relaxed">{item.love}</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Briefcase className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-slate-200 block">Kariyer & Finans</span>
                      <span className="text-slate-400 leading-relaxed">{item.career}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-2.5 border-t border-[#1E2638] flex items-center justify-between text-[11px] font-mono text-slate-500">
                <span>Aura: {item.energyColor}</span>
                <span>Saat: {item.luckyTime}</span>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
