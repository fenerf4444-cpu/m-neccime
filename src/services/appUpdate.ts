const CHECK_EVERY_MS = 15 * 60_000;
const HIDDEN_FOR_MS = 60_000;

const hasUnsentText = () =>
  [...document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input[type="text"], input:not([type]), textarea')].some(
    (field) => field.value.trim() !== ''
  );

/**
 * Keeps an open or installed app on the current version. The service worker serves the saved
 * copy first, so without this a visitor could go on seeing an old version for days.
 */
export function keepAppUpdated(): void {
  const container = navigator.serviceWorker;
  // On a first visit the worker takes over a page that is already current.
  if (!container?.controller) return;

  let updated = false;
  container.addEventListener('controllerchange', () => {
    if (updated) return;
    updated = true;
    // Right after opening nothing is lost by reloading.
    if (performance.now() < 15_000) {
      window.location.reload();
      return;
    }
    // Later it waits until the tab has been out of sight for a while with no half-written text.
    let timer: number | undefined;
    const schedule = () => {
      window.clearTimeout(timer);
      if (!document.hidden) return;
      timer = window.setTimeout(() => {
        if (!hasUnsentText()) window.location.reload();
      }, HIDDEN_FOR_MS);
    };
    document.addEventListener('visibilitychange', schedule);
    schedule();
  });

  const check = () => {
    if (!navigator.onLine) return;
    void container.ready.then((registration) => registration.update()).catch(() => undefined);
  };
  setInterval(check, CHECK_EVERY_MS);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) check();
  });
}
