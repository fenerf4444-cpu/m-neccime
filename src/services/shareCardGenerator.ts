export type ShareCardKind = 'mirror' | 'daily_card' | 'celebrity_twin' | 'synastry';
export type ShareCardFormat = 'story' | 'square';

export interface ShareCardPayload {
  kind: ShareCardKind;
  kicker: string;
  headline: string;
  body: string;
  badgeText?: string;
  footerNote?: string;
  accentColor?: string;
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

export async function renderShareCardBlob(
  payload: ShareCardPayload,
  format: ShareCardFormat
): Promise<Blob> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore
    }
  }

  const width = 1080;
  const height = format === 'story' ? 1920 : 1080;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Kart görseli oluşturulamadı.');
  }

  const accent =
    payload.accentColor ||
    (payload.kind === 'synastry'
      ? '#FB7185'
      : payload.kind === 'mirror'
      ? '#F2D680'
      : '#10B981');

  // Deep obsidian background gradient
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#071216');
  bg.addColorStop(0.5, '#060A0E');
  bg.addColorStop(1, '#09101C');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Soft celestial glows
  const glowTop = ctx.createRadialGradient(width * 0.5, height * 0.22, 40, width * 0.5, height * 0.22, width * 0.65);
  glowTop.addColorStop(0, `${accent}2E`);
  glowTop.addColorStop(0.55, '#D4AF3714');
  glowTop.addColorStop(1, 'transparent');
  ctx.fillStyle = glowTop;
  ctx.fillRect(0, 0, width, height);

  const glowBottom = ctx.createRadialGradient(width * 0.78, height * 0.85, 30, width * 0.78, height * 0.85, width * 0.55);
  glowBottom.addColorStop(0, '#6366F126');
  glowBottom.addColorStop(1, 'transparent');
  ctx.fillStyle = glowBottom;
  ctx.fillRect(0, 0, width, height);

  // Subtle deterministic star dust
  ctx.fillStyle = '#F4EFE0';
  let seed = 4219;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const starCount = format === 'story' ? 110 : 65;
  for (let i = 0; i < starCount; i++) {
    const sx = nextRand() * width;
    const sy = nextRand() * height;
    const sr = nextRand() * 2.1 + 0.5;
    ctx.globalAlpha = nextRand() * 0.45 + 0.1;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Outer gilded double frame
  const pad = format === 'story' ? 68 : 54;
  ctx.strokeStyle = '#D4AF3766';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);

  ctx.strokeStyle = '#D4AF3728';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(pad + 18, pad + 18, width - (pad + 18) * 2, height - (pad + 18) * 2);

  // Emblem top
  const eyeY = format === 'story' ? 270 : 165;
  drawMysticEye(ctx, width / 2, eyeY, format === 'story' ? 1.55 : 1.15, accent);

  // Brand name
  ctx.textAlign = 'center';
  ctx.fillStyle = '#F2D680';
  ctx.font = `italic 600 ${format === 'story' ? 42 : 32}px "Fraunces", Georgia, serif`;
  ctx.fillText('Müneccime', width / 2, eyeY + (format === 'story' ? 128 : 92));

  // Kicker
  ctx.fillStyle = '#6EE7B7';
  ctx.font = `600 ${format === 'story' ? 26 : 20}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillText(
    payload.kicker.toLocaleUpperCase('tr-TR'),
    width / 2,
    eyeY + (format === 'story' ? 205 : 148)
  );

  // Center card glass panel
  const panelX = pad + 56;
  const panelW = width - panelX * 2;
  const panelY = format === 'story' ? 560 : 355;
  const panelH = format === 'story' ? 980 : 515;

  ctx.save();
  ctx.fillStyle = 'rgba(10, 18, 25, 0.82)';
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(panelX, panelY, panelW, panelH, 36);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  let cursorY = panelY + (format === 'story' ? 115 : 82);

  // Optional badge pill (e.g. %87 Benzerlik)
  if (payload.badgeText) {
    ctx.font = `700 ${format === 'story' ? 68 : 54}px "JetBrains Mono", monospace`;
    ctx.fillStyle = accent;
    ctx.fillText(payload.badgeText, width / 2, cursorY);
    cursorY += format === 'story' ? 88 : 66;
  }

  // Headline
  const headlineSize = format === 'story' ? 64 : 46;
  ctx.font = `italic 700 ${headlineSize}px "Fraunces", Georgia, serif`;
  ctx.fillStyle = '#FFF8E3';
  const headlineLines = wrapLines(ctx, payload.headline, panelW - 96, 3);
  for (const line of headlineLines) {
    ctx.fillText(line, width / 2, cursorY);
    cursorY += headlineSize * 1.18;
  }

  // Hairline gold divider
  cursorY += format === 'story' ? 30 : 18;
  ctx.strokeStyle = '#D4AF3780';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 120, cursorY);
  ctx.lineTo(width / 2 + 120, cursorY);
  ctx.stroke();
  cursorY += format === 'story' ? 74 : 52;

  // Body copy
  const bodySize = format === 'story' ? 40 : 29;
  ctx.font = `400 ${bodySize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillStyle = '#EDE7D8';
  const bodyMaxLines = format === 'story' ? 10 : 6;
  const bodyLines = wrapLines(ctx, payload.body, panelW - 108, bodyMaxLines);
  for (const line of bodyLines) {
    ctx.fillText(line, width / 2, cursorY);
    cursorY += bodySize * 1.44;
  }

  // Optional footer note inside panel
  if (payload.footerNote) {
    ctx.font = `600 ${format === 'story' ? 28 : 22}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillStyle = '#F2D680';
    const noteLines = wrapLines(ctx, payload.footerNote, panelW - 108, 2);
    let noteY = panelY + panelH - (format === 'story' ? 88 : 58);
    if (noteLines.length === 2) noteY -= format === 'story' ? 36 : 26;
    for (const line of noteLines) {
      ctx.fillText(line, width / 2, noteY);
      noteY += format === 'story' ? 38 : 28;
    }
  }

  // Bottom signature
  const sigY = height - pad - (format === 'story' ? 115 : 52);
  ctx.font = `500 ${format === 'story' ? 24 : 18}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillStyle = '#9AA2A5';
  ctx.fillText(
    '6 Sistem · Doğum Haritası · Tarot · Numeroloji',
    width / 2,
    sigY
  );
  ctx.font = `600 ${format === 'story' ? 22 : 17}px "JetBrains Mono", monospace`;
  ctx.fillStyle = '#D4AF37';
  ctx.fillText(
    new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }),
    width / 2,
    sigY + (format === 'story' ? 40 : 28)
  );

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('PNG çıktısı üretilemedi.'));
      },
      'image/png',
      0.95
    );
  });
}
