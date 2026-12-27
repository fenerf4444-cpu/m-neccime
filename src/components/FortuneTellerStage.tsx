import React, { lazy, Suspense, useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  AspectData,
  DrawnCardState,
  FortuneDossier,
  OracleActiveFocus,
  OracleMood,
  OracleTimeHorizon,
  PlanetId,
  PlanetPosition,
} from '../types';
import {
  ZODIAC_SIGNS,
  calculateAyanamsa,
  calculateJulianDay,
  calculatePlanetaryPositions,
} from '../services/astronomyEngine';
import collageOracleMuseImg from '../assets/optimized/collage_oracle_muse.webp';
import cosmicBannerImg from '../assets/optimized/cosmic_retro_collage_banner.webp';
import { VolumeX, Compass, Eye, Sparkles, X, Disc3, Play, Pause, RotateCcw } from 'lucide-react';
import { TarotCardVisual } from './TarotCardVisual';
import { SynastryNarrativeReport } from '../services/fortuneNarrativeEngine';
import { playAstrolabeTick, playOrbChime, playTarotCardChime } from '../services/ambientAudioService';
import { hapticTick } from '../services/hapticService';

interface FortuneTellerStageProps {
  dossier: FortuneDossier;
  mood: OracleMood;
  horizon: OracleTimeHorizon;
  activeFocus?: OracleActiveFocus;
  activeCards?: DrawnCardState[];
  activeSynastry?: SynastryNarrativeReport | null;
  isThinking: boolean;
  isSpeaking: boolean;
  onAskAboutPlacement: (promptText: string, horizon?: OracleTimeHorizon) => void;
  onTouchOrb: () => void;
  onStopSpeaking: () => void;
}

const HORIZON_LABELS: Record<OracleTimeHorizon, string> = {
  overview: 'Harita Bütünü & Ruh İzi',
  past: 'Geçmiş Perde & Dersler',
  today: 'Bugünün Gökyüzü Teması',
  future: 'Önündeki Dönem & Riskler',
  love: 'Kalp, Evlilik & Çekim',
  career: 'Kariyer, Para & İtibar',
  karma: 'Karmik Borç & Satürn Sınavı',
  tarot: 'Tarot & Astroloji Sentezi',
};

const HOUSE_SHORT_TITLES: Record<number, string> = {
  1: 'Benlik',
  2: 'Para',
  3: 'İletişim',
  4: 'Yuva',
  5: 'Aşk',
  6: 'İş & Sağlık',
  7: 'Evlilik',
  8: 'Kriz & Sır',
  9: 'Ufuk',
  10: 'Kariyer',
  11: 'Hedef',
  12: 'Gölge',
};

const HOUSE_PLAIN_MEANINGS: Record<number, string> = {
  1: 'Dışarıya verdiğin ilk izlenim, beden sağlığın ve kendi ayakların üstünde durma biçimin.',
  2: 'Kazancın, birikim refleksin, para kaybetme korkun ve kendi değerini neyle ölçtüğün.',
  3: 'Yakın çevre, kardeşler, kritik telefonlar, sözleşmeler ve zihninin karar hızı.',
  4: 'Ailen, çocukluktan getirdiğin yükler, ev düzenin ve duygusal güvende hissettiğin yer.',
  5: 'Flört enerjin, kalbinin heyecanlandığı insanlar, yaratıcılığın ve risk alma iştahın.',
  6: 'Günlük iş tempon, çalışma arkadaşların, alışkanlıkların ve bedenin stres alarmı.',
  7: 'Ciddi ilişki, evlilik, ortaklık ve karşındakinden beklediğin net bağlılık biçimi.',
  8: 'Ortak paralar, borç-alacak, gizli krizler, kıskançlık ve büyük dönüşüm anları.',
  9: 'Uzak yolculuklar, hukuk/resmi işler, eğitim ve hayat ufkunu büyüten adımlar.',
  10: 'İş hayatın, itibarın, patronlarla dengen ve toplum önünde hangi rolü üstlendiğin.',
  11: 'Arkadaş çevren, ekip işleri, destek gördüğün insanlar ve uzun vadeli hedeflerin.',
  12: 'Perde arkasında dönen işler, uykuların, gizli rakipler ve içine attığın yorgunluklar.',
};

const PLANET_PLAIN_ROLE: Record<string, string> = {
  sun: 'Temel kimliğin, yaşam enerjin ve parladığın alan.',
  moon: 'Duygu refleksin, gece düşüncelerin ve güven ihtiyacın.',
  mercury: 'Konuşma tarzın, anlaşmaların ve zihinsel karar hızın.',
  venus: 'Sevme biçimin, çekim gücün ve para harcama eğilimin.',
  mars: 'Öfken, mücadele gücün ve harekete geçme tarzın.',
  jupiter: 'Fırsat kapın, büyüme şansın ve bazen aşırıya kaçtığın yer.',
  saturn: 'En ağır sınavın, gecikme yaşadığın ve olgunlaştığın alan.',
  uranus: 'Ani kopuşlar, beklenmedik sürprizler ve özgürlük ihtiyacın.',
  neptune: 'Hayal kırıklığı riski, sezgilerin ve bulanık kalan meseleler.',
  pluto: 'Kökten değişim, güç mücadelesi ve vazgeçemediğin tutkular.',
  rahu: 'Seni ileri çeken açlık, hırs ve yeni yaşam dersin.',
  ketu: 'Eski alışkanlıkların, kolayına kaçtığın ama bırakman gereken yön.',
};

const ROMAN_HOUSES: Record<number, string> = {
  1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V', 6: 'VI',
  7: 'VII', 8: 'VIII', 9: 'IX', 10: 'X', 11: 'XI', 12: 'XII',
};

const TRANSIT_META: { id: PlanetId; nameTr: string; glyph: string }[] = [
  { id: 'sun', nameTr: 'Güneş', glyph: '☉' },
  { id: 'moon', nameTr: 'Ay', glyph: '☽' },
  { id: 'mercury', nameTr: 'Merkür', glyph: '☿' },
  { id: 'venus', nameTr: 'Venüs', glyph: '♀' },
  { id: 'mars', nameTr: 'Mars', glyph: '♂' },
  { id: 'jupiter', nameTr: 'Jüpiter', glyph: '♃' },
  { id: 'saturn', nameTr: 'Satürn', glyph: '♄' },
];

const HORIZON_DEFAULT_HOUSES: Record<OracleTimeHorizon, number[]> = {
  overview: [1, 10],
  past: [4, 8, 12],
  today: [1, 3, 6],
  future: [9, 10, 11],
  love: [5, 7, 8],
  career: [2, 6, 10],
  karma: [4, 8, 12],
  tarot: [1, 7, 10],
};

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeSectorPath(
  cx: number,
  cy: number,
  rInner: number,
  rOuter: number,
  startDeg: number,
  endDeg: number
): string {
  let sweep = (endDeg - startDeg + 360) % 360;
  if (sweep === 0) sweep = 30;
  const largeArc = sweep > 180 ? 1 : 0;
  const p1 = polarToCartesian(cx, cy, rOuter, startDeg);
  const p2 = polarToCartesian(cx, cy, rOuter, startDeg + sweep);
  const p3 = polarToCartesian(cx, cy, rInner, startDeg + sweep);
  const p4 = polarToCartesian(cx, cy, rInner, startDeg);
  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${rInner} ${rInner} 0 ${largeArc} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

function formatDegree(deg: number, min: number, sec?: number): string {
  const d = String(deg).padStart(2, '0');
  const m = String(min).padStart(2, '0');
  if (typeof sec === 'number') {
    return `${d}°${m}′${String(sec).padStart(2, '0')}″`;
  }
  return `${d}°${m}′`;
}

interface TransitBody {
  id: PlanetId;
  nameTr: string;
  glyph: string;
  tropicalLongitude: number;
  signTr: string;
  degInSign: number;
  min: number;
  isRetrograde: boolean;
}

const Celestial3DStage = lazy(() =>
  import('./Celestial3DStage').then((m) => ({ default: m.Celestial3DStage }))
);

export const FortuneTellerStage: React.FC<FortuneTellerStageProps> = ({
  dossier,
  mood,
  horizon,
  activeFocus,
  activeCards,
  activeSynastry,
  isThinking,
  isSpeaking,
  onAskAboutPlacement,
  onTouchOrb,
  onStopSpeaking,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const [stageMode, setStageMode] = useState<'wheel' | 'mirror' | 'portrait'>('wheel');
  const [showTransitLayer, setShowTransitLayer] = useState(true);
  const [showHousesLayer, setShowHousesLayer] = useState(true);
  const [aspectFilter, setAspectFilter] = useState<'all' | 'Uyumlu' | 'Zorlayıcı'>('all');

  // Time-Scrubber offset in days (-365 to +365)
  const [dayOffset, setDayOffset] = useState(0);
  const [isPlayingTime, setIsPlayingTime] = useState(false);

  // Interactive Selection for Bottom Sheet
  const [selectedPlanet, setSelectedPlanet] = useState<PlanetPosition | null>(null);
  const [selectedTransit, setSelectedTransit] = useState<TransitBody | null>(null);
  const [selectedHouseNum, setSelectedHouseNum] = useState<number | null>(null);
  const [selectedAspect, setSelectedAspect] = useState<AspectData | null>(null);

  const [portraitError, setPortraitError] = useState(false);
  const [webglUnsupported, setWebglUnsupported] = useState(false);
  const [inspectedTableCard, setInspectedTableCard] = useState<DrawnCardState | null>(null);

  // Real-time animated sky playback when Play is pressed
  useEffect(() => {
    if (!isPlayingTime) return;
    const timer = window.setInterval(() => {
      setDayOffset((prev) => (prev >= 365 ? -365 : prev + 2));
    }, 120);
    return () => window.clearInterval(timer);
  }, [isPlayingTime]);

  const scrubbedDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + dayOffset);
    return d;
  }, [dayOffset]);

  const scrubbedDateLabel = useMemo(() => {
    return scrubbedDate.toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }, [scrubbedDate]);

  // Real Astronomical Transit Calculation for ANY scrubbed date!
  const scrubbedTransits = useMemo<TransitBody[]>(() => {
    const jd = calculateJulianDay(
      scrubbedDate.getUTCFullYear(),
      scrubbedDate.getUTCMonth() + 1,
      scrubbedDate.getUTCDate(),
      scrubbedDate.getUTCHours(),
      scrubbedDate.getUTCMinutes()
    );
    const ayan = calculateAyanamsa(jd, 'lahiri').value;
    const rawMap = calculatePlanetaryPositions(jd, ayan);

    return TRANSIT_META.map((meta) => {
      const pos = rawMap.get(meta.id);
      const lon = pos?.tropical ?? 0;
      const signIdx = Math.floor(lon / 30) % 12;
      const degInSign = lon % 30;
      const deg = Math.floor(degInSign);
      const min = Math.floor((degInSign - deg) * 60);
      return {
        id: meta.id,
        nameTr: meta.nameTr,
        glyph: meta.glyph,
        tropicalLongitude: lon,
        signTr: ZODIAC_SIGNS[signIdx].nameTr,
        degInSign: deg,
        min,
        isRetrograde: Boolean(pos?.isRetrograde),
      };
    });
  }, [scrubbedDate]);

  const { westernChart, vedicChart, houseStrengths } = dossier;
  const ascLon = westernChart.ascendant.tropicalLongitude;
  const lonToSvgAngle = (lon: number) => 180 - (lon - ascLon);

  const highlightedHouses = useMemo(() => {
    if (selectedHouseNum) return [selectedHouseNum];
    if (activeFocus?.houseNumbers?.length) return activeFocus.houseNumbers;
    if (horizon === 'karma') {
      return [dossier.karmicProfile.southNodeHouse, dossier.karmicProfile.saturnHouse];
    }
    return HORIZON_DEFAULT_HOUSES[horizon] || [1, 10];
  }, [activeFocus, dossier.karmicProfile.saturnHouse, dossier.karmicProfile.southNodeHouse, horizon, selectedHouseNum]);

  const highlightedPlanetIds = useMemo(() => {
    if (selectedPlanet) return [selectedPlanet.id];
    if (selectedAspect) return [selectedAspect.planet1.id, selectedAspect.planet2.id];
    if (activeFocus?.planetIds?.length) return activeFocus.planetIds;
    if (horizon === 'karma') return ['ketu', 'saturn', 'rahu'];
    if (horizon === 'love') return ['venus', 'moon', 'mars'];
    if (horizon === 'career') return ['sun', 'saturn', 'jupiter'];
    return ['sun', 'moon'];
  }, [activeFocus, horizon, selectedAspect, selectedPlanet]);

  const visiblePlanets = useMemo(
    () => westernChart.planets.filter((p) => p.id !== 'chiron'),
    [westernChart.planets]
  );

  const staggeredPlanetOffsets = useMemo(() => {
    const sorted = [...visiblePlanets].sort((a, b) => a.tropicalLongitude - b.tropicalLongitude);
    const offsets = new Map<string, number>();
    sorted.forEach((p, i) => {
      const prev = sorted[(i - 1 + sorted.length) % sorted.length];
      const diff = Math.abs(p.tropicalLongitude - prev.tropicalLongitude);
      const angularDist = Math.min(diff, 360 - diff);
      if (angularDist < 12) {
        const prevOff = offsets.get(prev.id) ?? 0;
        offsets.set(p.id, prevOff === 0 ? -18 : prevOff === -18 ? 16 : 0);
      } else {
        offsets.set(p.id, 0);
      }
    });
    return offsets;
  }, [visiblePlanets]);

  const visibleAspects = useMemo(() => {
    return westernChart.aspects
      .filter((a) => aspectFilter === 'all' || a.nature === aspectFilter)
      .slice(0, 12);
  }, [aspectFilter, westernChart.aspects]);

  const selectedPlanetAspects = useMemo(() => {
    if (!selectedPlanet) return [];
    return westernChart.aspects
      .filter((a) => a.planet1.id === selectedPlanet.id || a.planet2.id === selectedPlanet.id)
      .slice(0, 4);
  }, [selectedPlanet, westernChart.aspects]);

  const selectedHouseCusp = selectedHouseNum
    ? westernChart.houses.find((h) => h.house === selectedHouseNum) || null
    : null;
  const selectedHouseKp = selectedHouseNum
    ? vedicChart.kpSystem.cuspSubLords.find((c) => c.house === selectedHouseNum) || null
    : null;
  const inspectedHouseInfo = selectedHouseNum
    ? houseStrengths.find((h) => h.house === selectedHouseNum) || null
    : null;
  const planetsInSelectedHouse = selectedHouseNum
    ? visiblePlanets.filter((p) => p.house === selectedHouseNum)
    : [];

  const clearSelection = () => {
    setSelectedPlanet(null);
    setSelectedTransit(null);
    setSelectedHouseNum(null);
    setSelectedAspect(null);
  };

  const handleSelectPlanet = (planet: PlanetPosition | null) => {
    if (planet) {
      hapticTick();
      playAstrolabeTick('planet');
    }
    setSelectedTransit(null);
    setSelectedHouseNum(null);
    setSelectedAspect(null);
    setSelectedPlanet((prev) => (planet && prev?.id === planet.id ? null : planet));
  };

  const handleSelectTransit = (tr: TransitBody) => {
    hapticTick();
    playAstrolabeTick('planet');
    setSelectedPlanet(null);
    setSelectedHouseNum(null);
    setSelectedAspect(null);
    setSelectedTransit((prev) => (prev?.id === tr.id ? null : tr));
  };

  const handleSelectHouse = (houseNum: number | null) => {
    if (houseNum) {
      hapticTick();
      playAstrolabeTick('house');
    }
    setSelectedPlanet(null);
    setSelectedTransit(null);
    setSelectedAspect(null);
    setSelectedHouseNum((prev) => (houseNum && prev === houseNum ? null : houseNum));
  };

  const handleSelectAspect = (asp: AspectData) => {
    hapticTick();
    playAstrolabeTick('house');
    setSelectedPlanet(null);
    setSelectedTransit(null);
    setSelectedHouseNum(null);
    setSelectedAspect(asp);
  };

  const hasSheet = Boolean(
    selectedPlanet || selectedTransit || selectedAspect || (inspectedHouseInfo && selectedHouseCusp)
  );

  const cx = 250;
  const cy = 250;

  return (
    <div className="glass-panel sm:rounded-2xl overflow-hidden flex flex-col">
      {/* Compact Header & Stage Mode Selector */}
      <div className="px-3 sm:px-4 py-3 border-b border-[#D4AF37]/16 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <span className="font-retro text-lg font-semibold text-[#FFF8E3] block truncate">
            {activeSynastry
              ? `Uyum · ${activeSynastry.personAName} & ${activeSynastry.personBName}`
              : HORIZON_LABELS[horizon]}
          </span>
          <span className="text-[13px] text-[#B9B2A0] block">
            {dossier.isTimeApproximate
              ? 'Doğum saati belirsiz · yükselen ve evler tahmini'
              : `ASC ${dossier.ascendantSignTr} ${formatDegree(westernChart.ascendant.degreeInSign, westernChart.ascendant.minutes)} · MC ${westernChart.midheaven.sign.nameTr}`}
          </span>
        </div>

        <div className="flex items-center gap-0.5 p-0.5 bg-[#060B10]/80 border border-[#D4AF37]/20 rounded-full w-full sm:w-auto shrink-0">
          {[
            { id: 'wheel', label: 'Çark', icon: Disc3 },
            { id: 'mirror', label: '3D', icon: Compass },
            { id: 'portrait', label: 'Portre', icon: Eye },
          ].map((m) => {
            const Icon = m.icon;
            const active = stageMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  hapticTick();
                  setStageMode(m.id as 'wheel' | 'mirror' | 'portrait');
                }}
                className={`flex-1 justify-center h-10 px-3.5 rounded-full text-[13px] font-semibold flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#D4AF37] text-[#060A0E]'
                    : 'text-[#9AA2A5] hover:text-[#F4EFE0]'
                }`}
              >
                <Icon className="w-3 h-3" />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Dynamic Layer Controls + Real-Time Time-Scrubber (Visible in Wheel Mode) */}
      {stageMode === 'wheel' && (
        <div className="px-3 sm:px-4 py-2 border-b border-[#D4AF37]/12 bg-[#060C12]/65 space-y-2">
          <div className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  hapticTick();
                  setShowTransitLayer((v) => !v);
                }}
                className={`h-10 px-3.5 rounded-full text-[13px] font-semibold border cursor-pointer transition-colors ${
                  showTransitLayer
                    ? 'bg-[#10B981]/20 text-[#6EE7B7] border-[#34D399]/50'
                    : 'bg-transparent text-[#7F878B] border-[#D4AF37]/15'
                }`}
              >
                Transit
              </button>
              <button
                type="button"
                onClick={() => {
                  hapticTick();
                  setShowHousesLayer((v) => !v);
                }}
                className={`h-10 px-3.5 rounded-full text-[13px] font-semibold border cursor-pointer transition-colors ${
                  showHousesLayer
                    ? 'bg-[#D4AF37]/20 text-[#F2D680] border-[#D4AF37]/45'
                    : 'bg-transparent text-[#7F878B] border-[#D4AF37]/15'
                }`}
              >
                Evler
              </button>
            </div>

            <div className="flex items-center gap-0.5 p-0.5 rounded-full bg-[#05090D] border border-[#D4AF37]/16 shrink-0">
              {(
                [
                  { id: 'all', label: 'Tümü' },
                  { id: 'Uyumlu', label: 'Uyumlu' },
                  { id: 'Zorlayıcı', label: 'Zor' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    hapticTick();
                    setAspectFilter(f.id);
                  }}
                  className={`h-9 px-3 rounded-full text-[13px] font-semibold cursor-pointer ${
                    aspectFilter === f.id
                      ? 'bg-[#D4AF37]/25 text-[#F2D680]'
                      : 'text-[#7F878B] hover:text-[#F4EFE0]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Real-Time Sky Time-Scrubber */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                hapticTick();
                setIsPlayingTime((v) => !v);
              }}
              aria-label={isPlayingTime ? 'Zaman akışını durdur' : 'Zaman akışını başlat'}
              className="w-10 h-10 rounded-full bg-[#D4AF37]/18 border border-[#D4AF37]/45 text-[#F2D680] flex items-center justify-center shrink-0 cursor-pointer hover:bg-[#D4AF37] hover:text-[#060A0E] transition-colors"
            >
              {isPlayingTime ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>

            <input
              type="range"
              min={-365}
              max={365}
              step={1}
              value={dayOffset}
              onChange={(e) => {
                setIsPlayingTime(false);
                setDayOffset(Number(e.target.value));
              }}
              aria-label="Gökyüzü zaman kaydırıcısı"
              className="cosmic-slider flex-1 cursor-pointer"
            />

            <div className="flex items-center gap-1 shrink-0">
              <span className="font-mono text-[13px] text-[#F2D680] font-semibold whitespace-nowrap">
                {scrubbedDateLabel}
              </span>
              {dayOffset !== 0 && (
                <button
                  type="button"
                  onClick={() => {
                    hapticTick();
                    setIsPlayingTime(false);
                    setDayOffset(0);
                  }}
                  title="Bugüne Dön"
                  className="w-10 h-10 flex items-center justify-center text-[#6EE7B7] hover:text-[#F4EFE0] cursor-pointer" aria-label="Bugüne dön"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Stage Area */}
      {stageMode === 'mirror' && !webglUnsupported ? (
        <div className="relative bg-[#05090F] flex flex-col">
          <div className="relative aspect-square w-full max-w-[460px] mx-auto overflow-hidden">
            <Suspense
              fallback={
                <div className="w-full h-full flex items-center justify-center text-[13px] text-[#9AA2A5]">
                  3D gökyüzü yükleniyor…
                </div>
              }
            >
            <Celestial3DStage
              dossier={dossier}
              horizon={horizon}
              activeFocus={activeFocus}
              activeSynastry={activeSynastry}
              selectedPlanetId={selectedPlanet?.id || null}
              selectedHouseNum={selectedHouseNum}
              isThinking={isThinking}
              onSelectPlanet={handleSelectPlanet}
              onSelectHouse={handleSelectHouse}
              onWebGLUnsupported={() => setWebglUnsupported(true)}
            />
            </Suspense>
          </div>
        </div>
      ) : stageMode === 'portrait' ? (
        <div className="relative min-h-[360px] aspect-[4/5] w-full overflow-hidden bg-[#060C12]">
          {activeCards && activeCards.length > 0 ? (
            <div className="relative w-full h-full">
              <img
                src={cosmicBannerImg}
                alt="Kozmik Tarot Masası"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-20"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#060A0E] via-[#071312]/70 to-[#060A0E]/55 flex flex-col justify-center items-center p-4 gap-3.5">
                <span className="font-retro text-sm text-[#F2D680]">
                  Açık Tarot Seçkisi
                </span>
                <div className={activeCards.length === 1 ? 'flex justify-center' : 'grid grid-cols-3 gap-2.5 w-full'}>
                  {activeCards.map((dc, idx) => (
                    <button
                      key={dc.card.id}
                      type="button"
                      onClick={() => {
                        playTarotCardChime(idx);
                        setInspectedTableCard(dc);
                      }}
                      className="glass-card p-2 rounded-xl flex flex-col items-center text-center gap-1.5 cursor-pointer hover:border-[#D4AF37]/60"
                    >
                      <span className="text-[13px] text-[#F2D680] font-semibold truncate w-full">
                        {dc.position.titleTr}
                      </span>
                      <TarotCardVisual card={dc.card} isReversed={dc.isReversed} size="sm" foilShimmer />
                      <span className="font-retro text-[13px] font-semibold text-[#F4EFE0] truncate w-full">
                        {dc.card.nameTr}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : !portraitError ? (
            <div className="relative w-full h-full">
              <motion.img
                src={collageOracleMuseImg}
                alt="Müneccime Zümrüt"
                referrerPolicy="no-referrer"
                onError={() => setPortraitError(true)}
                animate={shouldReduceMotion ? undefined : { scale: [1.01, 1.03, 1.01] }}
                transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
                className="w-full h-full object-cover object-center opacity-88"
              />
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060A0E] via-[#060A0E]/20 to-transparent"
                aria-hidden="true"
              />
              <div className="absolute inset-x-0 bottom-0 p-4 flex items-end justify-between gap-3">
                <div>
                  <span className="font-retro text-lg font-semibold text-[#F4EFE0] block">
                    Müneccime Zümrüt
                  </span>
                  <span className="text-[13px] text-[#B9B2A0]">
                    Karanlık Zümrüt &amp; Altın Varak Atölyesi
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playOrbChime();
                    onTouchOrb();
                  }}
                  className="h-11 px-4 rounded-full bg-[#D4AF37] hover:bg-[#F2D680] text-[#060A0E] text-[13px] font-bold whitespace-nowrap cursor-pointer"
                >
                  Küreye Sor
                </button>
              </div>
            </div>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
              <Sparkles className="w-8 h-8 text-[#D4AF37] mb-2" />
              <span className="font-retro text-base text-[#F4EFE0]">Müneccime Zümrüt</span>
            </div>
          )}
        </div>
      ) : (
        /* Interactive Midnight-Emerald & Gold Foil Natal Wheel */
        <div className="relative p-1 sm:p-3 flex flex-col">
          <div className="relative aspect-square w-full max-w-[520px] mx-auto">
            <svg
              viewBox="-24 -24 548 548"
              className="w-full h-full select-none"
              role="img"
              aria-label="Dinamik ve katmanlı doğum haritası çarkı"
            >
              <defs>
                <radialGradient id="obsidian-gold-halo" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#D4AF37" stopOpacity={isThinking ? '0.28' : '0.14'} />
                  <stop offset="55%" stopColor="#0F766E" stopOpacity="0.14" />
                  <stop offset="100%" stopColor="#05090E" stopOpacity="0" />
                </radialGradient>
              </defs>

              <motion.circle
                cx={cx}
                cy={cy}
                r="242"
                fill="url(#obsidian-gold-halo)"
                animate={
                  shouldReduceMotion
                    ? undefined
                    : { opacity: isPlayingTime || isThinking ? [0.75, 1, 0.75] : [0.65, 0.85, 0.65] }
                }
                transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
              />

              {/* Outer Gold Astrolabe Rings */}
              <circle cx={cx} cy={cy} r="236" fill="none" stroke="#D4AF37" strokeOpacity="0.5" strokeWidth="1.2" />
              <circle cx={cx} cy={cy} r="204" fill="none" stroke="#D4AF37" strokeOpacity="0.28" strokeWidth="0.9" />

              {/* The twelve signs around the wheel */}
              {ZODIAC_SIGNS.map((sign) => {
                const at = polarToCartesian(cx, cy, 254, lonToSvgAngle(sign.startDegree + 15));
                return (
                  <text key={sign.id} x={at.x} y={at.y} textAnchor="middle" dominantBaseline="central" fontSize="20" fill="#F2D680">
                    {`${sign.symbol}\uFE0E`}
                    <title>{sign.nameTr}</title>
                  </text>
                );
              })}

              {/* 72 Fine Degree Tick Marks */}
              {Array.from({ length: 72 }).map((_, idx) => {
                const angle = lonToSvgAngle(idx * 5);
                const isMajor = idx % 6 === 0;
                const pOut = polarToCartesian(cx, cy, 236, angle);
                const pIn = polarToCartesian(cx, cy, isMajor ? 204 : 228, angle);
                return (
                  <line
                    key={`tk_${idx}`}
                    x1={pIn.x}
                    y1={pIn.y}
                    x2={pOut.x}
                    y2={pOut.y}
                    stroke={isMajor ? '#D4AF37' : '#94A3B8'}
                    strokeOpacity={isMajor ? 0.55 : 0.2}
                    strokeWidth={isMajor ? 1.1 : 0.65}
                  />
                );
              })}

              {/* Clickable 12 House Sectors */}
              {showHousesLayer &&
                westernChart.houses.map((cusp, idx) => {
                  const nextCusp = westernChart.houses[(idx + 1) % 12];
                  const a1 = lonToSvgAngle(cusp.tropicalLongitude);
                  const a2 = lonToSvgAngle(nextCusp.tropicalLongitude);
                  const midAngle = a2 + ((a1 - a2 + 360) % 360) / 2;
                  const labelPt = polarToCartesian(cx, cy, 190, midAngle);
                  const romanPt = polarToCartesian(cx, cy, 114, midAngle);
                  const strength = houseStrengths.find((h) => h.house === cusp.house);
                  const isSel = selectedHouseNum === cusp.house;
                  const isAct = highlightedHouses.includes(cusp.house);
                  const isFragile = strength?.band === 'Kırılgan';

                  const fillColor = isSel
                    ? 'rgba(212, 175, 55, 0.26)'
                    : isAct
                    ? 'rgba(16, 185, 129, 0.14)'
                    : isFragile
                    ? 'rgba(251, 113, 133, 0.08)'
                    : 'rgba(10, 18, 26, 0.42)';

                  const spokeOuter = polarToCartesian(cx, cy, 204, a1);
                  const spokeInner = polarToCartesian(cx, cy, 98, a1);
                  const isAxis = [1, 4, 7, 10].includes(cusp.house);

                  return (
                    <g
                      key={cusp.house}
                      onClick={() => handleSelectHouse(cusp.house)}
                      className="cursor-pointer"
                    >
                      <path
                        d={describeSectorPath(cx, cy, 98, 204, a2, a1)}
                        fill={fillColor}
                        stroke={isSel ? '#F2D680' : isAct ? '#D4AF37' : 'rgba(212, 175, 55, 0.14)'}
                        strokeWidth={isSel ? 1.7 : isAct ? 1 : 0.65}
                      />
                      <line
                        x1={spokeInner.x}
                        y1={spokeInner.y}
                        x2={spokeOuter.x}
                        y2={spokeOuter.y}
                        stroke={isAxis ? '#D4AF37' : '#475569'}
                        strokeOpacity={isAxis ? 0.78 : 0.35}
                        strokeWidth={isAxis ? 1.3 : 0.65}
                      />
                      <text
                        x={labelPt.x}
                        y={labelPt.y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize="13"
                        fontWeight={isSel || isAct ? '700' : '500'}
                        fill={isSel ? '#FFF4CC' : isAct ? '#F2D680' : isFragile ? '#FDA4AF' : '#C3C9D4'}
                      >
                        {HOUSE_SHORT_TITLES[cusp.house]}
                      </text>
                      <text
                        x={romanPt.x}
                        y={romanPt.y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize="11"
                        fill="#D4AF37"
                        opacity={isSel ? 1 : 0.55}
                      >
                        {ROMAN_HOUSES[cusp.house]}
                      </text>
                    </g>
                  );
                })}

              {/* Inner Aspect Sanctuary */}
              <circle cx={cx} cy={cy} r="98" fill="#070D14" stroke="#D4AF37" strokeOpacity="0.4" strokeWidth="1" />

              {/* Clickable Aspect Lines (Wide Invisible Hitbox for Touch!) */}
              {visibleAspects.map((asp, idx) => {
                const p1 = polarToCartesian(cx, cy, 94, lonToSvgAngle(asp.planet1.tropicalLongitude));
                const p2 = polarToCartesian(cx, cy, 94, lonToSvgAngle(asp.planet2.tropicalLongitude));
                const isSelectedAsp =
                  selectedAspect &&
                  selectedAspect.planet1.id === asp.planet1.id &&
                  selectedAspect.planet2.id === asp.planet2.id;
                const touchesActive =
                  highlightedPlanetIds.includes(asp.planet1.id) ||
                  highlightedPlanetIds.includes(asp.planet2.id);

                const strokeColor =
                  asp.nature === 'Zorlayıcı'
                    ? '#FB7185'
                    : asp.nature === 'Uyumlu'
                    ? '#34D399'
                    : '#F2D680';

                return (
                  <g
                    key={`asp_${idx}`}
                    onClick={() => handleSelectAspect(asp)}
                    className="cursor-pointer"
                  >
                    <line
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke="transparent"
                      strokeWidth="12"
                    />
                    <line
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke={strokeColor}
                      strokeWidth={isSelectedAsp ? 2.6 : touchesActive ? 1.7 : 0.9}
                      strokeDasharray={asp.nature === 'Zorlayıcı' ? '4 3' : undefined}
                      strokeOpacity={isSelectedAsp ? 1 : touchesActive ? 0.88 : 0.34}
                    />
                  </g>
                );
              })}

              {/* Center Gold Emblem */}
              <circle cx={cx} cy={cy} r="42" fill="#0B1322" stroke="#D4AF37" strokeWidth="1.4" />
              <text
                x={cx}
                y={cy - 1}
                textAnchor="middle"
                fontSize="17"
                fontWeight="700"
                fill="#F4EFE0"
                className="font-retro"
              >
                {dossier.isTimeApproximate ? dossier.sunSignTr : dossier.ascendantSignTr}
              </text>
              <text x={cx} y={cy + 16} textAnchor="middle" fontSize="12" fill="#F2D680" fontWeight="600">
                {dayOffset === 0 ? 'bugün' : dayOffset > 0 ? `+${dayOffset}g` : `${dayOffset}g`}
              </text>

              {/* Outer Dynamic Time-Scrubbed Transit Planets */}
              {showTransitLayer &&
                scrubbedTransits.map((tr) => {
                  const pt = polarToCartesian(cx, cy, 220, lonToSvgAngle(tr.tropicalLongitude));
                  const isSel = selectedTransit?.id === tr.id;
                  return (
                    <g
                      key={`tr_${tr.id}`}
                      onClick={() => handleSelectTransit(tr)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isSel ? 14 : 12}
                        fill={isSel ? '#065F46' : '#081716'}
                        stroke={tr.isRetrograde ? '#FB7185' : '#34D399'}
                        strokeWidth={isSel ? 1.7 : 1}
                      />
                      <text
                        x={pt.x}
                        y={pt.y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize="15"
                        fill={tr.isRetrograde ? '#FDA4AF' : '#6EE7B7'}
                      >
                        {`${tr.glyph}\uFE0E`}
                      </text>
                    </g>
                  );
                })}

              {/* Clickable Inner Natal Planets */}
              {visiblePlanets.map((planet) => {
                const angle = lonToSvgAngle(planet.tropicalLongitude);
                const radialShift = staggeredPlanetOffsets.get(planet.id) ?? 0;
                const pt = polarToCartesian(cx, cy, 146 + radialShift, angle);
                const degPt = polarToCartesian(cx, cy, 146 + radialShift + 25, angle);
                const isSel = selectedPlanet?.id === planet.id;
                const isAct = highlightedPlanetIds.includes(planet.id);
                const isTroubled = planet.dignity === 'Düşüş' || planet.dignity === 'Zararlı';

                return (
                  <g
                    key={planet.id}
                    onClick={() => handleSelectPlanet(planet)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSel ? 17 : isAct ? 15 : 13.5}
                      fill={isSel ? '#D4AF37' : isAct ? '#132422' : '#0B1218'}
                      stroke={isSel ? '#FFF4CC' : isTroubled ? '#FB7185' : '#D4AF37'}
                      strokeWidth={isSel ? 1.9 : 1.1}
                    />
                    <text
                      x={pt.x}
                      y={pt.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={isSel ? '19' : '17'}
                      fill={isSel ? '#060A0E' : isTroubled ? '#FDA4AF' : '#F4EFE0'}
                    >
                      {`${planet.glyph}\uFE0E`}
                    </text>
                    {isSel && (
                    <text
                      x={degPt.x}
                      y={degPt.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize="13"
                      fontWeight="600"
                      fill="#FFF4CC"
                    >
                      {planet.tropicalDegreeInSign}°
                    </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 text-[13px] text-[#9AA2A5] py-1.5">
            <span className="text-[#34D399]">― Uyumlu</span>
            <span className="text-[#FB7185]">-- Zorlayıcı</span>
            <span className="text-[#F2D680]">● Natal</span>
            <span className="text-[#6EE7B7]">● Transit ({scrubbedDateLabel})</span>
          </div>
        </div>
      )}

      {/* Quiet Footer Action Strip */}
      <div className="px-3.5 py-2.5 border-t border-[#D4AF37]/14 flex items-center justify-between gap-3">
        <div className="min-w-0 text-[13px] text-[#B9B2A0] truncate">
          Yönetici: <strong className="text-[#F4EFE0]">{dossier.hellenisticProfile.chartRulerTr}</strong>
          <span className="mx-1.5">·</span>
          <span>Ev, gezegen veya açıya dokun</span>
        </div>

        {isSpeaking ? (
          <button
            type="button"
            onClick={onStopSpeaking}
            className="h-11 px-3 rounded-lg bg-[#FB7185] text-[#060A0E] text-[13px] font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer shrink-0"
          >
            <VolumeX className="w-3.5 h-3.5" />
            <span>Sustur</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={isThinking}
            onClick={() => {
              playOrbChime();
              onTouchOrb();
            }}
            className="h-11 px-4 rounded-full bg-[#D4AF37]/18 hover:bg-[#D4AF37] text-[#F2D680] hover:text-[#060A0E] border border-[#D4AF37]/40 text-[13px] font-semibold whitespace-nowrap cursor-pointer shrink-0 transition-colors disabled:opacity-45"
          >
            Haritayı Tara
          </button>
        )}
      </div>

      {/* Interactive Slide-Up Glassmorphic Bottom Sheet (Planet / House / Aspect / Transit) */}
      <AnimatePresence>
        {hasSheet && (
          <>
            {/* Backdrop (mobile only) */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={clearSelection}
              className="lg:hidden fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px]"
            />

            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              className="fixed lg:static inset-x-0 bottom-[calc(60px+env(safe-area-inset-bottom))] lg:bottom-auto z-50 rounded-t-3xl lg:rounded-none border-t border-[#D4AF37]/45 bg-[#081318]/95 backdrop-blur-2xl p-4 sm:p-5 space-y-3 shadow-[0_-18px_50px_rgba(0,0,0,0.85)]"
            >
              {/* Mobile Drag Handle */}
              <div className="lg:hidden w-10 h-1 rounded-full bg-[#D4AF37]/40 mx-auto -mt-1 mb-1" />

              {selectedPlanet && (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-retro text-base font-bold text-[#F4EFE0] flex items-center gap-2">
                        <span className="text-[#F2D680]">{selectedPlanet.glyph}</span>
                        <span>
                          {selectedPlanet.nameTr} · {selectedPlanet.tropicalSign.nameTr}
                        </span>
                      </h3>
                      <p className="text-[13px] font-mono text-[#9AA2A5] mt-0.5">
                        {formatDegree(selectedPlanet.tropicalDegreeInSign, selectedPlanet.tropicalMinutes)} · {selectedPlanet.house}. Ev ({HOUSE_SHORT_TITLES[selectedPlanet.house]}) · {selectedPlanet.dignity}
                        {selectedPlanet.isRetrograde ? ' · Retro ℞' : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={clearSelection}
                      aria-label="Kapat"
                      className="p-1 text-[#9AA2A5] hover:text-[#F2D680] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-[13px] text-[#E5DFD0] leading-relaxed">
                    {PLANET_PLAIN_ROLE[selectedPlanet.id] || ''} Şu an hayatında en çok{' '}
                    <strong className="text-[#F2D680]">
                      {HOUSE_SHORT_TITLES[selectedPlanet.house]} ({selectedPlanet.house}. Ev)
                    </strong>{' '}
                    konularını tetikliyor.
                  </p>

                  {selectedPlanetAspects.length > 0 && (
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-[#B9B2A0]">
                      {selectedPlanetAspects.map((asp, i) => {
                        const other = asp.planet1.id === selectedPlanet.id ? asp.planet2 : asp.planet1;
                        return (
                          <button
                            key={i}
                            type="button"
                            onClick={() => handleSelectAspect(asp)}
                            className="hover:text-[#F2D680] cursor-pointer underline-offset-2 hover:underline"
                          >
                            <span className={asp.nature === 'Zorlayıcı' ? 'text-[#FB7185]' : 'text-[#34D399]'}>
                              {asp.symbol}
                            </span>{' '}
                            {other.nameTr} ({asp.orb.toFixed(1)}°)
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={isThinking}
                    onClick={() => {
                      playOrbChime();
                      onAskAboutPlacement(
                        `${formatDegree(selectedPlanet.tropicalDegreeInSign, selectedPlanet.tropicalMinutes)} ${selectedPlanet.tropicalSign.nameTr} ve ${selectedPlanet.house}. evde duran ${selectedPlanet.nameTr} (${selectedPlanet.dignity}) yerleşimim gerçek hayatımda ne getirir? Net, kısa söyle.`
                      );
                      clearSelection();
                    }}
                    className="w-full h-10 rounded-xl bg-[#D4AF37] hover:bg-[#F2D680] text-[#060A0E] text-[13px] font-bold cursor-pointer transition-colors"
                  >
                    Bu Yerleşimi Müneccime’ye Sor
                  </button>
                </>
              )}

              {selectedTransit && (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-retro text-base font-bold text-[#6EE7B7] flex items-center gap-2">
                        <span>{selectedTransit.glyph}</span>
                        <span>
                          Canlı Transit · {selectedTransit.nameTr}
                        </span>
                      </h3>
                      <p className="text-[13px] font-mono text-[#9AA2A5] mt-0.5">
                        {scrubbedDateLabel} · {formatDegree(selectedTransit.degInSign, selectedTransit.min)} {selectedTransit.signTr}
                        {selectedTransit.isRetrograde ? ' · Retro ℞' : ' · Düz Seyir'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={clearSelection}
                      aria-label="Kapat"
                      className="p-1 text-[#9AA2A5] hover:text-[#F2D680] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-[13px] text-[#E5DFD0] leading-relaxed">
                    {scrubbedDateLabel} tarihinde {selectedTransit.nameTr}, {selectedTransit.signTr} burcunda{' '}
                    {selectedTransit.isRetrograde
                      ? 'geri harekette olacak; bu alanda eski hesaplar ve gecikmeler öne çıkar.'
                      : 'ileri harekette olacak; kararlar daha hızlı somutlaşır.'}
                  </p>
                  <button
                    type="button"
                    disabled={isThinking}
                    onClick={() => {
                      playOrbChime();
                      onAskAboutPlacement(
                        `${scrubbedDateLabel} tarihindeki ${selectedTransit.nameTr} ${selectedTransit.signTr} (${selectedTransit.isRetrograde ? 'Retro' : 'Düz'}) geçişi doğum haritamı nasıl etkiler? Kısa ve net tahmin ver.`,
                        'future'
                      );
                      clearSelection();
                    }}
                    className="w-full h-10 rounded-xl bg-[#10B981] hover:bg-[#34D399] text-[#060A0E] text-[13px] font-bold cursor-pointer"
                  >
                    Bu Transit Tarihini Yorumlat
                  </button>
                </>
              )}

              {selectedAspect && (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-retro text-base font-bold text-[#F4EFE0]">
                        <span className={selectedAspect.nature === 'Zorlayıcı' ? 'text-[#FB7185]' : 'text-[#34D399]'}>
                          {selectedAspect.symbol}
                        </span>{' '}
                        {selectedAspect.planet1.nameTr} – {selectedAspect.planet2.nameTr} ({selectedAspect.typeTr})
                      </h3>
                      <p className="text-[13px] font-mono text-[#9AA2A5] mt-0.5">
                        Keskinlik (Orb): {selectedAspect.orb.toFixed(2)}° · {selectedAspect.nature}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={clearSelection}
                      aria-label="Kapat"
                      className="p-1 text-[#9AA2A5] hover:text-[#F2D680] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-[13px] text-[#E5DFD0] leading-relaxed">
                    {selectedAspect.nature === 'Zorlayıcı'
                      ? `${selectedAspect.planet1.nameTr} ile ${selectedAspect.planet2.nameTr} birbirini zorluyor; burada iç çatışma, sabırsızlık ve ani kopma riski yüksektir.`
                      : `${selectedAspect.planet1.nameTr} ile ${selectedAspect.planet2.nameTr} birbirini destekliyor; doğru hamlede doğal akış ve fırsat getirir.`}
                  </p>
                  <button
                    type="button"
                    disabled={isThinking}
                    onClick={() => {
                      playOrbChime();
                      onAskAboutPlacement(
                        `Haritamdaki ${selectedAspect.planet1.nameTr} ${selectedAspect.typeTr} ${selectedAspect.planet2.nameTr} (orb ${selectedAspect.orb.toFixed(1)}°) açısının hayatımdaki somut karşılığı nedir? Kısa söyle.`
                      );
                      clearSelection();
                    }}
                    className="w-full h-10 rounded-xl bg-[#D4AF37] hover:bg-[#F2D680] text-[#060A0E] text-[13px] font-bold cursor-pointer"
                  >
                    Bu Açıyı Müneccime’ye Sor
                  </button>
                </>
              )}

              {inspectedHouseInfo && selectedHouseCusp && (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-retro text-base font-bold text-[#F4EFE0]">
                        {selectedHouseCusp.house}. Ev · {HOUSE_SHORT_TITLES[selectedHouseCusp.house]}
                      </h3>
                      <p className="text-[13px] font-mono text-[#9AA2A5] mt-0.5">
                        Kapı: {formatDegree(selectedHouseCusp.degreeInSign, selectedHouseCusp.minutes)} {selectedHouseCusp.sign.nameTr} ·{' '}
                        {inspectedHouseInfo.band}
                        {selectedHouseKp ? ` · KP ${selectedHouseKp.starLord}/${selectedHouseKp.subLord}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={clearSelection}
                      aria-label="Kapat"
                      className="p-1 text-[#9AA2A5] hover:text-[#F2D680] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-[13px] text-[#E5DFD0] leading-relaxed">
                    {HOUSE_PLAIN_MEANINGS[selectedHouseCusp.house]}
                  </p>

                  {planetsInSelectedHouse.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {planetsInSelectedHouse.map((pl) => (
                        <button
                          key={pl.id}
                          type="button"
                          onClick={() => handleSelectPlanet(pl)}
                          className="px-2.5 py-1 rounded-lg bg-[#D4AF37]/14 border border-[#D4AF37]/30 text-[13px] font-semibold text-[#F2D680] cursor-pointer"
                        >
                          {pl.glyph} {pl.nameTr}
                        </button>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={isThinking}
                    onClick={() => {
                      playOrbChime();
                      onAskAboutPlacement(
                        `${selectedHouseCusp.house}. evim (${HOUSE_SHORT_TITLES[selectedHouseCusp.house]}) ${selectedHouseCusp.sign.nameTr} burcunda ve "${inspectedHouseInfo.band}" görünüyor. Somut olarak ne beklemeliyim?`
                      );
                      clearSelection();
                    }}
                    className="w-full h-10 rounded-xl bg-[#D4AF37] hover:bg-[#F2D680] text-[#060A0E] text-[13px] font-bold cursor-pointer"
                  >
                    Bu Evi Müneccime’ye Sor
                  </button>
                </>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Zoomed Tarot Lightbox */}
      {inspectedTableCard && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setInspectedTableCard(null)}
        >
          <div
            className="glass-panel rounded-2xl p-5 max-w-sm w-full flex flex-col items-center text-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between border-b border-[#D4AF37]/20 pb-2">
              <span className="text-[13px] font-semibold text-[#F2D680]">
                {inspectedTableCard.position.titleTr}
              </span>
              <button
                type="button"
                aria-label="Kapat"
                onClick={() => setInspectedTableCard(null)}
                className="text-[#9AA2A5] hover:text-[#F4EFE0] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <TarotCardVisual
              card={inspectedTableCard.card}
              isReversed={inspectedTableCard.isReversed}
              foilShimmer
              size="xl"
            />
            <h4 className="font-retro text-lg font-bold text-[#F4EFE0]">
              {inspectedTableCard.card.nameTr} ({inspectedTableCard.isReversed ? 'Ters' : 'Düz'})
            </h4>
            <p className="text-[13px] text-[#B9B2A0] leading-relaxed">
              {inspectedTableCard.isReversed
                ? inspectedTableCard.card.reversedMeaning
                : inspectedTableCard.card.uprightMeaning}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
