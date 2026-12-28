import {
  BlobSource,
  BufferTarget,
  CanvasSource,
  Input,
  MP4,
  Mp4OutputFormat,
  Output,
  VideoSampleSink,
} from 'mediabunny';
import { loadMovingSky } from './movingSky';
import type { Sky } from './skies';

/** Long enough for a post, and shorter than every sky. */
const SECONDS = 8;
const FRAME_RATE = 24;
const BITRATE = 6_000_000;

/** Lays a finished page over every frame of the moving sky. */
export async function encodeOverSky(
  page: HTMLCanvasElement,
  sky: Sky,
  place: { top: number; height: number },
  signal: AbortSignal,
  onProgress: (share: number) => void,
): Promise<Blob> {
  const input = new Input({ formats: [MP4], source: new BlobSource(await loadMovingSky(sky)) });
  const track = await input.getPrimaryVideoTrack();
  if (!track) throw new Error('Hareketli gökyüzü okunamadı.');

  const frame = document.createElement('canvas');
  frame.width = page.width;
  frame.height = page.height;
  const ctx = frame.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Video oluşturulamadı.');

  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target });
  const source = new CanvasSource(frame, { codec: 'avc', bitrate: BITRATE });
  output.addVideoTrack(source, { frameRate: FRAME_RATE });
  try {
    await output.start();
    for await (const sample of new VideoSampleSink(track).samples(0, SECONDS)) {
      try {
        signal.throwIfAborted();
        sample.draw(ctx, 0, place.top, frame.width, place.height);
        ctx.drawImage(page, 0, 0);
        await source.add(sample.timestamp, sample.duration);
        onProgress(Math.min(1, sample.timestamp / SECONDS));
      } finally {
        sample.close();
      }
    }
    await output.finalize();
  } catch (err) {
    if (output.state !== 'finalized') await output.cancel();
    throw err;
  } finally {
    input.dispose();
  }
  if (!target.buffer) throw new Error('Video oluşturulamadı.');
  return new Blob([target.buffer], { type: 'video/mp4' });
}
