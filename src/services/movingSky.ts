import skyVideo from '../assets/sky/vortex.mp4';

/** The app for the store is built without the video (see vite.config.ts). */
export const hasMovingSky = Boolean(skyVideo);

let pending: Promise<Blob> | null = null;

/** The moving sky as one file: a server that cannot send parts of a video still works on an iPhone. */
export function loadMovingSky(): Promise<Blob> {
  if (!hasMovingSky) return Promise.reject(new Error('Bu sürümde hareketli gökyüzü yok.'));
  pending ??= fetch(skyVideo)
    .then((res) => {
      if (!res.ok) throw new Error(`Hareketli gökyüzü yüklenemedi: ${res.status}`);
      return res.blob();
    })
    .catch((err) => {
      pending = null;
      throw err;
    });
  return pending;
}
