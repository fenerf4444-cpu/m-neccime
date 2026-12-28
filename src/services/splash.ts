/** The eye in index.html has opened and blinked once by then. */
const ONE_BLINK_MS = 1700;
const FADE_MS = 400;

/** Takes the opening screen away once the app is drawn under it. */
export function endSplash(): void {
  const splash = document.getElementById('splash');
  if (!splash) return;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Counted on the eye's own clock: a slow start is not made slower.
  const shown = (splash.querySelector('svg')?.getCurrentTime() ?? 0) * 1000;
  const wait = still ? 0 : Math.max(0, ONE_BLINK_MS - shown);
  window.setTimeout(() => {
    requestAnimationFrame(() => {
      splash.classList.add('done');
      window.setTimeout(() => splash.remove(), FADE_MS);
    });
  }, wait);
}
