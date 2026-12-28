import type { Sky } from './skies';

let latest: { id: string; file: Promise<Blob> } | null = null;

/** The moving sky as one file: a server that cannot send parts of a video still works on an iPhone. */
export function loadMovingSky(sky: Sky): Promise<Blob> {
  if (latest?.id === sky.id) return latest.file;
  const file = fetch(sky.video).then((res) => {
    if (!res.ok) throw new Error(`Hareketli gökyüzü yüklenemedi: ${res.status}`);
    return res.blob();
  });
  latest = { id: sky.id, file };
  file.catch(() => {
    if (latest?.file === file) latest = null;
  });
  return file;
}
