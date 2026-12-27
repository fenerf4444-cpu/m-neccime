import * as THREE from 'three';
import { ZODIAC_SIGNS } from '../../services/astronomyEngine';
import { SIGN_PATHS } from './signPaths';

/** Radii of the engraved plate, in scene units. */
export const PLATE = { core: 1.45, houseOuter: 3.05, bandInner: 3.12, bandOuter: 3.78, edge: 3.86 };

const SIZE = 2048;
const SCALE = SIZE / 2 / PLATE.edge;
const FONT = '"Plus Jakarta Sans", system-ui, sans-serif';
const ELEMENT_TINT: Record<string, string> = { Ateş: '194, 96, 58', Toprak: '104, 134, 84', Hava: '196, 164, 92', Su: '58, 118, 168' };

export interface PlateHouses {
  /** Longitudes of the twelve cusps, in order. */
  cusps: number[];
  titles: Record<number, string>;
}

/** Angle on the plate: the rising degree sits on the left and the signs run anticlockwise. */
export const plateAngle = (longitude: number, turn: number): number => ((180 - (longitude - turn)) * Math.PI) / 180;

/** Text that follows the ring and always stands upright for someone looking from the front. */
function arcText(ctx: CanvasRenderingContext2D, text: string, angle: number, radius: number, room: number, size: number, color: string) {
  ctx.font = `600 ${size}px ${FONT}`;
  const letters = [...text];
  const spacing = size * 0.06;
  let widths = letters.map((l) => ctx.measureText(l).width + spacing);
  let total = widths.reduce((a, b) => a + b, 0);
  const available = room * radius * 0.88;
  if (total > available) {
    const smaller = (size * available) / total;
    if (smaller < size * 0.55) return;
    ctx.font = `600 ${smaller}px ${FONT}`;
    widths = widths.map((w) => (w * smaller) / size);
    total = available;
  }
  const front = Math.sin(angle) > 0;
  const direction = front ? -1 : 1;
  let at = angle - (direction * total) / 2 / radius;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  letters.forEach((letter, i) => {
    const half = widths[i] / 2 / radius;
    at += direction * half;
    ctx.save();
    ctx.translate(Math.cos(at) * radius, Math.sin(at) * radius);
    ctx.rotate(at + (front ? -Math.PI / 2 : Math.PI / 2));
    ctx.fillText(letter, 0, 0);
    ctx.restore();
    at += direction * half;
  });
}

/** Paints the zodiac band, the degree scale and the houses of one chart. */
export function paintPlate(turn: number, houses: PlateHouses | null, anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(SIZE / 2, SIZE / 2);
  const px = (r: number) => r * SCALE;
  const circle = (r: number, stroke: string, width: number) => {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(0, 0, px(r), 0, Math.PI * 2);
    ctx.stroke();
  };
  const spoke = (angle: number, from: number, to: number, stroke: string, width: number) => {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * px(from), Math.sin(angle) * px(from));
    ctx.lineTo(Math.cos(angle) * px(to), Math.sin(angle) * px(to));
    ctx.stroke();
  };

  const base = ctx.createRadialGradient(0, 0, px(0.3), 0, 0, px(PLATE.edge));
  base.addColorStop(0, '#0d1830');
  base.addColorStop(0.36, '#0a1226');
  base.addColorStop(0.8, '#101b36');
  base.addColorStop(1, '#0a1022');
  ctx.fillStyle = base;
  ctx.beginPath();
  ctx.arc(0, 0, px(PLATE.edge), 0, Math.PI * 2);
  ctx.fill();

  // Zodiac band
  ZODIAC_SIGNS.forEach((sign, i) => {
    const from = plateAngle(sign.startDegree + 30, turn);
    const to = plateAngle(sign.startDegree, turn);
    ctx.beginPath();
    ctx.arc(0, 0, px(PLATE.bandOuter), from, to);
    ctx.arc(0, 0, px(PLATE.bandInner), to, from, true);
    ctx.closePath();
    ctx.fillStyle = `rgba(${ELEMENT_TINT[sign.element]}, 0.3)`;
    ctx.fill();
    spoke(to, PLATE.bandInner, PLATE.bandOuter, 'rgba(242, 214, 128, 0.75)', 3.5);

    const middle = plateAngle(sign.startDegree + 15, turn);
    const radius = px(3.41);
    ctx.save();
    ctx.translate(Math.cos(middle) * radius, Math.sin(middle) * radius);
    ctx.rotate(middle + (Math.sin(middle) > 0 ? -Math.PI / 2 : Math.PI / 2));
    const zoom = px(0.36) / 24;
    ctx.scale(zoom, zoom);
    ctx.translate(-12, -12);
    ctx.strokeStyle = '#f8e6b4';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke(new Path2D(SIGN_PATHS[i]));
    ctx.restore();
  });
  for (let degree = 0; degree < 360; degree++) {
    if (degree % 30 === 0) continue;
    const long = degree % 10 === 0 ? 0.12 : degree % 5 === 0 ? 0.085 : 0.05;
    spoke(plateAngle(degree, turn), PLATE.bandOuter - long, PLATE.bandOuter, `rgba(242, 214, 128, ${degree % 5 === 0 ? 0.75 : 0.38})`, degree % 5 === 0 ? 2.4 : 1.5);
  }

  if (houses) {
    houses.cusps.forEach((cusp, i) => {
      const next = houses.cusps[(i + 1) % 12];
      const width = (next - cusp + 360) % 360;
      const axis = i % 3 === 0;
      spoke(plateAngle(cusp, turn), PLATE.core, PLATE.houseOuter, axis ? 'rgba(242, 214, 128, 0.95)' : 'rgba(190, 200, 224, 0.34)', axis ? 5 : 2.4);
      if (i % 2 === 0) {
        ctx.beginPath();
        ctx.arc(0, 0, px(PLATE.houseOuter), plateAngle(next, turn), plateAngle(cusp, turn));
        ctx.arc(0, 0, px(PLATE.core), plateAngle(cusp, turn), plateAngle(next, turn), true);
        ctx.closePath();
        ctx.fillStyle = 'rgba(150, 172, 224, 0.055)';
        ctx.fill();
      }
      const middle = plateAngle(cusp + width / 2, turn);
      const room = (width * Math.PI) / 180;
      arcText(ctx, houses.titles[i + 1], middle, px(2.88), room, px(0.235), 'rgba(244, 239, 224, 0.92)');
      arcText(ctx, String(i + 1), middle, px(1.6), room, px(0.19), 'rgba(242, 214, 128, 0.8)');
    });
  }

  circle(PLATE.core, 'rgba(242, 214, 128, 0.6)', 3);
  circle(PLATE.houseOuter, 'rgba(242, 214, 128, 0.5)', 3);
  circle(PLATE.bandInner, 'rgba(242, 214, 128, 0.85)', 4);
  circle(0.95, 'rgba(150, 172, 224, 0.2)', 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  return texture;
}
