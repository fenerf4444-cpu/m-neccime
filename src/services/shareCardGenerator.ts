import type { FortuneDossier, PlanetId } from '../types';
import { SITE_LABEL, SITE_URL } from '../config/site';
import { ZODIAC_SIGNS } from './astronomyEngine';

export type ShareCardKind = 'mirror' | 'daily_card' | 'celebrity_twin' | 'synastry' | 'analysis';
export type ShareCardFormat = 'story' | 'post' | 'square';

export interface ShareCardPayload {
  kind: ShareCardKind;
  kicker: string;
  headline: string;
  body: string;
  badgeText?: string;
  footerNote?: string;
  accentColor?: string;
  /** Draws this person's own chart wheel in place of the eye. */
  sigil?: FortuneDossier;
  /** Up to three subjects with what helps and what asks for effort. */
  bars?: { label: string; support: number; effort: number }[];
}

/** The text that goes with the picture. The link stays clickable where the picture's is not. */
export function buildShareText(payload: ShareCardPayload): string {
  return [
    payload.headline + (payload.badgeText ? ` (${payload.badgeText})` : ''),
    payload.body.trim(),
    payload.footerNote,
    `Kendi haritana bak: ${SITE_URL}`,
    '#müneccime #astroloji #doğumharitası',
  ].filter(Boolean).join('\n\n');
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current) lines.push(current);

  if (lines.length === maxLines && words.length > 0) {
    const consumed = lines.join(' ').length;
    if (consumed < text.length - 1) {
      lines[maxLines - 1] = lines[maxLines - 1].replace(/[.,;:\s]*$/, '') + '…';
    }
  }
  return lines;
}

function drawMysticEye(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  accent: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Star rays
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  const rays = [0, 45, 90, 135, 180, 225, 270, 315];
  for (const deg of rays) {
    const rad = (deg * Math.PI) / 180;
    const inner = deg % 90 === 0 ? 44 : 38;
    const outer = deg % 90 === 0 ? 60 : 50;
    ctx.beginPath();
    ctx.moveTo(Math.cos(rad) * inner, Math.sin(rad) * inner);
    ctx.lineTo(Math.cos(rad) * outer, Math.sin(rad) * outer);
    ctx.stroke();
  }

  // Eye outline
  ctx.beginPath();
  ctx.moveTo(-42, 0);
  ctx.quadraticCurveTo(0, -34, 42, 0);
  ctx.quadraticCurveTo(0, 34, -42, 0);
  ctx.closePath();
  ctx.fillStyle = '#0A161C';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#F2D680';
  ctx.stroke();

  // Iris
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, Math.PI * 2);
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#F2D680';
  ctx.stroke();

  // Pupil
  ctx.beginPath();
  ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = '#060A0E';
  ctx.fill();

  ctx.restore();
}

const SANS = '"Plus Jakarta Sans", system-ui, sans-serif';
const SERIF = '"Fraunces", Georgia, serif';
const SUPPORT = '#199e70';
const EFFORT = '#e66767';

/**
 * Where things go in each format. In a story the phone covers about 250 px at the top and
 * 340 px at the bottom, so everything that must be read, the link included, stays between.
 */
const LAYOUT = {
  story: { height: 1920, pad: 48, emblem: 330, wheel: 480, textTop: 520, wheelTextTop: 750, textBottom: 1455, link: 1560, scale: 1 },
  post: { height: 1350, pad: 44, emblem: 160, wheel: 265, textTop: 320, wheelTextTop: 490, textBottom: 1180, link: 1268, scale: 0.86 },
  square: { height: 1080, pad: 40, emblem: 130, wheel: 0, textTop: 270, wheelTextTop: 0, textBottom: 930, link: 1010, scale: 0.72 },
} as const;

const WHEEL_BODIES: PlanetId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];

/** The person's own sky: every dot and line comes from the calculated chart. */
function drawWheel(ctx: CanvasRenderingContext2D, dossier: FortuneDossier, cx: number, cy: number, r: number) {
  const chart = dossier.westernChart;
  const unknown = dossier.isTimeApproximate;
  const turn = unknown ? 0 : chart.ascendant.tropicalLongitude;
  const at = (longitude: number, radius: number): [number, number] => {
    const a = ((180 - (longitude - turn)) * Math.PI) / 180;
    return [cx + Math.cos(a) * radius, cy + Math.sin(a) * radius];
  };
  const line = (from: [number, number], to: [number, number]) => {
    ctx.beginPath();
    ctx.moveTo(...from);
    ctx.lineTo(...to);
    ctx.stroke();
  };
  ctx.save();
  ctx.strokeStyle = '#D4AF37';
  for (const [radius, width] of [[r, 3], [r * 0.8, 1.5], [r * 0.56, 1]]) {
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#F2D680';
  ctx.font = `${r * 0.13}px ${SANS}`;
  ctx.lineWidth = 1.5;
  for (const sign of ZODIAC_SIGNS) {
    line(at(sign.index * 30, r * 0.8), at(sign.index * 30, r));
    ctx.fillText(`${sign.symbol}\uFE0E`, ...at(sign.index * 30 + 15, r * 0.9));
  }
  const shown = chart.planets.filter((p) => WHEEL_BODIES.includes(p.id) && !(unknown && p.id === 'moon'));
  const ids = new Set(shown.map((p) => p.id));
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.75;
  for (const a of chart.aspects.filter((x) => ids.has(x.planet1.id) && ids.has(x.planet2.id) && x.type !== 'conjunction')) {
    ctx.strokeStyle = a.nature === 'Uyumlu' ? SUPPORT : EFFORT;
    line(at(a.planet1.tropicalLongitude, r * 0.56), at(a.planet2.tropicalLongitude, r * 0.56));
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#FFF8E3';
  ctx.font = `${r * 0.15}px ${SANS}`;
  let ring = 0;
  let previous = -99;
  for (const p of [...shown].sort((a, b) => a.tropicalLongitude - b.tropicalLongitude)) {
    // Neighbours step inwards so their signs do not cover each other.
    ring = p.tropicalLongitude - previous < 11 ? 1 - ring : 0;
    previous = p.tropicalLongitude;
    ctx.beginPath();
    ctx.arc(...at(p.tropicalLongitude, r * 0.56), 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillText(`${p.glyph}\uFE0E`, ...at(p.tropicalLongitude, r * (ring ? 0.47 : 0.68)));
  }
  ctx.restore();
}

export async function renderShareCardBlob(payload: ShareCardPayload, format: ShareCardFormat): Promise<Blob> {
  const { height, pad, scale: base, ...place } = LAYOUT[format];
  if (typeof document !== 'undefined' && 'fonts' in document) {
    // A canvas does not wait for a font on its own and would fall back to another one.
    await Promise.all([
      document.fonts.load('600 40px "Fraunces"', payload.headline),
      document.fonts.load('400 40px "Plus Jakarta Sans"', payload.body),
      document.fonts.load('700 40px "Plus Jakarta Sans"', SITE_LABEL),
    ]).catch(() => undefined);
  }

  const width = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Kart görseli oluşturulamadı.');
  const accent =
    payload.accentColor ?? (payload.kind === 'synastry' ? '#FB7185' : payload.kind === 'mirror' ? '#F2D680' : '#10B981');

  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#071216');
  bg.addColorStop(0.5, '#060A0E');
  bg.addColorStop(1, '#09101C');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);
  const glow = ctx.createRadialGradient(width / 2, place.emblem, 40, width / 2, place.emblem, width * 0.75);
  glow.addColorStop(0, `${accent}30`);
  glow.addColorStop(0.55, '#D4AF3714');
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // The same star dust on every picture.
  ctx.fillStyle = '#F4EFE0';
  let seed = 4219;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < height / 17; i++) {
    ctx.beginPath();
    ctx.arc(nextRand() * width, nextRand() * height, nextRand() * 2.1 + 0.5, 0, Math.PI * 2);
    ctx.globalAlpha = nextRand() * 0.4 + 0.1;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#D4AF3766';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);

  const wheel = payload.sigil && place.wheel > 0;
  if (wheel) drawWheel(ctx, payload.sigil!, width / 2, place.wheel, format === 'story' ? 235 : 190);
  else drawMysticEye(ctx, width / 2, place.emblem, 1.6 * base, accent);

  const areaTop = wheel ? place.wheelTextTop : place.textTop;
  const areaHeight = place.textBottom - areaTop;
  const textWidth = width - 2 * (pad + 72);
  const bars = payload.bars?.slice(0, 3) ?? [];
  const barTop = Math.max(0.01, ...bars.flatMap((b) => [b.support, b.effort]));

  /** Lays the text out at one size; draws only when asked, so the best size is found first. */
  const compose = (scale: number, startY: number | null): number => {
    let y = startY ?? 0;
    const draw = startY !== null;
    const text = (content: string, size: number, font: string, color: string, maxLines: number, leading: number) => {
      ctx.font = `${font.replace('%', String(Math.round(size * scale)))}`;
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      for (const row of wrapLines(ctx, content, textWidth, maxLines)) {
        y += size * scale * leading;
        if (draw) ctx.fillText(row, width / 2, y);
      }
    };
    text(payload.kicker, 34, `600 %px ${SANS}`, '#B9B2A0', 2, 1.3);
    if (payload.badgeText) {
      y += 24 * scale;
      text(payload.badgeText, 84, `600 %px ${SERIF}`, accent, 1, 1.1);
    }
    y += 22 * scale;
    text(payload.headline, 76, `600 %px ${SERIF}`, '#FFF8E3', 4, 1.16);
    y += 34 * scale;
    text(payload.body, 41, `400 %px ${SANS}`, '#EDE7D8', 9, 1.45);
    if (bars.length > 0) {
      y += 34 * scale;
      const middle = width / 2;
      const reach = textWidth / 2 - 10;
      for (const b of bars) {
        y += 46 * scale;
        if (draw) {
          ctx.font = `600 ${Math.round(31 * scale)}px ${SANS}`;
          ctx.fillStyle = '#FFF8E3';
          ctx.fillText(b.label, middle, y);
          for (const [value, side, color] of [[b.effort, -1, EFFORT], [b.support, 1, SUPPORT]] as const) {
            const length = (value / barTop) * reach;
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.roundRect(side < 0 ? middle - 1.5 - length : middle + 1.5, y + 14 * scale, length, 14 * scale, side < 0 ? [6, 0, 0, 6] : [0, 6, 6, 0]);
            ctx.fill();
          }
        }
        y += 34 * scale;
      }
      y += 44 * scale;
      if (draw) {
        ctx.font = `600 ${Math.round(27 * scale)}px ${SANS}`;
        for (const [label, side, color] of [['emek isteyen', -1, EFFORT], ['kolaylaştıran', 1, SUPPORT]] as const) {
          const center = middle + side * reach * 0.5;
          const half = ctx.measureText(label).width / 2;
          ctx.fillStyle = color;
          ctx.fillRect(center - half - 30, y - 18 * scale, 18 * scale, 18 * scale);
          ctx.fillStyle = '#D8D2C2';
          ctx.fillText(label, center, y);
        }
      }
    }
    if (payload.footerNote) {
      y += 30 * scale;
      text(payload.footerNote, 32, `600 %px ${SANS}`, '#F2D680', 2, 1.35);
    }
    return y - (startY ?? 0);
  };

  let scale = base;
  while (scale > 0.45 && compose(scale, null) > areaHeight) scale -= 0.03;
  compose(scale, areaTop + Math.max(0, (areaHeight - compose(scale, null)) / 2));

  // The address is the one thing a viewer can act on, so it is set as large as a heading.
  ctx.textAlign = 'center';
  ctx.strokeStyle = '#D4AF3780';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 90, place.link - 62 * base);
  ctx.lineTo(width / 2 + 90, place.link - 62 * base);
  ctx.stroke();
  ctx.fillStyle = '#F2D680';
  ctx.font = `700 ${Math.round(48 * base)}px ${SANS}`;
  ctx.fillText(SITE_LABEL, width / 2, place.link);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG çıktısı üretilemedi.'))), 'image/png');
  });
}
