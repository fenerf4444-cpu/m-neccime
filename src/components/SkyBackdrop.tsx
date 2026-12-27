import React, { useEffect, useState } from 'react';
import skyTall from '../assets/sky/app-sky.webp';
import skyWide from '../assets/sky/app-sky-wide.webp';

/** Past this many pixels the person is reading, and the sky steps back behind the text. */
const READING_FROM = 160;

/** A real night sky behind the whole app. */
export const SkyBackdrop: React.FC = () => {
  const [reading, setReading] = useState(false);

  useEffect(() => {
    const check = () => setReading(window.scrollY > READING_FROM);
    check();
    window.addEventListener('scroll', check, { passive: true });
    return () => window.removeEventListener('scroll', check);
  }, []);

  return (
    <div aria-hidden="true" className="fixed inset-x-0 top-0 h-lvh z-0 pointer-events-none overflow-hidden bg-[#060A14]">
      <picture>
        <source media="(min-width: 900px)" srcSet={skyWide} />
        <img src={skyTall} alt="" fetchPriority="high" className="sky-photo w-full h-full object-cover" />
      </picture>
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(6,10,20,0.3),rgba(6,10,20,0.62)_42%,rgba(6,10,20,0.72))]" />
      <div className={`absolute inset-0 bg-[#060A14] transition-opacity duration-700 ${reading ? 'opacity-65' : 'opacity-0'}`} />
    </div>
  );
};
