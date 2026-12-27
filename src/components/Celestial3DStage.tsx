import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import type { FortuneDossier, PlanetId, PlanetPosition } from '../types';
import type { SynastryNarrativeReport } from '../services/fortuneNarrativeEngine';
import { ChartScene, type SceneHandlers } from './chart3d/ChartScene';

interface Celestial3DStageProps {
  dossier: FortuneDossier;
  activeSynastry?: SynastryNarrativeReport | null;
  houseTitles: Record<number, string>;
  highlightedPlanets: string[];
  highlightedHouses: number[];
  /** The moment whose sky is shown around the birth chart. */
  date: Date;
  month: { start: Date; end: Date };
  onSelectPlanet: (planet: PlanetPosition) => void;
  onSelectHouse: (house: number) => void;
  onSelectSkyPlanet: (id: PlanetId) => void;
  onWebGLUnsupported: () => void;
}

const VIEWS = [
  { id: 'tilt', label: 'Eğik' },
  { id: 'top', label: 'Üstten' },
] as const;

export const Celestial3DStage: React.FC<Celestial3DStageProps> = ({
  dossier,
  activeSynastry = null,
  houseTitles,
  highlightedPlanets,
  highlightedHouses,
  date,
  month,
  onSelectPlanet,
  onSelectHouse,
  onSelectSkyPlanet,
  onWebGLUnsupported,
}) => {
  const canvasRef = useRef<HTMLDivElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<ChartScene | null>(null);
  const still = Boolean(useReducedMotion());
  const [lost, setLost] = useState(false);
  const [view, setView] = useState<'tilt' | 'top'>('tilt');

  // The scene lives as long as the stage; it always calls the latest handlers.
  const handlers = useRef<Omit<SceneHandlers, 'onContext'> & { onUnsupported: () => void }>(null!);
  handlers.current = {
    onPlanet: onSelectPlanet,
    onHouse: onSelectHouse,
    onSkyPlanet: onSelectSkyPlanet,
    onUnsupported: onWebGLUnsupported,
  };

  useEffect(() => {
    try {
      sceneRef.current = new ChartScene(
        canvasRef.current!,
        labelsRef.current!,
        {
          onPlanet: (p) => handlers.current.onPlanet(p),
          onHouse: (h) => handlers.current.onHouse(h),
          onSkyPlanet: (id) => handlers.current.onSkyPlanet(id),
          onContext: setLost,
        },
        still
      );
    } catch {
      handlers.current.onUnsupported();
      return;
    }
    return () => {
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [still]);

  const planetKey = highlightedPlanets.join();
  const houseKey = highlightedHouses.join();
  useEffect(() => {
    sceneRef.current?.setHighlight(highlightedPlanets, highlightedHouses);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planetKey, houseKey, still]);

  useEffect(() => {
    sceneRef.current?.setChart(dossier, activeSynastry, houseTitles);
  }, [dossier, activeSynastry, houseTitles, still]);

  useEffect(() => {
    sceneRef.current?.setMonth(month);
    // The month is a new object on every render; only its first day tells months apart.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month.start.getTime(), still]);

  useEffect(() => {
    sceneRef.current?.setSky(date.getTime());
  }, [date, still]);

  return (
    <div className="relative w-full h-full select-none overflow-hidden" role="img" aria-label="Üç boyutlu doğum haritası: ortada Dünya, çevresinde evler, burçlar ve seçilen günün gezegenleri">
      <div ref={canvasRef} className="absolute inset-0" />
      <div ref={labelsRef} aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden" />
      {lost && (
        <p className="absolute inset-0 grid place-items-center bg-[#050912] p-6 text-center text-sm text-[#E5DFD0]">
          3D harita yeniden açılıyor…
        </p>
      )}
      <div className="absolute right-3 top-3 flex rounded-full bg-[#050912]/70 border border-[#D4AF37]/25 p-0.5">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            aria-pressed={view === v.id}
            onClick={() => {
              setView(v.id);
              sceneRef.current?.view(v.id);
            }}
            className={`h-10 px-3.5 rounded-full text-[13px] font-semibold cursor-pointer ${view === v.id ? 'bg-[#D4AF37]/25 text-[#F2D680]' : 'text-[#B9B2A0]'}`}
          >
            {v.label}
          </button>
        ))}
      </div>
    </div>
  );
};
