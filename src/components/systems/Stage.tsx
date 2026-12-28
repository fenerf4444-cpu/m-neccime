import React, { useEffect, useRef, useState } from 'react';

/** Holds the moving parts (`fx-*` in index.css) still until the figure is on screen. */
export const Stage: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(() => typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    const el = ref.current;
    if (seen || !el) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setSeen(true), { rootMargin: '0px 0px -12% 0px' });
    observer.observe(el);
    return () => observer.disconnect();
  }, [seen]);
  return <div ref={ref} data-stage={seen ? 'play' : 'wait'} className={className}>{children}</div>;
};

/** Place in the order of appearance; `wait` holds a part back by that many milliseconds. */
export const nth = (i: number, more: Record<string, string | number> = {}) => ({ '--i': i, ...more }) as React.CSSProperties;
