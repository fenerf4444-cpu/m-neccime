import type { FortuneDossier, PlanetId } from '../types';
import { SITE_LABEL, SITE_URL } from '../config/site';
import { LIFE_SPAN, lifeArcPoint, type MonthStar } from './analysis/yearSky';
import { ZODIAC_SIGNS } from './astronomyEngine';
import { currentSky } from './skies';

export type ShareCardKind = 'mirror' | 'daily_card' | 'celebrity_twin' | 'synastry' | 'analysis';
export type ShareCardFormat = 'story' | 'post' | 'square';

/** What the picture shows. Every value is the calculated one; a scene only gives it a shape. */
export type ShareScene =
  | { type: 'year'; stars: MonthStar[] }
  | { type: 'life'; age: number; points: { age: number; lead: boolean }[] }
  | { type: 'pair'; strong: ScenePlanet; heavy?: ScenePlanet }
  | { type: 'compass'; lean: 'for' | 'mixed' | 'against' }
  | { type: 'card'; image: string; isReversed: boolean }
  | { type: 'portrait'; image: string; credit: string };

interface ScenePlanet {
  label: string;
  note: string;
  /** Sets the size next to the other one. */
  weight: number;
}

export interface ShareCardPayload {
  kind: ShareCardKind;
  kicker: string;
  headline: string;
  body: string;
  badgeText?: string;
  footerNote?: string;
  accentColor?: string;
  /** Draws this person's own chart wheel when there is no scene. */
  sigil?: FortuneDossier;
  scene?: ShareScene;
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

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let current = '';
  for (const word of text.replace(/\s+/g, ' ').trim().split(' ')) {
    const test = current ? `${current} ${word}` : word;
    if (current && ctx.measureText(test).width > maxWidth) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  return current ? [...lines, current] : lines;
}

/** Lines of about the same length, so a heading never leaves one short word alone. */
function wrapBalanced(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines = wrapLines(ctx, text, maxWidth);
  let best = lines;
  for (let width = maxWidth - 20; lines.length > 1 && width > maxWidth * 0.45; width -= 20) {
    const tighter = wrapLines(ctx, text, width);
    if (tighter.length > lines.length || tighter.some((l) => ctx.measureText(l).width > maxWidth)) break;
    best = tighter;
  }
  return best;
}

/** A picture is read in a glance: only whole sentences that fit are kept, never a cut one. */
function fitSentences(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const sentences = text.replace(/\s+/g, ' ').trim().match(/[^.!?]+(?:[.!?]+["”’]?|$)\s*/g) ?? [];
  let kept = '';
  for (const sentence of sentences) {
    if (wrapLines(ctx, kept + sentence, maxWidth).length > maxLines) break;
    kept += sentence;
  }
  if (kept) return wrapLines(ctx, kept, maxWidth);
  const lines = wrapLines(ctx, text, maxWidth).slice(0, maxLines);
  return lines.map((l, i) => (i === lines.length - 1 ? `${l.replace(/[.,;:\s]*$/, '')}…` : l));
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
const SUPPORT = '#2AA39A';
const EFFORT = '#DB7F45';
const GOLD = '#F2D680';
const IVORY = '#FFF8E3';
const WIDTH = 1080;
const MARGIN = 84;

/**
 * Where things go in each format. In a story the phone covers about 250 px at the top and
 * 340 px at the bottom, so everything that must be read, the link included, stays between.
 */
interface Layout {
  height: number;
  sceneTop: number;
  sceneBottom: number;
  textBottom: number;
  link: number;
  scale: number;
  /** Puts the text beside the picture instead of under it: where it starts, across and down. */
  beside?: { left: number; top: number };
}

const LAYOUT: Record<ShareCardFormat, Layout> = {
  story: { height: 1920, sceneTop: 250, sceneBottom: 900, textBottom: 1440, link: 1540, scale: 1 },
  post: { height: 1350, sceneTop: 70, sceneBottom: 610, textBottom: 1160, link: 1264, scale: 0.88 },
  square: { height: 1080, sceneTop: 56, sceneBottom: 470, textBottom: 920, link: 1012, scale: 0.74 },
};

/** A tarot card is the picture itself, so it takes most of the page. */
const CARD_LAYOUT: Record<ShareCardFormat, Layout> = {
  story: { height: 1920, sceneTop: 170, sceneBottom: 1200, textBottom: 1550, link: 1650, scale: 0.9 },
  post: { height: 1350, sceneTop: 40, sceneBottom: 890, textBottom: 1180, link: 1276, scale: 0.76 },
  square: { height: 1080, sceneTop: 44, sceneBottom: 930, textBottom: 880, link: 1036, scale: 0.8, beside: { left: 620, top: 210 } },
};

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
  ctx.fillStyle = '#060A14A6';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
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

interface Box {
  cx: number;
  cy: number;
  w: number;
  h: number;
}

function drawGlow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, strength = 1) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
  glow.addColorStop(0, `${color}CC`);
  glow.addColorStop(0.3, `${color}44`);
  glow.addColorStop(1, `${color}00`);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = strength;
  ctx.fillStyle = glow;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

/** A bright star with the four rays a lens gives it. */
function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, rays = false) {
  drawGlow(ctx, x, y, r * 5, color, rays ? 1 : 0.6);
  if (rays) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = `${color}B0`;
    for (const [dx, dy] of [[r * 4.6, r * 0.2], [r * 0.2, r * 4.6]]) {
      ctx.beginPath();
      ctx.ellipse(x, y, dx, dy, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFFD0';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.5, 0, Math.PI * 2);
  ctx.fill();
}

function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color = IVORY, weight = 700) {
  ctx.save();
  ctx.font = `${weight} ${Math.round(size)}px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.shadowColor = '#04070F';
  ctx.shadowBlur = 16;
  ctx.fillStyle = color;
  const half = ctx.measureText(text).width / 2;
  ctx.fillText(text, Math.min(WIDTH - 40 - half, Math.max(40 + half, x)), y);
  ctx.restore();
}

/** Twelve months as a constellation: high stars are easy months, low ones ask for care. */
function drawYear(ctx: CanvasRenderingContext2D, stars: MonthStar[], { cx, cy, w, h }: Box, scale: number) {
  const x = (i: number) => cx - w / 2 + (w / 11) * i;
  const y = (height: number) => cy - 18 * scale - height * (h * 0.25);
  ctx.save();
  ctx.strokeStyle = '#F4EFE040';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x(0) - 20, y(0));
  ctx.lineTo(x(11) + 20, y(0));
  ctx.stroke();
  ctx.strokeStyle = `${GOLD}B0`;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  stars.forEach((s, i) => (i ? ctx.lineTo(x(i), y(s.height)) : ctx.moveTo(x(i), y(s.height))));
  ctx.stroke();
  ctx.restore();
  stars.forEach((s, i) => {
    const color = s.role === 'easiest' ? GOLD : s.height > 0 ? '#7FE0D4' : s.height < 0 ? '#F0A873' : '#C9CDD2';
    drawStar(ctx, x(i), y(s.height), (s.role ? 16 : 10) * scale, color, Boolean(s.role));
    label(ctx, s.label, x(i), cy + h / 2 - 6, 28, s.role ? IVORY : '#C9C3B4', s.role ? 700 : 500);
    if (s.role) {
      const up = s.height >= 0;
      label(ctx, s.role === 'easiest' ? 'en rahat ayım' : 'dikkat ayım', x(i), y(s.height) + (up ? -86 : 108) * scale, 32);
    }
  });
}

/** A life as one day, with the sun where the person stands now. */
function drawLife(ctx: CanvasRenderingContext2D, scene: Extract<ShareScene, { type: 'life' }>, { cx, cy, w, h }: Box, scale: number) {
  const base = cy + h / 2 - 50 * scale;
  const at = (age: number) => lifeArcPoint(age, cx, base, w / 2, h - 130 * scale);
  const trace = (to: number, color: string, width: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 80; i++) ctx.lineTo(...at((to * i) / 80));
    ctx.stroke();
  };
  ctx.save();
  trace(LIFE_SPAN, '#F4EFE050', 3);
  trace(scene.age, GOLD, 6);
  ctx.restore();
  for (const p of scene.points) drawStar(ctx, ...at(p.age), (p.lead ? 14 : 5) * scale, p.lead ? '#7FE0D4' : '#D8D2C2');
  drawGlow(ctx, ...at(scene.age), 150 * scale, GOLD, 0.7);
  drawStar(ctx, ...at(scene.age), 20 * scale, GOLD, true);
  label(ctx, `${Math.floor(scene.age)} yaşındayım`, cx, base - 60 * scale, 60 * scale);
  label(ctx, 'doğum', at(0)[0] + 20, base + 48 * scale, 28, '#C9C3B4', 500);
  label(ctx, `${LIFE_SPAN} yaş`, at(LIFE_SPAN)[0] - 20, base + 48 * scale, 28, '#C9C3B4', 500);
}

function drawPlanet(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, light: string, dark: string) {
  drawGlow(ctx, x, y, r * 2.1, light, 0.6);
  const body = ctx.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.05, x, y, r);
  body.addColorStop(0, '#FFF4DA');
  body.addColorStop(0.3, light);
  body.addColorStop(1, dark);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** Two planets on one orbit: what carries the bond, and what asks for work. The bigger weighs more. */
function drawPair(ctx: CanvasRenderingContext2D, scene: Extract<ShareScene, { type: 'pair' }>, { cx, cy, w, h }: Box, scale: number) {
  const y = cy - 46 * scale;
  ctx.save();
  ctx.strokeStyle = `${GOLD}70`;
  ctx.lineWidth = 2.5;
  for (const [tilt, squeeze] of [[-0.16, 0.3], [0.16, 0.3]]) {
    ctx.beginPath();
    ctx.ellipse(cx, y, w * 0.47, h * squeeze, tilt, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  const top = Math.max(0.01, scene.strong.weight, scene.heavy?.weight ?? 0);
  // Area, not width, grows with the weight, as the eye reads it.
  const size = (weight: number) => h * 0.23 * Math.max(0.42, Math.sqrt(weight / top));
  const planets = [
    { ...scene.strong, x: scene.heavy ? cx - w * 0.26 : cx, colors: ['#7FE0D4', '#0F4B4A'] },
    ...(scene.heavy ? [{ ...scene.heavy, x: cx + w * 0.26, colors: ['#F0A873', '#6E2F16'] }] : []),
  ];
  for (const p of planets) {
    drawPlanet(ctx, p.x, y, size(p.weight), p.colors[0], p.colors[1]);
    label(ctx, p.label, p.x, cy + h / 2 - 44 * scale, 36 * Math.max(0.86, scale));
    label(ctx, p.note, p.x, cy + h / 2 - 2, 28, '#C9C3B4', 500);
  }
}

/** The needle leans the way the signs of the question chart lean. */
function drawCompass(ctx: CanvasRenderingContext2D, lean: 'for' | 'mixed' | 'against', { cx, cy, h }: Box, scale: number) {
  const r = h * 0.4;
  const top = cy + 20 * scale;
  const angle = { against: -Math.PI / 4, mixed: 0, for: Math.PI / 4 }[lean];
  ctx.save();
  ctx.translate(cx, top);
  ctx.fillStyle = '#060A14B0';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#D4AF37';
  for (const [radius, width] of [[r, 5], [r * 0.9, 1.5]]) {
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const inner = i % 6 === 0 ? 0.78 : 0.85;
    ctx.lineWidth = i % 6 === 0 ? 4 : 1.5;
    ctx.beginPath();
    ctx.moveTo(Math.sin(a) * r * inner, -Math.cos(a) * r * inner);
    ctx.lineTo(Math.sin(a) * r * 0.9, -Math.cos(a) * r * 0.9);
    ctx.stroke();
  }
  ctx.rotate(angle);
  for (const [tip, color] of [[-0.74, GOLD], [0.6, '#5B6472']] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, r * tip);
    ctx.lineTo(r * 0.09, 0);
    ctx.lineTo(-r * 0.09, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  drawStar(ctx, cx + Math.sin(angle) * r * 0.74, top - Math.cos(angle) * r * 0.74, 9, GOLD, true);
  ctx.fillStyle = IVORY;
  ctx.beginPath();
  ctx.arc(cx, top, r * 0.05, 0, Math.PI * 2);
  ctx.fill();
  const words = [['against', 'zor', -1], ['mixed', 'belirsiz', 0], ['for', 'açık', 1]] as const;
  for (const [id, word, side] of words) {
    label(ctx, word, cx + side * (r + 96 * scale), side === 0 ? top - r - 26 * scale : top - r * 0.62, id === lean ? 40 : 30, id === lean ? GOLD : '#C9C3B4', id === lean ? 700 : 500);
  }
}

function drawTarot(ctx: CanvasRenderingContext2D, art: HTMLImageElement, isReversed: boolean, { cx, cy, h }: Box) {
  const height = h * 0.98;
  const width = height * (art.naturalWidth / art.naturalHeight);
  drawGlow(ctx, cx, cy, h * 0.85, GOLD, 0.55);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.05);
  ctx.shadowColor = '#000000D0';
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = 26;
  ctx.fillStyle = '#D4AF37';
  ctx.beginPath();
  ctx.roundRect(-width / 2 - 9, -height / 2 - 9, width + 18, height + 18, 24);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.beginPath();
  ctx.roundRect(-width / 2, -height / 2, width, height, 16);
  ctx.clip();
  if (isReversed) ctx.rotate(Math.PI);
  ctx.drawImage(art, -width / 2, -height / 2, width, height);
  ctx.restore();
}

/** An oval mirror that shows the sky the other way round. */
function drawMirror(ctx: CanvasRenderingContext2D, sky: HTMLImageElement, { cx, cy, h }: Box) {
  const [rx, ry] = [h * 0.34, h * 0.47];
  drawGlow(ctx, cx, cy, h * 0.8, GOLD, 0.45);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(cx, cy);
  ctx.scale(-1, 1);
  ctx.drawImage(sky, 380, 60, 620, 860, -rx, -ry, rx * 2, ry * 2);
  ctx.restore();
  const frame = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
  for (const [stop, color] of [[0, '#FFF1C2'], [0.35, '#B98F25'], [0.6, '#F2D680'], [1, '#7A5A12']] as const) frame.addColorStop(stop, color);
  ctx.strokeStyle = frame;
  for (const [grow, width] of [[8, 16], [30, 3]]) {
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx + grow, ry + grow, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** Two stars that travel together. */
function drawTwins(ctx: CanvasRenderingContext2D, { cx, cy, w, h }: Box, accent: string) {
  const [a, b] = [[cx - w * 0.2, cy + h * 0.12], [cx + w * 0.2, cy - h * 0.14]];
  ctx.save();
  ctx.strokeStyle = `${GOLD}90`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(b[0], b[1]);
  ctx.stroke();
  ctx.strokeStyle = `${GOLD}55`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, w * 0.36, h * 0.3, -0.35, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  drawStar(ctx, a[0], a[1], 30, GOLD, true);
  drawStar(ctx, b[0], b[1], 30, accent, true);
}

/** The look-alike's photo on the orbit, with the person as the star beside it. */
function drawPortrait(ctx: CanvasRenderingContext2D, photo: HTMLImageElement, credit: string, { cx, cy, w, h }: Box, scale: number) {
  const r = h * 0.4;
  const y = cy - h * 0.06;
  drawGlow(ctx, cx, y, r * 1.6, GOLD, 0.45);
  ctx.save();
  ctx.strokeStyle = `${GOLD}70`;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(cx, y, w * 0.46, r * 0.62, -0.35, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, y, r, 0, Math.PI * 2);
  ctx.save();
  ctx.clip();
  ctx.drawImage(photo, cx - r, y - r, r * 2, r * 2);
  ctx.restore();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 7 * scale;
  ctx.stroke();
  ctx.restore();
  const me = [cx - w * 0.43, y + r * 0.42] as const;
  drawStar(ctx, ...me, 30 * scale, GOLD, true);
  label(ctx, 'ben', me[0], me[1] + 136 * scale, 34 * scale);
  // Free licences ask for the name wherever the photo goes.
  label(ctx, credit, cx, cy + h / 2 + 4 * scale, 22, '#C9C3B4', 500);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Görsel yüklenemedi: ${src}`));
    image.src = src;
  });
}

/** Lifts the sky so that the light and the figure stand behind the scene, not behind the text. */
const SKY_HEIGHT = 1920;
const SKY_TOP: Record<ShareCardFormat, number> = { story: -300, post: -570, square: -600 };

/** Draws everything but the sky, so the same page can lie over a picture or over a moving sky. */
async function drawPage(ctx: CanvasRenderingContext2D, sky: HTMLImageElement | null, payload: ShareCardPayload, format: ShareCardFormat): Promise<void> {
  const { scene, kind } = payload;
  const { height, sceneTop, sceneBottom, textBottom, link, scale: base, beside } = (scene?.type === 'card' ? CARD_LAYOUT : LAYOUT)[format];
  // A canvas does not wait for a font on its own and would fall back to another one.
  const fonts = [['600 40px "Fraunces"', payload.headline], ['500 40px "Plus Jakarta Sans"', payload.body], ['700 40px "Plus Jakarta Sans"', SITE_LABEL]];
  const [art] = await Promise.all([
    scene?.type === 'card' || scene?.type === 'portrait' ? loadImage(scene.image).catch(() => null) : null,
    ...fonts.map(([font, text]) => document.fonts.load(font, text).catch(() => undefined)),
  ] as const);

  const accent = payload.accentColor ?? (kind === 'synastry' ? '#FB7185' : GOLD);

  const shade = ctx.createLinearGradient(0, 0, 0, height);
  const from = sceneBottom / height;
  shade.addColorStop(0, '#060A1430');
  shade.addColorStop(from * 0.6, '#060A142E');
  shade.addColorStop(from, '#060A14A0');
  shade.addColorStop(textBottom / height, '#060A14C4');
  shade.addColorStop(1, '#060A1480');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, WIDTH, height);
  const skyEnd = SKY_TOP[format] + SKY_HEIGHT;
  if (skyEnd < height) {
    const fade = ctx.createLinearGradient(0, skyEnd - 320, 0, skyEnd);
    fade.addColorStop(0, '#060A1400');
    fade.addColorStop(1, '#060A14');
    ctx.fillStyle = fade;
    ctx.fillRect(0, skyEnd - 320, WIDTH, height - skyEnd + 320);
  }

  if (beside) {
    // The text stands right in front of the light here.
    const veil = ctx.createLinearGradient(beside.left - 160, 0, beside.left, 0);
    veil.addColorStop(0, '#060A1400');
    veil.addColorStop(1, '#060A14A8');
    ctx.fillStyle = veil;
    ctx.fillRect(beside.left - 160, 0, WIDTH - beside.left + 160, height);
  }

  const box: Box = { cx: beside ? (beside.left + 20) / 2 : WIDTH / 2, cy: (sceneTop + sceneBottom) / 2, w: WIDTH - 2 * MARGIN - 20, h: sceneBottom - sceneTop };
  if (scene?.type === 'year') drawYear(ctx, scene.stars, box, base);
  else if (scene?.type === 'life') drawLife(ctx, scene, box, base);
  else if (scene?.type === 'pair') drawPair(ctx, scene, box, base);
  else if (scene?.type === 'compass') drawCompass(ctx, scene.lean, box, base);
  else if (scene?.type === 'card' && art) drawTarot(ctx, art, scene.isReversed, box);
  else if (scene?.type === 'portrait' && art) drawPortrait(ctx, art, scene.credit, box, base);
  else if (kind === 'mirror' && sky) drawMirror(ctx, sky, box);
  else if (kind === 'celebrity_twin' || kind === 'synastry') drawTwins(ctx, box, accent === GOLD ? '#9AD5F0' : accent);
  else if (payload.sigil) drawWheel(ctx, payload.sigil, box.cx, box.cy, box.h * 0.46);
  else drawMysticEye(ctx, box.cx, box.cy, 3.4 * base, SUPPORT);

  const textLeft = beside?.left ?? MARGIN;
  const textWidth = WIDTH - MARGIN - textLeft;
  /** Lays the text out at one size; draws only when asked, so the best size is found first. */
  const compose = (scale: number, startY: number | null): number => {
    let y = startY ?? 0;
    const write = (text: string, size: number, font: string, color: string, leading: number, maxLines?: number) => {
      ctx.font = font.replace('%', String(Math.round(size * scale)));
      ctx.fillStyle = color;
      ctx.textAlign = 'left';
      for (const row of maxLines ? fitSentences(ctx, text, textWidth, maxLines) : wrapBalanced(ctx, text, textWidth)) {
        y += size * scale * leading;
        if (startY !== null) ctx.fillText(row, textLeft, y);
      }
    };
    write(payload.kicker, 34, `600 %px ${SANS}`, '#D8D2C2', 1.3);
    if (payload.badgeText) {
      y += 14 * scale;
      write(payload.badgeText, 92, `600 %px ${SERIF}`, accent, 1.1);
    }
    y += 12 * scale;
    write(payload.headline, 100, `600 %px ${SERIF}`, IVORY, 1.08);
    y += 26 * scale;
    write(payload.body, 42, `500 %px ${SANS}`, '#EDE7D8', 1.42, beside ? 9 : 3);
    if (payload.footerNote) {
      y += 18 * scale;
      write(payload.footerNote, 34, `700 %px ${SANS}`, GOLD, 1.4);
    }
    return y - (startY ?? 0);
  };
  const areaTop = beside?.top ?? sceneBottom + 26 * base;
  let scale: number = base;
  while (scale > 0.4 && compose(scale, null) > textBottom - areaTop) scale -= 0.03;
  compose(scale, areaTop);

  // The address is the one thing a viewer can act on.
  ctx.fillStyle = '#D4AF3780';
  ctx.fillRect(MARGIN, link - 72 * base, WIDTH - 2 * MARGIN, 2);
  drawMysticEye(ctx, MARGIN + 42 * base, link - 12 * base, 0.7 * base, SUPPORT);
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = `700 ${Math.round(46 * base)}px ${SANS}`;
  ctx.fillText(SITE_LABEL, MARGIN + 104 * base, link + 4 * base);
}

function createPage(format: ShareCardFormat): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = LAYOUT[format].height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Kart görseli oluşturulamadı.');
  return [canvas, ctx];
}

export async function renderShareCardBlob(payload: ShareCardPayload, format: ShareCardFormat): Promise<Blob> {
  const [canvas, ctx] = createPage(format);
  const sky = await loadImage(currentSky().share).catch(() => null);
  ctx.fillStyle = '#060A14';
  ctx.fillRect(0, 0, WIDTH, canvas.height);
  if (sky) ctx.drawImage(sky, 0, SKY_TOP[format], WIDTH, SKY_HEIGHT);
  await drawPage(ctx, sky, payload, format);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Görsel çıktısı üretilemedi.'))), 'image/jpeg', 0.93);
  });
}

/** Whether this device can write an MP4 that phones and social apps open. */
export async function canMakeShareVideo(): Promise<boolean> {
  if (typeof VideoEncoder === 'undefined' || typeof VideoDecoder === 'undefined') return false;
  const { supported } = await VideoEncoder.isConfigSupported({ codec: 'avc1.640028', width: WIDTH, height: 1920, framerate: 24, bitrate: 6_000_000 });
  return supported === true;
}

/** The same page over the moving sky, as an MP4 made on the person's own device. */
export async function renderShareCardVideo(
  payload: ShareCardPayload,
  format: ShareCardFormat,
  signal: AbortSignal,
  onProgress: (share: number) => void,
): Promise<Blob> {
  const [page, pageCtx] = createPage(format);
  const sky = await loadImage(currentSky().share).catch(() => null);
  const [{ encodeOverSky }] = await Promise.all([import('./shareVideo'), drawPage(pageCtx, sky, payload, format)]);
  return encodeOverSky(page, currentSky(), { top: SKY_TOP[format], height: SKY_HEIGHT }, signal, onProgress);
}
