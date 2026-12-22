import React, { useEffect, useRef } from 'react';

interface CosmicMote {
  x: number;
  y: number;
  radius: number;
  baseAlpha: number;
  twinkleSpeed: number;
  phase: number;
  color: string;
  kind: 'dot' | 'spark';
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  life: number;
  maxLife: number;
}

// Mystic Dark Cosmic palette: Champagne Gold, Soft Emerald, Pale Indigo, Ivory Starlight
const MOTE_COLORS = ['#F2D680', '#D4AF37', '#6EE7B7', '#A5B4FC', '#F8F4E8'];

export const StarfieldCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const moteCount = Math.min(120, Math.max(55, Math.floor((width * height) / 14000)));
    const motes: CosmicMote[] = Array.from({ length: moteCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: Math.random() * 1.65 + 0.55,
      baseAlpha: Math.random() * 0.42 + 0.12,
      twinkleSpeed: Math.random() * 0.015 + 0.004,
      phase: Math.random() * Math.PI * 2,
      color: MOTE_COLORS[Math.floor(Math.random() * MOTE_COLORS.length)],
      kind: i % 8 === 0 ? 'spark' : 'dot',
    }));

    const meteors: ShootingStar[] = [];
    let frameCount = 0;
    let rafId = 0;

    const spawnMeteor = () => {
      const startX = Math.random() * width * 0.8 + width * 0.1;
      const startY = Math.random() * height * 0.35;
      const speed = 5.5 + Math.random() * 3.5;
      const angle = (Math.PI / 180) * (135 + (Math.random() * 16 - 8));
      meteors.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        length: 80 + Math.random() * 70,
        life: 0,
        maxLife: 48 + Math.random() * 24,
      });
    };

    const drawSpark = (x: number, y: number, r: number, color: string, alpha: number) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.9;
      const arm = r * 2.6;
      ctx.beginPath();
      ctx.moveTo(x - arm, y);
      ctx.lineTo(x + arm, y);
      ctx.moveTo(x, y - arm);
      ctx.lineTo(x, y + arm);
      ctx.stroke();
      ctx.restore();
    };

    const drawStatic = () => {
      ctx.clearRect(0, 0, width, height);
      for (const s of motes) {
        if (s.kind === 'spark') {
          drawSpark(s.x, s.y, s.radius, s.color, s.baseAlpha);
        } else {
          ctx.save();
          ctx.globalAlpha = s.baseAlpha;
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    };

    if (prefersReducedMotion) {
      drawStatic();
      const handleReducedResize = () => {
        resize();
        drawStatic();
      };
      window.addEventListener('resize', handleReducedResize);
      return () => {
        window.removeEventListener('resize', handleReducedResize);
      };
    }

    const render = () => {
      frameCount += 1;
      ctx.clearRect(0, 0, width, height);

      for (const s of motes) {
        s.phase += s.twinkleSpeed;
        const alpha = Math.max(0.08, Math.min(0.8, s.baseAlpha + Math.sin(s.phase) * 0.22));

        if (s.kind === 'spark') {
          drawSpark(s.x, s.y, s.radius, s.color, alpha);
        } else {
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      if (frameCount % 260 === 90 || (meteors.length === 0 && Math.random() < 0.0025)) {
        if (meteors.length < 2) {
          spawnMeteor();
        }
      }

      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.x += m.vx;
        m.y += m.vy;
        m.life += 1;

        const progress = m.life / m.maxLife;
        const opacity =
          (progress < 0.2 ? progress / 0.2 : Math.max(0, 1 - (progress - 0.2) / 0.8)) * 0.72;

        const norm = Math.hypot(m.vx, m.vy) || 1;
        const tailX = m.x - (m.vx / norm) * m.length;
        const tailY = m.y - (m.vy / norm) * m.length;

        const grad = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
        grad.addColorStop(0, `rgba(242,214,128,${opacity})`);
        grad.addColorStop(0.4, `rgba(212,175,55,${opacity * 0.45})`);
        grad.addColorStop(1, 'rgba(212,175,55,0)');

        ctx.save();
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();

        ctx.fillStyle = '#FFF4CC';
        ctx.globalAlpha = opacity * 1.25;
        ctx.beginPath();
        ctx.arc(m.x, m.y, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (m.life >= m.maxLife || m.x < -200 || m.y > height + 200) {
          meteors.splice(i, 1);
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    window.addEventListener('resize', resize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0"
    />
  );
};
