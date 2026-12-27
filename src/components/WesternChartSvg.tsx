import React, { useState, useRef } from 'react';
import { WesternChartResult, PlanetPosition, SynastryAspect } from '../types';
import { ZODIAC_SIGNS, normalizeDegrees } from '../services/astronomyEngine';
import { X, Compass, Orbit } from 'lucide-react';

interface WesternChartSvgProps {
  chart: WesternChartResult;
  transitPlanets?: PlanetPosition[];
  outerLabel?: string;
  synastryAspects?: SynastryAspect[];
  defaultShowTransitRing?: boolean;
  titleOverride?: string;
}

export const WesternChartSvg: React.FC<WesternChartSvgProps> = ({
  chart,
  transitPlanets,
  outerLabel = 'Canlı Transit',
  synastryAspects,
  defaultShowTransitRing = false,
  titleOverride,
}) => {
  const [selectedPlanet, setSelectedPlanet] = useState<PlanetPosition | null>(
    chart.planets.find((p) => p.id === 'sun') || chart.planets[0]
  );
  const [selectedSource, setSelectedSource] = useState<'inner' | 'outer'>('inner');
  const [aspectFilter, setAspectFilter] = useState<'all' | 'Uyumlu' | 'Zorlayıcı'>('all');
  const [showOuterRing, setShowOuterRing] = useState<boolean>(
    defaultShowTransitRing || Boolean(synastryAspects)
  );
  const [probeAngle, setProbeAngle] = useState<number | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);

  const cx = 310;
  const cy = 310;
  const rOuter = 278;
  const rTicks = 266;
  const rZodiac = 236;
  const rOuterPlanets = 216;
  const rPlanets = showOuterRing && transitPlanets ? 176 : 204;
  const rInner = showOuterRing && transitPlanets ? 140 : 148;

  const ascDeg = chart.ascendant.tropicalLongitude;
  const rotationOffset = 180 - ascDeg;

  const toRad = (deg: number) => ((deg + rotationOffset) * Math.PI) / 180;

  const getXY = (deg: number, radius: number) => {
    const rad = toRad(deg);
    return {
      x: cx - radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad),
    };
  };

  const describeArc = (startDeg: number, endDeg: number, rIn: number, rOut: number) => {
    const p1 = getXY(startDeg, rOut);
    const p2 = getXY(endDeg, rOut);
    const p3 = getXY(endDeg, rIn);
    const p4 = getXY(startDeg, rIn);
    return `M ${p1.x} ${p1.y} A ${rOut} ${rOut} 0 0 1 ${p2.x} ${p2.y} L ${p3.x} ${p3.y} A ${rIn} ${rIn} 0 0 0 ${p4.x} ${p4.y} Z`;
  };

  // Resolve close planet collisions visually along radial rings
  const resolveRadialMap = (list: PlanetPosition[], baseRadius: number, step: number) => {
    const sorted = [...list].sort((a, b) => a.tropicalLongitude - b.tropicalLongitude);
    const map = new Map<string, number>();
    sorted.forEach((p, idx) => {
      let offset = 0;
      if (idx > 0) {
        const prev = sorted[idx - 1];
        const diff = Math.abs(p.tropicalLongitude - prev.tropicalLongitude);
        if (diff < 11) {
          const prevR = map.get(prev.id) || baseRadius;
          offset = prevR === baseRadius ? -step : 0;
        }
      }
      map.set(p.id, baseRadius + offset);
    });
    return map;
  };

  const planetRadiusMap = resolveRadialMap(chart.planets, rPlanets, 21);
  const outerRadiusMap = transitPlanets ? resolveRadialMap(transitPlanets, rOuterPlanets, 18) : new Map<string, number>();

  const visibleAspects = chart.aspects.filter((a) => {
    if (selectedPlanet && selectedSource === 'inner' && a.planet1.id !== selectedPlanet.id && a.planet2.id !== selectedPlanet.id) {
      return false;
    }
    if (aspectFilter !== 'all' && a.nature !== aspectFilter) return false;
    return true;
  });

  const visibleSynastryAspects = (synastryAspects || []).filter((a) => {
    if (selectedPlanet) {
      if (selectedSource === 'inner' && a.personAPlanet.id !== selectedPlanet.id) return false;
      if (selectedSource === 'outer' && a.personBPlanet.id !== selectedPlanet.id) return false;
    }
    if (aspectFilter !== 'all' && a.nature !== aspectFilter) return false;
    return true;
  });

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const scaleX = 620 / rect.width;
    const scaleY = 620 / rect.height;
    const sx = (e.clientX - rect.left) * scaleX;
    const sy = (e.clientY - rect.top) * scaleY;
    const dx = cx - sx;
    const dy = sy - cy;
    const dist = Math.hypot(dx, dy);
    if (dist < 40 || dist > rOuter + 12) {
      setProbeAngle(null);
      return;
    }
    const rad = Math.atan2(dy, dx);
    const eclipticLon = normalizeDegrees((rad * 180) / Math.PI - rotationOffset);
    setProbeAngle(eclipticLon);
  };

  const probeInfo = (() => {
    if (probeAngle === null) return null;
    const signIdx = Math.floor(probeAngle / 30) % 12;
    const sign = ZODIAC_SIGNS[signIdx];
    const degInSign = probeAngle % 30;
    const deg = Math.floor(degInSign);
    const min = Math.floor((degInSign - deg) * 60);
    return { sign, deg, min, lon: probeAngle };
  })();

  const degreeTicks = Array.from({ length: 72 }, (_, i) => i * 5);

  return (
    <div className="bg-[#0D111A] border border-[#1E2638] rounded-xl p-4 sm:p-5 flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-3 border-b border-[#1E2638]">
        <div>
          <h2 className="font-cinzel text-base font-bold text-slate-100 flex items-center gap-2">
            <Compass className="w-4 h-4 text-[#D4A359]" />
            <span>{titleOverride || 'Batı Doğum Çarkı & Usturlap'}</span>
          </h2>
          <p className="text-[13px] text-slate-400 font-mono mt-0.5">
            ASC {chart.ascendant.sign.nameTr} {chart.ascendant.degreeInSign}°{String(chart.ascendant.minutes).padStart(2, '0')}′ · MC {chart.midheaven.sign.nameTr} {chart.midheaven.degreeInSign}°{String(chart.midheaven.minutes).padStart(2, '0')}′
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {transitPlanets && !synastryAspects && (
            <button
              type="button"
              onClick={() => setShowOuterRing((prev) => !prev)}
              className={`px-2.5 py-1.5 rounded-lg border text-[13px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                showOuterRing
                  ? 'border-[#38BDF8] bg-[#38BDF8]/10 text-sky-300'
                  : 'border-[#1E2638] bg-[#07090E] text-slate-400 hover:text-slate-200'
              }`}
            >
              <Orbit className="w-3.5 h-3.5" />
              <span>{showOuterRing ? `${outerLabel} Açık` : `${outerLabel} Ekle`}</span>
            </button>
          )}

          {/* Aspect Filter Segmented Control */}
          <div className="flex items-center gap-1 p-1 bg-[#07090E] border border-[#1E2638] rounded-lg text-[13px]">
            {[
              { id: 'all', label: 'Tümü' },
              { id: 'Uyumlu', label: 'Uyumlu' },
              { id: 'Zorlayıcı', label: 'Zorlayıcı' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setAspectFilter(f.id as 'all' | 'Uyumlu' | 'Zorlayıcı')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  aspectFilter === f.id
                    ? 'bg-[#1E2638] text-[#E5B869]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive Astrolabe Stage with Crosshair Probe HUD */}
      <div className="relative w-full max-w-[560px] mx-auto aspect-square">
        {probeInfo && (
          <div className="pointer-events-none absolute top-1 left-1 z-10 bg-[#07090E]/90 border border-[#1E2638] rounded px-2 py-1 text-[13px] font-mono text-slate-300">
            λ {probeInfo.lon.toFixed(1)}° · {probeInfo.sign.symbol} {probeInfo.deg}°{String(probeInfo.min).padStart(2, '0')}′ {probeInfo.sign.nameTr}
          </div>
        )}

        <svg
          ref={svgRef}
          viewBox="0 0 620 620"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setProbeAngle(null)}
          className="w-full h-full select-none cursor-crosshair"
          role="img"
          aria-label="Batı Doğum Haritası Çarkı"
        >
          <circle cx={cx} cy={cy} r={rOuter} fill="#07090E" stroke="#2A354D" strokeWidth="1.5" />

          {/* 5-degree precision astrolabe ticks */}
          {degreeTicks.map((deg) => {
            const isMajor = deg % 30 === 0;
            const isMid = deg % 10 === 0;
            const p1 = getXY(deg, rOuter);
            const p2 = getXY(deg, isMajor ? rZodiac : isMid ? rTicks - 4 : rTicks);
            return (
              <line
                key={`tick-${deg}`}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={isMajor ? '#475569' : '#1E293B'}
                strokeWidth={isMajor ? '1.2' : '0.7'}
              />
            );
          })}

          {/* 12 Zodiac Segments */}
          {ZODIAC_SIGNS.map((sign) => {
            const mid = (sign.startDegree + sign.endDegree) / 2;
            const textPos = getXY(mid, (rTicks + rZodiac) / 2);

            return (
              <g key={sign.id}>
                <path
                  d={describeArc(sign.startDegree, sign.endDegree, rZodiac, rTicks)}
                  fill="rgba(19, 25, 38, 0.45)"
                  stroke="#263147"
                  strokeWidth="0.8"
                />
                <text
                  x={textPos.x}
                  y={textPos.y + 5}
                  textAnchor="middle"
                  fill={sign.color}
                  fontSize="16"
                  fontWeight="600"
                  className="pointer-events-none"
                >
                  {sign.symbol}
                </text>
              </g>
            );
          })}

          {/* Probe Radial Line */}
          {probeAngle !== null && (() => {
            const pA = getXY(probeAngle, rOuter);
            const pB = getXY(probeAngle, rInner);
            return (
              <line
                x1={pA.x}
                y1={pA.y}
                x2={pB.x}
                y2={pB.y}
                stroke="#D4A359"
                strokeWidth="0.7"
                strokeDasharray="3,3"
                strokeOpacity="0.65"
                className="pointer-events-none"
              />
            );
          })()}

          {/* Inner Rings */}
          <circle cx={cx} cy={cy} r={rZodiac} fill="none" stroke="#334155" strokeWidth="1" />
          {showOuterRing && transitPlanets && (
            <circle
              cx={cx}
              cy={cy}
              r={194}
              fill="none"
              stroke="#1E293B"
              strokeWidth="0.9"
              strokeDasharray="3,3"
            />
          )}
          <circle cx={cx} cy={cy} r={rInner} fill="#090D16" stroke="#2B364F" strokeWidth="1.2" />

          {/* 12 House Cusp Lines */}
          {chart.houses.map((cusp) => {
            const pOuter = getXY(cusp.tropicalLongitude, rZodiac);
            const pInner = getXY(cusp.tropicalLongitude, rInner);
            const isAxis = [1, 4, 7, 10].includes(cusp.house);

            const nextCusp = chart.houses[cusp.house % 12];
            let span = nextCusp.tropicalLongitude - cusp.tropicalLongitude;
            if (span < 0) span += 360;
            const midAngle = cusp.tropicalLongitude + span / 2;
            const labelPos = getXY(midAngle, rInner + 13);

            return (
              <g key={`cusp-${cusp.house}`}>
                <line
                  x1={pInner.x}
                  y1={pInner.y}
                  x2={pOuter.x}
                  y2={pOuter.y}
                  stroke={isAxis ? '#D4A359' : '#1E293B'}
                  strokeWidth={isAxis ? '1.6' : '0.9'}
                  strokeOpacity={isAxis ? 0.95 : 0.75}
                />
                <text
                  x={labelPos.x}
                  y={labelPos.y + 3.5}
                  textAnchor="middle"
                  fill={isAxis ? '#D4A359' : '#64748B'}
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {cusp.house}
                </text>
              </g>
            );
          })}

          {/* Axis Labels */}
          {(() => {
            const ascXY = getXY(chart.ascendant.tropicalLongitude, rOuter + 16);
            const dscXY = getXY(chart.ascendant.tropicalLongitude + 180, rOuter + 16);
            const mcXY = getXY(chart.midheaven.tropicalLongitude, rOuter + 16);
            const icXY = getXY(chart.midheaven.tropicalLongitude + 180, rOuter + 16);
            return (
              <g fontFamily="JetBrains Mono, monospace" fontSize="10" fontWeight="600">
                <text x={ascXY.x} y={ascXY.y + 4} textAnchor="middle" fill="#E5B869">ASC</text>
                <text x={dscXY.x} y={dscXY.y + 4} textAnchor="middle" fill="#94A3B8">DSC</text>
                <text x={mcXY.x} y={mcXY.y + 4} textAnchor="middle" fill="#E5B869">MC</text>
                <text x={icXY.x} y={icXY.y + 4} textAnchor="middle" fill="#94A3B8">IC</text>
              </g>
            );
          })()}

          {/* Aspect Network (Natal or Synastry Cross-Aspects) */}
          <g>
            {synastryAspects
              ? visibleSynastryAspects.slice(0, 28).map((aspect, idx) => {
                  const p1 = getXY(aspect.personAPlanet.tropicalLongitude, rInner - 4);
                  const p2 = getXY(aspect.personBPlanet.tropicalLongitude, rInner - 4);
                  return (
                    <line
                      key={`syn-asp-${idx}`}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke={aspect.color}
                      strokeWidth={aspect.orb <= 1.8 ? '1.7' : '0.9'}
                      strokeOpacity={aspect.orb <= 1.8 ? '0.92' : '0.52'}
                      strokeDasharray={aspect.nature === 'Zorlayıcı' ? '4,3' : undefined}
                    />
                  );
                })
              : visibleAspects.map((aspect, idx) => {
                  const p1 = getXY(aspect.planet1.tropicalLongitude, rInner - 4);
                  const p2 = getXY(aspect.planet2.tropicalLongitude, rInner - 4);
                  return (
                    <line
                      key={`asp-${idx}`}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke={aspect.color}
                      strokeWidth={aspect.orb <= 2 ? '1.6' : '0.9'}
                      strokeOpacity={aspect.orb <= 2 ? '0.9' : '0.55'}
                      strokeDasharray={aspect.nature === 'Zorlayıcı' ? '4,3' : undefined}
                    />
                  );
                })}
          </g>

          {/* Outer Ring Planets (Transits or Person B in Synastry) */}
          {showOuterRing &&
            transitPlanets &&
            transitPlanets.slice(0, 10).map((tp) => {
              const rad = outerRadiusMap.get(tp.id) || rOuterPlanets;
              const pos = getXY(tp.tropicalLongitude, rad);
              const tickOut = getXY(tp.tropicalLongitude, rZodiac);
              const tickIn = getXY(tp.tropicalLongitude, rZodiac - 5);
              const isSelected = selectedSource === 'outer' && selectedPlanet?.id === tp.id;

              return (
                <g
                  key={`outer-${tp.id}`}
                  onClick={() => {
                    if (isSelected) {
                      setSelectedPlanet(null);
                    } else {
                      setSelectedSource('outer');
                      setSelectedPlanet(tp);
                    }
                  }}
                  className="cursor-pointer"
                >
                  <line
                    x1={tickIn.x}
                    y1={tickIn.y}
                    x2={tickOut.x}
                    y2={tickOut.y}
                    stroke="#38BDF8"
                    strokeWidth={isSelected ? '2' : '1'}
                    strokeOpacity="0.8"
                  />
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r="10.5"
                    fill={isSelected ? '#0C4A6E' : '#091525'}
                    stroke="#38BDF8"
                    strokeWidth={isSelected ? '1.7' : '0.9'}
                  />
                  <text
                    x={pos.x}
                    y={pos.y + 4}
                    textAnchor="middle"
                    fill="#7DD3FC"
                    fontSize="11"
                    fontWeight="600"
                    className="pointer-events-none"
                  >
                    {tp.glyph}
                  </text>
                </g>
              );
            })}

          {/* Inner Natal Planets */}
          {chart.planets.map((planet) => {
            const radius = planetRadiusMap.get(planet.id) || rPlanets;
            const glyphPos = getXY(planet.tropicalLongitude, radius);
            const tickOut = getXY(planet.tropicalLongitude, rZodiac);
            const tickIn = getXY(planet.tropicalLongitude, rZodiac - 6);
            const isSelected = selectedSource === 'inner' && selectedPlanet?.id === planet.id;

            return (
              <g
                key={planet.id}
                onClick={() => {
                  if (isSelected) {
                    setSelectedPlanet(null);
                  } else {
                    setSelectedSource('inner');
                    setSelectedPlanet(planet);
                  }
                }}
                className="cursor-pointer"
              >
                <line
                  x1={tickIn.x}
                  y1={tickIn.y}
                  x2={tickOut.x}
                  y2={tickOut.y}
                  stroke={isSelected ? '#E5B869' : '#64748B'}
                  strokeWidth={isSelected ? '2' : '1'}
                />
                <circle
                  cx={glyphPos.x}
                  cy={glyphPos.y}
                  r="12.5"
                  fill={isSelected ? '#1E2638' : '#0D111A'}
                  stroke={isSelected ? '#D4A359' : '#334155'}
                  strokeWidth={isSelected ? '1.8' : '1'}
                />
                <text
                  x={glyphPos.x}
                  y={glyphPos.y + 4.5}
                  textAnchor="middle"
                  fill={isSelected ? '#E5B869' : '#E2E8F0'}
                  fontSize="12.5"
                  fontWeight="600"
                  className="pointer-events-none"
                >
                  {planet.glyph}
                </text>
                {planet.isRetrograde && (
                  <text
                    x={glyphPos.x + 11}
                    y={glyphPos.y - 6}
                    textAnchor="middle"
                    fill="#F87171"
                    fontSize="8"
                    fontWeight="700"
                  >
                    ℞
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Planet Inspector */}
      {selectedPlanet ? (
        <div className="mt-3 pt-3 border-t border-[#1E2638] flex items-start justify-between gap-4 text-[13px]">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`text-base font-bold ${selectedSource === 'outer' ? 'text-sky-300' : 'text-[#E5B869]'}`}>
                {selectedPlanet.glyph}
              </span>
              <span className="font-semibold text-sm text-slate-100">
                {selectedSource === 'outer' ? `${outerLabel}: ` : ''}
                {selectedPlanet.nameTr} ({selectedPlanet.name})
              </span>
              <span className="text-slate-500">·</span>
              <span className="font-mono text-slate-200">
                {selectedPlanet.tropicalDegreeInSign}°{String(selectedPlanet.tropicalMinutes).padStart(2, '0')}′ {selectedPlanet.tropicalSign.nameTr}
              </span>
              {selectedPlanet.isRetrograde && (
                <span className="font-mono text-rose-400 font-semibold">· Retro (℞)</span>
              )}
            </div>
            <p className="text-slate-400">
              {selectedPlanet.house}. Ev · Asalet: <strong className="text-slate-200">{selectedPlanet.dignity}</strong> · Sideral: {selectedPlanet.siderealDegreeInSign}° {selectedPlanet.siderealSign.nameTr} ({selectedPlanet.nakshatraName} P.{selectedPlanet.nakshatraPada}) · KP Sub: <strong className="text-[#E5B869]">{selectedPlanet.subLord}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSelectedPlanet(null)}
            aria-label="Gezegen seçimini kaldır"
            className="text-slate-400 hover:text-slate-100 p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <p className="mt-3 pt-3 border-t border-[#1E2638] text-[13px] text-slate-500 text-center">
          Açılarını ve detaylarını izole etmek için çark üzerindeki herhangi bir gezegene tıklayın; imleci gezdirerek ekliptik boylamını okuyun.
        </p>
      )}

      {/* Clean Line Legend */}
      <div className="mt-3 pt-2.5 border-t border-[#1E2638] flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-[13px] font-mono text-slate-400">
        <span className="text-[#38BDF8]">― Üçgen (120°)</span>
        <span className="text-[#34D399]">― Sekstil (60°)</span>
        <span className="text-[#D4A359]">― Kavuşum (0°)</span>
        <span className="text-[#F87171]">-- Kare (90°)</span>
        <span className="text-[#FB923C]">-- Karşıt (180°)</span>
        {showOuterRing && transitPlanets && (
          <span className="text-sky-300">● Dış Halka: {outerLabel}</span>
        )}
      </div>
    </div>
  );
};
