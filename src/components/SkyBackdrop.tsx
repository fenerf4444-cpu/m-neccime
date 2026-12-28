import React, { useEffect, useRef, useState } from 'react';
import { loadMovingSky } from '../services/movingSky';
import { currentSky, turnSky } from '../services/skies';

/** Past this many pixels the person is reading, and the sky steps back behind the text. */
const READING_FROM = 160;
/** The words come first; the moving sky loads after them. */
const LOAD_AFTER_MS = 1500;
/** Coming back after this long counts as a new visit, with a new sky. */
const NEW_VISIT_MS = 10 * 60 * 1000;

/** People who asked for less motion or less data keep the still picture. */
function wantsStill(): boolean {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches || connection?.saveData === true;
}

/**
 * A moving sky behind the whole app. It rests while nobody can see it, to spare the battery,
 * and is dimmed on the tabs that put text over its brightest part.
 */
export const SkyBackdrop: React.FC<{ still: boolean; dim: boolean }> = ({ still, dim }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [sky, setSky] = useState(currentSky);
  const [source, setSource] = useState<string | null>(null);
  const [started, setStarted] = useState(false);
  const [reading, setReading] = useState(false);
  const [hidden, setHidden] = useState(document.hidden);
  const resting = still || reading || hidden;

  useEffect(() => {
    const check = () => setReading(window.scrollY > READING_FROM);
    let hiddenAt = 0;
    const checkHidden = () => {
      setHidden(document.hidden);
      if (document.hidden) hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > NEW_VISIT_MS) setSky(turnSky());
    };
    check();
    window.addEventListener('scroll', check, { passive: true });
    document.addEventListener('visibilitychange', checkHidden);
    return () => {
      window.removeEventListener('scroll', check);
      document.removeEventListener('visibilitychange', checkHidden);
    };
  }, []);

  useEffect(() => {
    setSource(null);
    setStarted(false);
    if (wantsStill()) return;
    let cancelled = false;
    let url: string | null = null;
    const timer = window.setTimeout(() => {
      loadMovingSky(sky)
        .then((blob) => {
          if (cancelled) return;
          url = URL.createObjectURL(blob);
          setSource(url);
        })
        // Offline or a weak connection: the still picture stays.
        .catch(() => undefined);
    }, LOAD_AFTER_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (url) URL.revokeObjectURL(url);
    };
  }, [sky]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !source) return;
    if (resting) video.pause();
    // A phone in low power mode refuses to play; the still picture stays.
    else video.play().catch(() => undefined);
  }, [source, resting]);

  return (
    <div aria-hidden="true" className="fixed inset-x-0 top-0 h-lvh z-0 pointer-events-none overflow-hidden bg-[#060A14]">
      <img src={sky.still} alt="" fetchPriority="high" className="w-full h-full object-cover object-[50%_54%]" />
      {source && (
        <video
          ref={videoRef}
          src={source}
          muted
          loop
          playsInline
          disablePictureInPicture
          tabIndex={-1}
          onPlaying={() => setStarted(true)}
          className={`absolute inset-0 w-full h-full object-cover object-[50%_54%] ${started ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(6,10,20,0.18),rgba(6,10,20,0.52)_42%,rgba(6,10,20,0.66))]" />
      {/* A wide screen crops to the brightest part, behind the smallest text. */}
      <div className="absolute inset-0 hidden min-[900px]:block bg-[#060A14]/45" />
      <div className={`absolute inset-0 bg-[#060A14] transition-opacity duration-700 ${reading ? 'opacity-65' : dim ? 'opacity-35' : 'opacity-0'}`} />
    </div>
  );
};
