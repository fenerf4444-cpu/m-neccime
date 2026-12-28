/**
 * Gives the browser one history entry for each step a person can take back inside the app, so the
 * phone's back button returns to the screen before instead of leaving the site. An entry is added
 * right after the tap that made the step; browsers skip entries a page adds on its own.
 */

let tabSteps = 0;
let layerSteps = 0;
let goBack: () => boolean = () => false;
/** A jump the app asked for is under way; the event it causes is not the person's. */
let isMoving = false;
let isQueued = false;

const placeOf = (state: unknown): number => Number((state as { step?: number } | null)?.step) || 0;

function match(): void {
  isQueued = false;
  if (isMoving) return;
  const wanted = tabSteps + layerSteps;
  const at = placeOf(history.state);
  if (at > wanted) {
    isMoving = true;
    history.go(wanted - at);
    return;
  }
  for (let step = at + 1; step <= wanted; step++) history.pushState({ step }, '');
}

/** Waits for the rest of the same tap: closing a sheet and opening a tab is one move. */
function queue(): void {
  if (isQueued || typeof window === 'undefined') return;
  isQueued = true;
  setTimeout(match, 0);
}

export function setTabSteps(count: number): void {
  tabSteps = count;
  queue();
}

export function setLayerSteps(count: number): void {
  layerSteps = count;
  queue();
}

/** `onBack` takes one step back in the app and returns false when there is none. */
export function connectBrowserBack(onBack: () => boolean): () => void {
  goBack = onBack;
  const onPop = (e: PopStateEvent) => {
    // A step taken back changes the count, and that change queues the next match by itself.
    if (!isMoving && placeOf(e.state) < tabSteps + layerSteps && goBack()) return;
    isMoving = false;
    queue();
  };
  window.addEventListener('popstate', onPop);
  queue();
  return () => window.removeEventListener('popstate', onPop);
}
