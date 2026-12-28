import { useEffect, useRef } from 'react';

const openLayers: (() => void)[] = [];

/** Closes the window opened last. Returns false when none is open. */
export function closeTopLayer(): boolean {
  const close = openLayers.at(-1);
  close?.();
  return Boolean(close);
}

/** While `open`, the phone's back button closes this window instead of leaving the page. */
export function useBackToClose(open: boolean, onClose: () => void): void {
  const latest = useRef(onClose);
  latest.current = onClose;
  useEffect(() => {
    if (!open) return;
    const close = () => latest.current();
    openLayers.push(close);
    return () => {
      openLayers.splice(openLayers.indexOf(close), 1);
    };
  }, [open]);
}
