import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

export interface ParticleBurstOptions {
  petals?: number;
  hearts?: number;
  sparkles?: number;
  shards?: number;
  butterflies?: number;
  spread?: number;
  speed?: number;
}

export interface ParticleCanvasHandle {
  burst: (x: number, y: number, opts?: ParticleBurstOptions) => void;
  spawnRainOfPetals: (count?: number) => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  alpha: number;
  life: number;
  maxLife: number;
  kind: 'petal' | 'heart' | 'sparkle' | 'shard' | 'butterfly';
  color: string;
  flutterPhase: number;
}

interface ParticleCanvasProps {
  reducedMotion: boolean;
  ambientIntensity?: 'low' | 'medium' | 'high';
}

const PETAL_COLORS = ['#fbcfe8', '#f9a8d4', '#f472b6', '#fda4af', '#fce7f3'];
const SPARKLE_COLORS = ['#fde68a', '#fbbf24', '#e9d5ff', '#f9a8d4', '#ffffff'];

export const ParticleCanvas = forwardRef<ParticleCanvasHandle, ParticleCanvasProps>(
  ({ reducedMotion, ambientIntensity = 'medium' }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const particlesRef = useRef<Particle[]>([]);
    const ambientCount = ambientIntensity === 'high' ? 38 : ambientIntensity === 'medium' ? 22 : 10;

    useImperativeHandle(ref, () => ({
      burst(x: number, y: number, opts?: ParticleBurstOptions) {
        if (reducedMotion) return;
        const {
          petals = 45,
          hearts = 24,
          sparkles = 60,
          shards = 0,
          butterflies = 0,
          spread = Math.PI * 2,
          speed = 1,
        } = opts || {};

        const list = particlesRef.current;

        const pushBatch = (
          count: number,
          kind: Particle['kind'],
          minSpeed: number,
          maxSpeed: number,
          minSize: number,
          maxSize: number,
          maxLife: number,
        ) => {
          for (let i = 0; i < count; i++) {
            const angle = -Math.PI / 2 + (Math.random() - 0.5) * spread;
            const spd = (minSpeed + Math.random() * (maxSpeed - minSpeed)) * speed;
            list.push({
              x: x + (Math.random() - 0.5) * 24,
              y: y + (Math.random() - 0.5) * 24,
              vx: Math.cos(angle) * spd,
              vy: Math.sin(angle) * spd - (kind === 'butterfly' ? 1.5 : 0),
              size: minSize + Math.random() * (maxSize - minSize),
              rotation: Math.random() * Math.PI * 2,
              vRot: (Math.random() - 0.5) * 0.14,
              alpha: 1,
              life: 0,
              maxLife: maxLife * (0.75 + Math.random() * 0.55),
              kind,
              color:
                kind === 'sparkle' || kind === 'shard'
                  ? SPARKLE_COLORS[Math.floor(Math.random() * SPARKLE_COLORS.length)]
                  : PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)],
              flutterPhase: Math.random() * Math.PI * 2,
            });
          }
        };

        pushBatch(petals, 'petal', 2.2, 8.5, 7, 15, 160);
        pushBatch(hearts, 'heart', 1.8, 6.8, 8, 16, 150);
        pushBatch(sparkles, 'sparkle', 2.5, 11, 2, 5.5, 100);
        pushBatch(shards, 'shard', 3.5, 13, 5, 13, 115);
        pushBatch(butterflies, 'butterfly', 1.2, 3.8, 10, 16, 220);

        if (list.length > 900) {
          particlesRef.current = list.slice(list.length - 900);
        }
      },
      spawnRainOfPetals(count = 28) {
        if (reducedMotion) return;
        const w = window.innerWidth;
        for (let i = 0; i < count; i++) {
          particlesRef.current.push({
            x: Math.random() * w,
            y: -20 - Math.random() * 120,
            vx: -0.6 + Math.random() * 1.4,
            vy: 1.2 + Math.random() * 2.0,
            size: 7 + Math.random() * 8,
            rotation: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 0.06,
            alpha: 0.9,
            life: 0,
            maxLife: 260,
            kind: 'petal',
            color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)],
            flutterPhase: Math.random() * Math.PI * 2,
          });
        }
      },
    }));

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      let width = window.innerWidth;
      let height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      const resize = () => {
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      resize();
      window.addEventListener('resize', resize);

      // Seed gentle drifting ambient sakura petals
      interface AmbientPetal {
        x: number;
        y: number;
        vx: number;
        vy: number;
        size: number;
        rot: number;
        vRot: number;
        sway: number;
        color: string;
        alpha: number;
      }
      const ambient: AmbientPetal[] = Array.from({ length: ambientCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: 0.25 + Math.random() * 0.55,
        vy: 0.45 + Math.random() * 0.85,
        size: 5 + Math.random() * 7,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.025,
        sway: Math.random() * Math.PI * 2,
        color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)],
        alpha: 0.35 + Math.random() * 0.45,
      }));

      const drawPetal = (x: number, y: number, size: number, rot: number, color: string, alpha: number) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, -size * 0.6);
        ctx.bezierCurveTo(size * 0.65, -size * 0.55, size * 0.7, size * 0.35, 0, size * 0.65);
        ctx.bezierCurveTo(-size * 0.7, size * 0.35, -size * 0.65, -size * 0.55, 0, -size * 0.6);
        ctx.fill();
        ctx.restore();
      };

      const drawHeart = (x: number, y: number, size: number, rot: number, color: string, alpha: number) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot * 0.25);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = color;
        const s = size * 0.55;
        ctx.beginPath();
        ctx.moveTo(0, s * 0.4);
        ctx.bezierCurveTo(0, -s * 0.2, -s, -s * 0.2, -s, s * 0.35);
        ctx.bezierCurveTo(-s, s * 0.85, 0, s * 1.15, 0, s * 1.35);
        ctx.bezierCurveTo(0, s * 1.15, s, s * 0.85, s, s * 0.35);
        ctx.bezierCurveTo(s, -s * 0.2, 0, -s * 0.2, 0, s * 0.4);
        ctx.fill();
        ctx.restore();
      };

      const drawButterfly = (
        x: number,
        y: number,
        size: number,
        phase: number,
        color: string,
        alpha: number,
      ) => {
        const wingScale = 0.35 + Math.abs(Math.sin(phase)) * 0.75;
        ctx.save();
        ctx.translate(x, y);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 10;
        // Left wing
        ctx.beginPath();
        ctx.ellipse(-size * 0.35 * wingScale, -size * 0.15, size * 0.45 * wingScale, size * 0.32, -0.4, 0, Math.PI * 2);
        ctx.fill();
        // Right wing
        ctx.beginPath();
        ctx.ellipse(size * 0.35 * wingScale, -size * 0.15, size * 0.45 * wingScale, size * 0.32, 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };

      let rafId = 0;
      const tick = () => {
        ctx.clearRect(0, 0, width, height);

        if (!reducedMotion) {
          // Ambient drifting sakura petals
          for (const p of ambient) {
            p.sway += 0.025;
            p.x += p.vx + Math.sin(p.sway) * 0.45;
            p.y += p.vy;
            p.rot += p.vRot;
            if (p.y > height + 20) {
              p.y = -20;
              p.x = Math.random() * width;
            }
            if (p.x > width + 20) p.x = -20;
            drawPetal(p.x, p.y, p.size, p.rot, p.color, p.alpha);
          }

          // Burst particles
          const list = particlesRef.current;
          for (let i = list.length - 1; i >= 0; i--) {
            const p = list[i];
            p.life += 1;
            if (p.life >= p.maxLife) {
              list.splice(i, 1);
              continue;
            }
            const t = p.life / p.maxLife;
            p.alpha = 1 - t * t;

            if (p.kind === 'petal') {
              p.vx *= 0.985;
              p.vy = p.vy * 0.98 + 0.045;
              p.flutterPhase += 0.08;
              p.x += p.vx + Math.sin(p.flutterPhase) * 0.9;
              p.y += p.vy;
              p.rotation += p.vRot;
              drawPetal(p.x, p.y, p.size, p.rotation, p.color, p.alpha);
            } else if (p.kind === 'heart') {
              p.vx *= 0.98;
              p.vy = p.vy * 0.98 + 0.025;
              p.x += p.vx;
              p.y += p.vy;
              p.rotation += p.vRot * 0.5;
              drawHeart(p.x, p.y, p.size, p.rotation, p.color, p.alpha);
            } else if (p.kind === 'butterfly') {
              p.flutterPhase += 0.25;
              p.vx += (Math.random() - 0.5) * 0.12;
              p.vy -= 0.015;
              p.x += p.vx;
              p.y += p.vy + Math.sin(p.flutterPhase * 0.5) * 0.6;
              drawButterfly(p.x, p.y, p.size, p.flutterPhase, p.color, p.alpha);
            } else if (p.kind === 'shard') {
              p.vx *= 0.975;
              p.vy = p.vy * 0.975 + 0.08;
              p.x += p.vx;
              p.y += p.vy;
              p.rotation += p.vRot * 1.4;
              ctx.save();
              ctx.translate(p.x, p.y);
              ctx.rotate(p.rotation);
              ctx.globalAlpha = p.alpha;
              ctx.fillStyle = p.color;
              ctx.beginPath();
              ctx.moveTo(0, -p.size * 0.65);
              ctx.lineTo(p.size * 0.45, 0);
              ctx.lineTo(0, p.size * 0.65);
              ctx.lineTo(-p.size * 0.35, 0.1 * p.size);
              ctx.closePath();
              ctx.fill();
              ctx.restore();
            } else {
              // sparkle
              p.vx *= 0.96;
              p.vy *= 0.96;
              p.x += p.vx;
              p.y += p.vy;
              ctx.save();
              ctx.globalAlpha = p.alpha;
              ctx.fillStyle = p.color;
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
          }
        }

        rafId = requestAnimationFrame(tick);
      };

      rafId = requestAnimationFrame(tick);
      return () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener('resize', resize);
      };
    }, [ambientCount, reducedMotion]);

    return (
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30"
      />
    );
  },
);

ParticleCanvas.displayName = 'ParticleCanvas';
