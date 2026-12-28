import girdapVideo from '../assets/sky/sky-girdap.mp4';
import girdapStill from '../assets/sky/sky-girdap-still.webp';
import girdapShare from '../assets/sky/sky-girdap-share.webp';
import auroraVideo from '../assets/sky/sky-aurora.mp4';
import auroraStill from '../assets/sky/sky-aurora-still.webp';
import auroraShare from '../assets/sky/sky-aurora-share.webp';
import karadelikVideo from '../assets/sky/sky-karadelik.mp4';
import karadelikStill from '../assets/sky/sky-karadelik-still.webp';
import karadelikShare from '../assets/sky/sky-karadelik-share.webp';
import dolunayVideo from '../assets/sky/sky-dolunay.mp4';
import dolunayStill from '../assets/sky/sky-dolunay-still.webp';
import dolunayShare from '../assets/sky/sky-dolunay-share.webp';
import bulutsuVideo from '../assets/sky/sky-bulutsu.mp4';
import bulutsuStill from '../assets/sky/sky-bulutsu-still.webp';
import bulutsuShare from '../assets/sky/sky-bulutsu-share.webp';

export interface Sky {
  id: string;
  video: string;
  /** The first frame of the video, on screen until it plays. */
  still: string;
  /** One sharp frame for the pictures people share. */
  share: string;
}

/** Every scene keeps its light above the middle and its lower part dark, so text reads the same on all. */
export const SKIES: Sky[] = [
  { id: 'girdap', video: girdapVideo, still: girdapStill, share: girdapShare },
  { id: 'aurora', video: auroraVideo, still: auroraStill, share: auroraShare },
  { id: 'karadelik', video: karadelikVideo, still: karadelikStill, share: karadelikShare },
  { id: 'dolunay', video: dolunayVideo, still: dolunayStill, share: dolunayShare },
  { id: 'bulutsu', video: bulutsuVideo, still: bulutsuStill, share: bulutsuShare },
];

const STORAGE_KEY = 'muneccime_sky_v1';

/** The scene after the one shown last; the first visit starts with the first one. */
export function skyAfter(lastId: string | null): Sky {
  return SKIES[(SKIES.findIndex((s) => s.id === lastId) + 1) % SKIES.length];
}

let current: Sky | null = null;

/** Moves on to the next scene and remembers it for the next opening. */
export function turnSky(): Sky {
  let last = current?.id ?? null;
  try {
    last ??= localStorage.getItem(STORAGE_KEY);
    current = skyAfter(last);
    localStorage.setItem(STORAGE_KEY, current.id);
  } catch {
    // Storage may be blocked; the scenes then start from the first one each time.
    current = skyAfter(last);
  }
  return current;
}

/** The scene on screen now. Each opening of the app starts with a new one. */
export function currentSky(): Sky {
  return current ?? turnSky();
}
