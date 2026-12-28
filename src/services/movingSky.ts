import skyVideo from '../assets/sky/vortex.mp4';

let pending: Promise<Blob> | null = null;

/** The moving sky as one file: a server that cannot send parts of a video still works on an iPhone. */
export function loadMovingSky(): Promise<Blob> {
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
