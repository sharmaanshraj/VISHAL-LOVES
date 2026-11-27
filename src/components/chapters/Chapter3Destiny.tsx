import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Calendar, Edit3, Plus, Sparkles, Star } from 'lucide-react';
import { storyConfig } from '../../config/storyConfig';
import { MilestoneItem } from '../../types/story';
import { audioEngine } from '../../utils/audioEngine';
import { loadSavedMilestones, saveMilestones } from '../../utils/storage';
import { ParticleBurstOptions } from '../ParticleCanvas';

interface Chapter3DestinyProps {
  reducedMotion: boolean;
  onTriggerBurst: (x: number, y: number, opts?: ParticleBurstOptions) => void;
  onNextChapter: () => void;
}

interface ShootingStar {
  id: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  progress: number;
}

interface LetterStar {
  id: string;
  x: number;
  y: number;
  noteIdx: number;
}

type ConstellationLetter = 'C' | 'S';

const C_STARS: LetterStar[] = [
  { id: 'c1', x: 22, y: 15, noteIdx: 0 },
  { id: 'c2', x: 16, y: 12, noteIdx: 1 },
  { id: 'c3', x: 11, y: 20, noteIdx: 2 },
  { id: 'c4', x: 11, y: 31, noteIdx: 3 },
  { id: 'c5', x: 16, y: 39, noteIdx: 4 },
  { id: 'c6', x: 22, y: 36, noteIdx: 5 },
];

const S_STARS: LetterStar[] = [
  { id: 's1', x: 90, y: 12, noteIdx: 0 },
  { id: 's2', x: 85, y: 9, noteIdx: 1 },
  { id: 's3', x: 80, y: 14, noteIdx: 2 },
  { id: 's4', x: 85, y: 20, noteIdx: 3 },
  { id: 's5', x: 91, y: 26, noteIdx: 4 },
  { id: 's6', x: 86, y: 32, noteIdx: 5 },
  { id: 's7', x: 80, y: 30, noteIdx: 6 },
];

function drawTracedConstellation(
  ctx: CanvasRenderingContext2D,
  stars: LetterStar[],
  progress: number,
  w: number,
  h: number,
  strokeColor: string,
  glowColor: string,
  tetherTarget?: { x: number; y: number },
) {
  if (progress <= 0.01 || stars.length < 2) return;

  const totalSegments = stars.length - 1;
  const scaled = Math.min(1, Math.max(0, progress)) * totalSegments;

  const tracePath = () => {
    ctx.beginPath();
    ctx.moveTo((stars[0].x / 100) * w, (stars[0].y / 100) * h);
    for (let i = 0; i < totalSegments; i++) {
      const segProgress = Math.min(1, Math.max(0, scaled - i));
      if (segProgress <= 0) break;
      const p1x = (stars[i].x / 100) * w;
      const p1y = (stars[i].y / 100) * h;
      const p2x = (stars[i + 1].x / 100) * w;
      const p2y = (stars[i + 1].y / 100) * h;
      ctx.lineTo(p1x + (p2x - p1x) * segProgress, p1y + (p2y - p1y) * segProgress);
    }
  };

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft outer starlight aura
  ctx.globalAlpha = 0.38 * Math.min(1, progress * 1.4);
  ctx.strokeStyle = glowColor;
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 14;
  ctx.lineWidth = 5;
  tracePath();
  ctx.stroke();

  // Crisp luminous constellation line
  ctx.globalAlpha = 0.92 * Math.min(1, progress * 1.2);
  ctx.strokeStyle = strokeColor;
  ctx.shadowBlur = 8;
  ctx.lineWidth = 1.75;
  tracePath();
  ctx.stroke();

  // Delicate gossamer link to its matching twin avatar star
  if (tetherTarget && progress > 0.25) {
    const anchor = stars[0];
    ctx.globalAlpha = 0.28 * Math.min(1, (progress - 0.25) / 0.75);
    ctx.setLineDash([3, 5]);
    ctx.lineWidth = 1.1;
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.moveTo((anchor.x / 100) * w, (anchor.y / 100) * h);
    ctx.lineTo((tetherTarget.x / 100) * w, (tetherTarget.y / 100) * h);
    ctx.stroke();
  }

  ctx.restore();
}

export const Chapter3Destiny: React.FC<Chapter3DestinyProps> = ({
  reducedMotion,
  onTriggerBurst,
  onNextChapter,
}) => {
  const [milestones, setMilestones] = useState<MilestoneItem[]>(() => {
    return loadSavedMilestones() || storyConfig.chapter3.milestones;
  });
  const [selectedId, setSelectedId] = useState<string>(() => milestones[0]?.id || 'm1');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [formState, setFormState] = useState({ date: '', title: '', message: '' });

  const [hoveredLetter, setHoveredLetter] = useState<ConstellationLetter | null>(null);
  const [hoveredStarId, setHoveredStarId] = useState<string | null>(null);
  const [pinnedLetters, setPinnedLetters] = useState<Record<ConstellationLetter, boolean>>({
    C: false,
    S: false,
  });

  const mapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const shootingStarsRef = useRef<ShootingStar[]>([]);
  const lastStarlightSfxRef = useRef<number>(0);
  const constellationActiveRef = useRef<{ C: boolean; S: boolean }>({ C: false, S: false });
  const constellationProgressRef = useRef<{ C: number; S: number }>({ C: 0, S: 0 });

  const isCActive = hoveredLetter === 'C' || pinnedLetters.C;
  const isSActive = hoveredLetter === 'S' || pinnedLetters.S;

  useEffect(() => {
    constellationActiveRef.current = { C: isCActive, S: isSActive };
  }, [isCActive, isSActive]);

  // Persist milestone updates locally
  useEffect(() => {
    saveMilestones(milestones);
  }, [milestones]);

  // Calculate days together since relationshipStartDate
  const daysTogether = useMemo(() => {
    const start = new Date(`${storyConfig.relationshipStartDate}T00:00:00`);
    const now = new Date();
    const diffMs = Math.max(0, now.getTime() - start.getTime());
    return Math.floor(diffMs / (1000 * 60 * 60 * 24));
  }, []);

  const selectedMilestone = milestones.find((m) => m.id === selectedId) || milestones[0];

  const triggerShootingStarToward = (starX: number, starY: number, silent = false) => {
    if (!silent) {
      audioEngine.playSfx('shootingStar');
    }
    if (reducedMotion) return;
    shootingStarsRef.current.push({
      id: Date.now() + Math.random(),
      x1: Math.max(5, starX - 28),
      y1: Math.max(4, starY - 26),
      x2: starX,
      y2: starY,
      progress: 0,
    });
  };

  const playStarlightHover = (noteIdx: number) => {
    const now = performance.now();
    if (now - lastStarlightSfxRef.current < 90) return;
    lastStarlightSfxRef.current = now;
    audioEngine.playSfx('starlight', noteIdx);
  };

  const handleStarHoverEnter = (letter: ConstellationLetter, starId: string, noteIdx: number) => {
    setHoveredLetter(letter);
    setHoveredStarId(starId);
    playStarlightHover(noteIdx);
  };

  const handleStarHoverLeave = (starId: string) => {
    setHoveredStarId((prev) => (prev === starId ? null : prev));
    setHoveredLetter((prev) => (prev ? null : prev));
  };

  const handleLetterStarClick = (
    letter: ConstellationLetter,
    star: { x: number; y: number; noteIdx: number },
    e: React.MouseEvent,
  ) => {
    audioEngine.playSfx('starlight', star.noteIdx);
    setPinnedLetters((prev) => ({ ...prev, [letter]: !prev[letter] }));
    triggerShootingStarToward(star.x, star.y, true);
    onTriggerBurst(e.clientX, e.clientY, { petals: 8, hearts: 4, sparkles: 20, speed: 0.65 });
  };

  // Interactive Shooting Star & Constellation Canvas
  useEffect(() => {
    const canvas = mapCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    let raf = 0;
    const render = () => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      ctx.clearRect(0, 0, w, h);

      // Animate 'C' and 'S' constellation line drawing when hovered or pinned
      const step = reducedMotion ? 1 : 0.055;
      (['C', 'S'] as const).forEach((letter) => {
        const target = constellationActiveRef.current[letter] ? 1 : 0;
        const cur = constellationProgressRef.current[letter];
        if (cur < target) {
          constellationProgressRef.current[letter] = Math.min(1, cur + step);
        } else if (cur > target) {
          constellationProgressRef.current[letter] = Math.max(0, cur - step * 1.15);
        }
      });

      drawTracedConstellation(
        ctx,
        C_STARS,
        constellationProgressRef.current.C,
        w,
        h,
        '#fde68a',
        'rgba(251, 191, 36, 0.9)',
        { x: 38, y: 22 },
      );

      drawTracedConstellation(
        ctx,
        S_STARS,
        constellationProgressRef.current.S,
        w,
        h,
        '#f9a8d4',
        'rgba(244, 114, 182, 0.9)',
        { x: 62, y: 22 },
      );

      // Draw animated constellation path connecting milestones
      if (milestones.length > 1) {
        ctx.save();
        ctx.strokeStyle = 'rgba(196, 181, 253, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        milestones.forEach((m, idx) => {
          const px = (m.starX / 100) * w;
          const py = (m.starY / 100) * h;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.restore();
      }

      // Twin Destiny Stars connecting line at top center
      const s1x = w * 0.38;
      const s1y = h * 0.22;
      const s2x = w * 0.62;
      const s2y = h * 0.22;
      const grad = ctx.createLinearGradient(s1x, s1y, s2x, s2y);
      grad.addColorStop(0, '#fbbf24');
      grad.addColorStop(0.5, '#f472b6');
      grad.addColorStop(1, '#c4b5fd');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s1x, s1y);
      ctx.lineTo(s2x, s2y);
      ctx.stroke();

      // Render active shooting stars
      const active = shootingStarsRef.current;
      for (let i = active.length - 1; i >= 0; i--) {
        const st = active[i];
        st.progress += 0.045;
        if (st.progress >= 1.15) {
          active.splice(i, 1);
          continue;
        }
        const curT = Math.min(1, st.progress);
        const tailT = Math.max(0, curT - 0.32);

        const hx = ((st.x1 + (st.x2 - st.x1) * curT) / 100) * w;
        const hy = ((st.y1 + (st.y2 - st.y1) * curT) / 100) * h;
        const tx = ((st.x1 + (st.x2 - st.x1) * tailT) / 100) * w;
        const ty = ((st.y1 + (st.y2 - st.y1) * tailT) / 100) * h;

        const tailGrad = ctx.createLinearGradient(tx, ty, hx, hy);
        tailGrad.addColorStop(0, 'rgba(253, 230, 138, 0)');
        tailGrad.addColorStop(1, 'rgba(253, 230, 138, 0.95)');

        ctx.strokeStyle = tailGrad;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(hx, hy);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(hx, hy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }

      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [milestones, reducedMotion]);

  const handleSelectMilestone = (m: MilestoneItem, e?: React.MouseEvent) => {
    setSelectedId(m.id);
    setEditingId(null);
    setIsAdding(false);
    triggerShootingStarToward(m.starX, m.starY);
    if (e) {
      onTriggerBurst(e.clientX, e.clientY, { petals: 12, hearts: 5, sparkles: 24, speed: 0.75 });
    }
  };

  const startEdit = (m: MilestoneItem) => {
    setEditingId(m.id);
    setIsAdding(false);
    setFormState({ date: m.date, title: m.title, message: m.message });
  };

  const startAdd = () => {
    setIsAdding(true);
    setEditingId(null);
    setFormState({
      date: new Date().toISOString().slice(0, 10),
      title: '',
      message: '',
    });
  };

  const saveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.title.trim()) return;

    if (isAdding) {
      const nextIdx = milestones.length;
      const newItem: MilestoneItem = {
        id: `m-${Date.now()}`,
        date: formState.date || new Date().toISOString().slice(0, 10),
        title: formState.title.trim(),
        message: formState.message.trim() || 'Another bright star added to our sky.',
        starX: 15 + ((nextIdx * 17) % 72),
        starY: 36 + ((nextIdx * 13) % 44),
      };
      setMilestones((prev) => [...prev, newItem]);
      setSelectedId(newItem.id);
      triggerShootingStarToward(newItem.starX, newItem.starY);
      setIsAdding(false);
    } else if (editingId) {
      setMilestones((prev) =>
        prev.map((m) =>
          m.id === editingId
            ? {
                ...m,
                date: formState.date || m.date,
                title: formState.title.trim(),
                message: formState.message.trim() || m.message,
              }
            : m,
        ),
      );
      setEditingId(null);
    }
  };

  return (
    <section className="relative mx-auto flex min-h-[calc(100dvh-8.5rem)] w-full max-w-6xl flex-col justify-between gap-5 px-4 py-4 sm:px-8">
      {/* Header + Days Counter */}
      <div className="flex flex-col items-center justify-between gap-3 text-center md:flex-row md:text-left">
        <div>
          <p className="font-mono-tabular text-xs tracking-[0.22em] text-[#c4b5fd]/85 uppercase">
            Chapter 03 · Our Destiny
          </p>
          <h1 className="font-serif-display mt-1 text-3xl font-semibold text-white sm:text-4xl">
            {storyConfig.chapter3.constellationTitle}
          </h1>
          <p className="mt-1 text-sm text-[#e2ddff]/75">
            {storyConfig.chapter3.constellationSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-4 rounded-xl border border-white/15 bg-[#121530]/75 px-5 py-3">
          <div className="text-right">
            <span className="block text-[11px] text-[#c4b5fd]/80">Orbiting Together</span>
            <span className="font-mono-tabular text-xl font-semibold text-[#fde68a]">
              {daysTogether.toLocaleString()} days
            </span>
          </div>
          <span aria-hidden="true" className="h-8 w-px bg-white/15" />
          <div className="text-left">
            <span className="block text-[11px] text-[#c4b5fd]/80">Since</span>
            <span className="font-mono-tabular text-sm text-white/90">
              {storyConfig.relationshipStartDate}
            </span>
          </div>
        </div>
      </div>

      {/* Main Split: Interactive Star Map + Selected Milestone Card */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch">
        {/* Interactive Celestial Map */}
        <div
          onMouseLeave={() => {
            setHoveredLetter(null);
            setHoveredStarId(null);
          }}
          className="relative h-[320px] overflow-hidden rounded-2xl border border-white/15 bg-[#090d22]/90 shadow-2xl sm:h-[380px] lg:col-span-7"
        >
          <canvas ref={mapCanvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />

          {/* Interactive Clickable 'C' Constellation Stars (chikkuuu...) */}
          {C_STARS.map((star) => {
            const isHighlighted = isCActive;
            const isFocusedStar = hoveredStarId === star.id;
            return (
              <button
                key={star.id}
                type="button"
                onMouseEnter={() => handleStarHoverEnter('C', star.id, star.noteIdx)}
                onMouseLeave={() => handleStarHoverLeave(star.id)}
                onFocus={() => handleStarHoverEnter('C', star.id, star.noteIdx)}
                onBlur={() => handleStarHoverLeave(star.id)}
                onClick={(e) => handleLetterStarClick('C', star, e)}
                style={{ left: `${star.x}%`, top: `${star.y}%` }}
                aria-label={`Constellation C star for ${storyConfig.myName}`}
                aria-pressed={pinnedLetters.C}
                className="group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer p-2.5 focus-visible:outline-none"
              >
                <span
                  className={`relative flex items-center justify-center rounded-full transition-all duration-300 ${
                    isFocusedStar
                      ? 'h-3.5 w-3.5 scale-125 bg-[#fffbeb] shadow-[0_0_18px_4px_rgba(253,230,138,0.95)]'
                      : isHighlighted
                        ? 'h-3 w-3 bg-[#fde68a] shadow-[0_0_14px_3px_rgba(251,191,36,0.85)]'
                        : 'h-2 w-2 bg-[#fde68a]/75 shadow-[0_0_8px_rgba(253,230,138,0.65)] group-hover:scale-125'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute inset-0 rounded-full bg-[#fde68a]/40 transition-transform duration-300 ${
                      isHighlighted ? 'scale-[2.1] opacity-100' : 'scale-100 opacity-0'
                    }`}
                  />
                </span>
              </button>
            );
          })}

          {/* Interactive Clickable 'S' Constellation Stars (Sneha) */}
          {S_STARS.map((star) => {
            const isHighlighted = isSActive;
            const isFocusedStar = hoveredStarId === star.id;
            return (
              <button
                key={star.id}
                type="button"
                onMouseEnter={() => handleStarHoverEnter('S', star.id, star.noteIdx)}
                onMouseLeave={() => handleStarHoverLeave(star.id)}
                onFocus={() => handleStarHoverEnter('S', star.id, star.noteIdx)}
                onBlur={() => handleStarHoverLeave(star.id)}
                onClick={(e) => handleLetterStarClick('S', star, e)}
                style={{ left: `${star.x}%`, top: `${star.y}%` }}
                aria-label={`Constellation S star for ${storyConfig.girlfriendName}`}
                aria-pressed={pinnedLetters.S}
                className="group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer p-2.5 focus-visible:outline-none"
              >
                <span
                  className={`relative flex items-center justify-center rounded-full transition-all duration-300 ${
                    isFocusedStar
                      ? 'h-3.5 w-3.5 scale-125 bg-white shadow-[0_0_18px_4px_rgba(249,168,212,0.95)]'
                      : isHighlighted
                        ? 'h-3 w-3 bg-[#f9a8d4] shadow-[0_0_14px_3px_rgba(244,114,182,0.85)]'
                        : 'h-2 w-2 bg-[#f9a8d4]/75 shadow-[0_0_8px_rgba(249,168,212,0.65)] group-hover:scale-125'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute inset-0 rounded-full bg-[#f472b6]/40 transition-transform duration-300 ${
                      isHighlighted ? 'scale-[2.1] opacity-100' : 'scale-100 opacity-0'
                    }`}
                  />
                </span>
              </button>
            );
          })}

          {/* Constellation Initial Labels on Hover/Active */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute left-[16%] top-[46%] -translate-x-1/2 text-center transition-all duration-300 ${
              isCActive ? 'translate-y-0 opacity-100' : 'translate-y-1 opacity-0'
            }`}
          >
            <span className="font-serif-display text-xs tracking-[0.2em] text-[#fde68a] drop-shadow-[0_0_8px_rgba(251,191,36,0.8)]">
              C · {storyConfig.myName}
            </span>
          </div>
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute left-[85%] top-[39%] -translate-x-1/2 text-center transition-all duration-300 ${
              isSActive ? 'translate-y-0 opacity-100' : 'translate-y-1 opacity-0'
            }`}
          >
            <span className="font-serif-display text-xs tracking-[0.2em] text-[#f9a8d4] drop-shadow-[0_0_8px_rgba(244,114,182,0.8)]">
              S · {storyConfig.girlfriendName}
            </span>
          </div>

          {/* Two Person Twin Stars (hovering/clicking also illuminates C or S) */}
          <button
            type="button"
            onMouseEnter={() => handleStarHoverEnter('C', 'avatar-c', 2)}
            onMouseLeave={() => handleStarHoverLeave('avatar-c')}
            onFocus={() => handleStarHoverEnter('C', 'avatar-c', 2)}
            onBlur={() => handleStarHoverLeave('avatar-c')}
            onClick={(e) => handleLetterStarClick('C', { x: 38, y: 22, noteIdx: 2 }, e)}
            aria-label={`Illuminate C constellation for ${storyConfig.myName}`}
            className="absolute left-[38%] top-[22%] -translate-x-1/2 -translate-y-1/2 cursor-pointer text-center focus-visible:outline-none"
          >
            <div
              className={`relative mx-auto h-12 w-12 overflow-hidden rounded-full border-2 border-[#fde68a] transition-transform duration-300 ${
                isCActive
                  ? 'scale-110 shadow-[0_0_30px_rgba(253,230,138,1)]'
                  : 'shadow-[0_0_24px_rgba(253,230,138,0.95)]'
              }`}
            >
              <img
                src={storyConfig.assets.myDestinyAvatar}
                alt={storyConfig.myName}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
                style={{ transform: 'scale(1.9)', transformOrigin: '50% 41%' }}
              />
            </div>
            <span className="mt-1.5 block text-xs font-semibold tracking-wide text-[#fde68a]">
              {storyConfig.myName}
            </span>
          </button>

          <button
            type="button"
            onMouseEnter={() => handleStarHoverEnter('S', 'avatar-s', 4)}
            onMouseLeave={() => handleStarHoverLeave('avatar-s')}
            onFocus={() => handleStarHoverEnter('S', 'avatar-s', 4)}
            onBlur={() => handleStarHoverLeave('avatar-s')}
            onClick={(e) => handleLetterStarClick('S', { x: 62, y: 22, noteIdx: 4 }, e)}
            aria-label={`Illuminate S constellation for ${storyConfig.girlfriendName}`}
            className="absolute left-[62%] top-[22%] -translate-x-1/2 -translate-y-1/2 cursor-pointer text-center focus-visible:outline-none"
          >
            <div
              className={`relative mx-auto h-12 w-12 overflow-hidden rounded-full border-2 border-[#f9a8d4] transition-transform duration-300 ${
                isSActive
                  ? 'scale-110 shadow-[0_0_30px_rgba(244,114,182,1)]'
                  : 'shadow-[0_0_24px_rgba(244,114,182,0.95)]'
              }`}
            >
              <img
                src={storyConfig.assets.destinyAvatar}
                alt={storyConfig.girlfriendName}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-top"
              />
            </div>
            <span className="mt-1.5 block text-xs font-semibold tracking-wide text-[#f9a8d4]">
              {storyConfig.girlfriendName}
            </span>
          </button>

          {/* Clickable Milestone Star Nodes */}
          {milestones.map((m, idx) => {
            const active = m.id === selectedId;
            return (
              <button
                key={m.id}
                type="button"
                onClick={(e) => handleSelectMilestone(m, e)}
                style={{ left: `${m.starX}%`, top: `${m.starY}%` }}
                className="group absolute -translate-x-1/2 -translate-y-1/2 p-2 focus-visible:outline-none"
                aria-label={`Select milestone ${m.title}`}
              >
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full border transition-transform group-hover:scale-110 ${
                    active
                      ? 'border-[#fde68a] bg-[#f472b6] text-white shadow-[0_0_20px_rgba(244,114,182,0.85)]'
                      : 'border-white/35 bg-[#191d3f]/90 text-[#fde68a]'
                  }`}
                >
                  <Star className="h-3.5 w-3.5 fill-current" />
                </span>
                <span className="font-mono-tabular mt-1 block whitespace-nowrap text-[10px] text-white/80">
                  {String(idx + 1).padStart(2, '0')}
                </span>
              </button>
            );
          })}

          {/* Subtle Constellation Hint */}
          <p className="pointer-events-none absolute inset-x-0 bottom-2.5 text-center text-[11px] tracking-wide text-[#c4b5fd]/65">
            Hover or click the twin star clusters to trace the C &amp; S constellations
          </p>
        </div>

        {/* Selected Milestone / Editor Panel */}
        <div className="flex flex-col justify-between rounded-2xl border border-white/15 bg-[#121530]/85 p-6 shadow-xl lg:col-span-5">
          {isAdding || editingId ? (
            <form onSubmit={saveForm} className="flex flex-col gap-3">
              <h2 className="font-serif-display text-2xl font-semibold text-white">
                {isAdding ? 'Add New Star Milestone' : 'Edit Milestone'}
              </h2>
              <label className="text-xs text-[#c4b5fd]">
                Date
                <input
                  type="date"
                  value={formState.date}
                  onChange={(e) => setFormState((s) => ({ ...s, date: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-white/20 bg-[#090d22] px-3 py-2 text-sm text-white focus:border-[#f472b6] focus:outline-none"
                />
              </label>
              <label className="text-xs text-[#c4b5fd]">
                Title
                <input
                  type="text"
                  required
                  placeholder="e.g., First rainy café afternoon"
                  value={formState.title}
                  onChange={(e) => setFormState((s) => ({ ...s, title: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-white/20 bg-[#090d22] px-3 py-2 text-sm text-white focus:border-[#f472b6] focus:outline-none"
                />
              </label>
              <label className="text-xs text-[#c4b5fd]">
                Memory Note
                <textarea
                  rows={3}
                  placeholder="Write what made this night unforgettable..."
                  value={formState.message}
                  onChange={(e) => setFormState((s) => ({ ...s, message: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-white/20 bg-[#090d22] px-3 py-2 text-sm text-white focus:border-[#f472b6] focus:outline-none"
                />
              </label>
              <div className="mt-2 flex items-center gap-3">
                <button
                  type="submit"
                  className="min-h-[42px] rounded-xl bg-gradient-to-r from-[#f472b6] to-[#a855f7] px-5 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0"
                >
                  Save Milestone
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsAdding(false);
                    setEditingId(null);
                  }}
                  className="min-h-[42px] rounded-xl border border-white/15 px-4 py-2 text-xs text-white/80 hover:bg-white/5 whitespace-nowrap shrink-0"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            selectedMilestone && (
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#c4b5fd]">
                  <span className="font-mono-tabular inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#fde68a]" />
                    {selectedMilestone.date}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(selectedMilestone)}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs text-white/85 hover:bg-white/10 whitespace-nowrap shrink-0"
                    >
                      <Edit3 className="h-3 w-3" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={startAdd}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#f472b6]/40 bg-[#f472b6]/15 px-2.5 py-1 text-xs text-pink-100 hover:bg-[#f472b6]/25 whitespace-nowrap shrink-0"
                    >
                      <Plus className="h-3 w-3" />
                      Add Star
                    </button>
                  </div>
                </div>

                <h2 className="font-serif-display mt-4 text-2xl font-semibold text-white sm:text-3xl">
                  {selectedMilestone.title}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#e2ddff]/90 sm:text-base">
                  {selectedMilestone.message}
                </p>
              </div>
            )
          )}

          {/* Horizontal Timeline Selector */}
          <div className="mt-6 border-t border-white/10 pt-4">
            <div className="flex gap-2 overflow-x-auto pb-1">
              {milestones.map((m, idx) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={(e) => handleSelectMilestone(m, e)}
                  className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    m.id === selectedId
                      ? 'bg-[#f472b6] text-white'
                      : 'bg-white/5 text-white/75 hover:bg-white/10'
                  }`}
                >
                  {String(idx + 1).padStart(2, '0')}. {m.date}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Continue Button */}
      <div className="flex justify-center">
        <button
          type="button"
          onClick={onNextChapter}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#f472b6] to-[#a855f7] px-7 py-3 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-[1.02] whitespace-nowrap shrink-0"
        >
          <Sparkles className="h-4 w-4" />
          Continue to 100 Reasons I Love You
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
};
