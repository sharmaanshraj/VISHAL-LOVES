import React, { useEffect, useRef, useState } from 'react';

interface CustomCursorProps {
  reducedMotion: boolean;
}

interface HeartParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  life: number;
  maxLife: number;
  color: string;
  glow: string;
}

const HEART_PALETTE = [
  { color: '#f472b6', glow: 'rgba(244, 114, 182, 0.85)' },
  { color: '#f9a8d4', glow: 'rgba(249, 168, 212, 0.8)' },
  { color: '#fde68a', glow: 'rgba(253, 230, 138, 0.85)' },
  { color: '#c4b5fd', glow: 'rgba(196, 181, 253, 0.8)' },
  { color: '#fb7185', glow: 'rgba(251, 113, 133, 0.85)' },
];

export const CustomCursor: React.FC<CustomCursorProps> = ({ reducedMotion }) => {
  const [enabled, setEnabled] = useState(false);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const trailCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') {
      setEnabled(false);
      return;
    }
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    setEnabled(finePointer);
    if (!finePointer) return;

    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;
    let lastSpawnX = -100;
    let lastSpawnY = -100;
    let lastSpawnTime = 0;
    let raf = 0;

    const hearts: HeartParticle[] = [];

    const canvas = trailCanvasRef.current;
    const ctx = canvas?.getContext('2d') ?? null;
    let viewW = window.innerWidth;
    let viewH = window.innerHeight;

    const resizeCanvas = () => {
      if (!canvas || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      viewW = window.innerWidth;
      viewH = window.innerHeight;
      canvas.width = viewW * dpr;
      canvas.height = viewH * dpr;
      canvas.style.width = `${viewW}px`;
      canvas.style.height = `${viewH}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeCanvas();

    const spawnHeart = (x: number, y: number, burst = false) => {
      const swatch = HEART_PALETTE[Math.floor(Math.random() * HEART_PALETTE.length)];
      const spreadAngle = burst ? Math.random() * Math.PI * 2 : -Math.PI / 2 + (Math.random() - 0.5) * 1.4;
      const speed = burst ? 0.8 + Math.random() * 1.6 : 0.25 + Math.random() * 0.65;
      hearts.push({
        x: x + (Math.random() - 0.5) * (burst ? 6 : 10),
        y: y + (Math.random() - 0.5) * (burst ? 6 : 10),
        vx: Math.cos(spreadAngle) * speed,
        vy: burst ? Math.sin(spreadAngle) * speed - 0.5 : -0.55 - Math.random() * 0.65,
        size: burst ? 5.5 + Math.random() * 5 : 4.5 + Math.random() * 4.5,
        rotation: (Math.random() - 0.5) * 0.6,
        vRot: (Math.random() - 0.5) * 0.035,
        life: 0,
        maxLife: burst ? 42 + Math.random() * 18 : 36 + Math.random() * 20,
        color: swatch.color,
        glow: swatch.glow,
      });

      if (hearts.length > 90) {
        hearts.splice(0, hearts.length - 90);
      }
    };

    const drawGlowingHeart = (p: HeartParticle, alpha: number, scale: number) => {
      if (!ctx) return;
      const s = p.size * scale;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.glow;
      ctx.shadowBlur = 10;

      ctx.beginPath();
      ctx.moveTo(0, s * 0.35);
      ctx.bezierCurveTo(0, -s * 0.25, -s, -s * 0.25, -s, s * 0.3);
      ctx.bezierCurveTo(-s, s * 0.82, 0, s * 1.12, 0, s * 1.32);
      ctx.bezierCurveTo(0, s * 1.12, s, s * 0.82, s, s * 0.3);
      ctx.bezierCurveTo(s, -s * 0.25, 0, -s * 0.25, 0, s * 0.35);
      ctx.fill();
      ctx.restore();
    };

    const onMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${mouseX - 4}px, ${mouseY - 4}px, 0)`;
      }

      const now = performance.now();
      const dist = Math.hypot(mouseX - lastSpawnX, mouseY - lastSpawnY);
      if (dist >= 14 || now - lastSpawnTime >= 42) {
        spawnHeart(mouseX, mouseY, false);
        lastSpawnX = mouseX;
        lastSpawnY = mouseY;
        lastSpawnTime = now;
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      for (let i = 0; i < 4; i++) {
        spawnHeart(e.clientX, e.clientY, true);
      }
    };

    const tick = () => {
      ringX += (mouseX - ringX) * 0.18;
      ringY += (mouseY - ringY) * 0.18;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringX - 16}px, ${ringY - 16}px, 0)`;
      }

      if (ctx) {
        ctx.clearRect(0, 0, viewW, viewH);
        for (let i = hearts.length - 1; i >= 0; i--) {
          const p = hearts[i];
          p.life += 1;
          if (p.life >= p.maxLife) {
            hearts.splice(i, 1);
            continue;
          }
          const t = p.life / p.maxLife;
          p.x += p.vx + Math.sin(p.life * 0.15) * 0.2;
          p.y += p.vy;
          p.vx *= 0.985;
          p.rotation += p.vRot;

          const alpha = (1 - t) * (1 - t * 0.4) * 0.9;
          const scale = 0.8 + Math.sin(t * Math.PI) * 0.35;
          drawGlowingHeart(p, alpha, scale);
        }
      }

      raf = requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mousedown', onMouseDown, { passive: true });
    window.addEventListener('resize', resizeCanvas);
    raf = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('resize', resizeCanvas);
      cancelAnimationFrame(raf);
    };
  }, [reducedMotion, enabled]);

  if (!enabled) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      <canvas ref={trailCanvasRef} className="fixed inset-0 h-full w-full" />
      <div
        ref={ringRef}
        className="fixed left-0 top-0 h-8 w-8 rounded-full border border-[#f472b6]/45 bg-[#f472b6]/5 transition-opacity duration-200"
      />
      <div
        ref={dotRef}
        className="fixed left-0 top-0 h-2 w-2 rounded-full bg-[#fde68a] shadow-[0_0_10px_rgba(253,230,138,0.85)]"
      />
    </div>
  );
};
