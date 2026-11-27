import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ImagePlus, RotateCcw, Sparkles } from 'lucide-react';
import { storyConfig } from '../../config/storyConfig';
import { audioEngine } from '../../utils/audioEngine';
import {
  clearFinalPhoto,
  loadFinalPhoto,
  readAndOptimizeImageFile,
  saveFinalPhoto,
} from '../../utils/storage';
import { ParticleBurstOptions } from '../ParticleCanvas';

interface Chapter7FinalRevealProps {
  reducedMotion: boolean;
  onTriggerBurst: (x: number, y: number, opts?: ParticleBurstOptions) => void;
  onRainPetals: (count?: number) => void;
  onReplayStory: () => void;
}

export const Chapter7FinalReveal: React.FC<Chapter7FinalRevealProps> = ({
  reducedMotion,
  onTriggerBurst,
  onRainPetals,
  onReplayStory,
}) => {
  const [photoSrc, setPhotoSrc] = useState<string>(storyConfig.assets.finalPortrait);
  const [scratchedPct, setScratchedPct] = useState<number>(0);
  const [isRevealed, setIsRevealed] = useState<boolean>(false);
  const [hasCustomPhoto, setHasCustomPhoto] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isDrawingRef = useRef<boolean>(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const strokeCounterRef = useRef<number>(0);

  // Hydrate persisted custom reveal photo if previously chosen
  useEffect(() => {
    let active = true;
    loadFinalPhoto().then((saved) => {
      if (active && saved) {
        setPhotoSrc(saved);
        setHasCustomPhoto(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const paintScratchCover = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const w = Math.max(240, Math.round(rect.width));
    const h = Math.max(300, Math.round(rect.height));
    canvas.width = w;
    canvas.height = h;

    // Metallic starry lavender-silver foil coat
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#31255a');
    grad.addColorStop(0.5, '#4b3375');
    grad.addColorStop(1, '#261e4b');
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle shimmer dots & prompt lettering on scratch foil
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(253, 230, 138, 0.35)' : 'rgba(255, 255, 255, 0.2)';
      ctx.beginPath();
      ctx.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.font = '600 16px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Scratch Here to Reveal', w / 2, h / 2 - 8);
    ctx.fillStyle = 'rgba(249, 168, 212, 0.85)';
    ctx.font = '400 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Sweep finger or cursor across the stardust', w / 2, h / 2 + 16);
  }, []);

  useEffect(() => {
    if (!isRevealed) {
      paintScratchCover();
    }
  }, [isRevealed, paintScratchCover]);

  const computeScratchedRatio = () => {
    const canvas = canvasRef.current;
    if (!canvas) return 0;
    const ctx = canvas.getContext('2d');
    if (!ctx) return 0;

    const { width, height } = canvas;
    const data = ctx.getImageData(0, 0, width, height).data;
    let transparent = 0;
    const stride = 16; // sample every 4th pixel for crisp speed
    let samples = 0;
    for (let i = 3; i < data.length; i += stride) {
      samples++;
      if (data[i] < 128) transparent++;
    }
    return samples > 0 ? transparent / samples : 0;
  };

  const triggerCompleteReveal = useCallback(
    (clientX?: number, clientY?: number) => {
      if (isRevealed) return;
      setIsRevealed(true);
      setScratchedPct(100);
      audioEngine.playSfx('heartBurst');

      const x = clientX ?? window.innerWidth / 2;
      const y = clientY ?? window.innerHeight * 0.45;
      onTriggerBurst(x, y, {
        petals: 110,
        hearts: 55,
        sparkles: 120,
        speed: 1.35,
      });
      onRainPetals(45);
    },
    [isRevealed, onRainPetals, onTriggerBurst],
  );

  const scratchAt = (clientX: number, clientY: number) => {
    if (isRevealed) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;

    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 44;

    ctx.beginPath();
    if (lastPointRef.current) {
      ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
      ctx.lineTo(x, y);
      ctx.stroke();
    } else {
      ctx.arc(x, y, 22, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    lastPointRef.current = { x, y };
    strokeCounterRef.current += 1;

    // Emit gentle heart & petal particles while scratching
    if (strokeCounterRef.current % 5 === 0) {
      audioEngine.playSfx('sparkle');
      onTriggerBurst(clientX, clientY, {
        petals: 4,
        hearts: 3,
        sparkles: 8,
        speed: 0.65,
      });
    }

    // Check 60% threshold smoothly every 6 strokes
    if (strokeCounterRef.current % 6 === 0) {
      const ratio = computeScratchedRatio();
      const pct = Math.min(100, Math.round(ratio * 100));
      setScratchedPct(pct);
      if (ratio >= 0.6) {
        triggerCompleteReveal(clientX, clientY);
      }
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isRevealed) return;
    isDrawingRef.current = true;
    lastPointRef.current = null;
    e.currentTarget.setPointerCapture(e.pointerId);
    scratchAt(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || isRevealed) return;
    scratchAt(e.clientX, e.clientY);
  };

  const handlePointerUp = () => {
    isDrawingRef.current = false;
    lastPointRef.current = null;
    if (!isRevealed) {
      const ratio = computeScratchedRatio();
      const pct = Math.min(100, Math.round(ratio * 100));
      setScratchedPct(pct);
      if (ratio >= 0.6) {
        triggerCompleteReveal();
      }
    }
  };

  const handleUploadCustomPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const optimized = await readAndOptimizeImageFile(file);
    setPhotoSrc(optimized);
    setHasCustomPhoto(true);
    await saveFinalPhoto(optimized);
    e.target.value = '';
  };

  const handleResetCover = () => {
    setIsRevealed(false);
    setScratchedPct(0);
    strokeCounterRef.current = 0;
  };

  const handleRevertDefaultPhoto = async () => {
    await clearFinalPhoto();
    setPhotoSrc(storyConfig.assets.finalPortrait);
    setHasCustomPhoto(false);
  };

  return (
    <section className="relative mx-auto flex min-h-[calc(100dvh-8.5rem)] w-full max-w-5xl flex-col items-center justify-between gap-6 px-4 py-4 sm:px-8">
      {/* Header */}
      <div className="text-center">
        <p className="font-mono-tabular text-xs tracking-[0.22em] text-[#c4b5fd]/85 uppercase">
          Chapter 07 · The Final Scratch Reveal
        </p>
        <h1 className="font-serif-display mt-1 text-3xl font-semibold text-white sm:text-5xl">
          {storyConfig.chapter7.heading}
        </h1>
        <p className="mt-1.5 text-sm text-[#e2ddff]/80">
          {isRevealed
            ? storyConfig.chapter7.finalTitle
            : `${storyConfig.chapter7.scratchPrompt} · ${scratchedPct}% cleared`}
        </p>
      </div>

      {/* Main Split: Scratch Frame + Final Message */}
      <div className="grid w-full grid-cols-1 items-center gap-8 lg:grid-cols-12">
        {/* Scratch Reveal Photo Frame */}
        <div className="flex flex-col items-center lg:col-span-6">
          <div className="relative w-full max-w-[340px] rounded-2xl bg-gradient-to-br from-[#fde68a]/80 via-[#f472b6]/80 to-[#c084fc]/80 p-[3px] shadow-[0_0_55px_rgba(244,114,182,0.38)] sm:max-w-[380px]">
            {/* Ambient radial glow behind portrait */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-4 -z-10 rounded-3xl bg-gradient-to-tr from-[#f472b6]/25 via-[#fde68a]/20 to-[#c084fc]/25 blur-2xl"
            />
            <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[13px] bg-[#0b0e24]">
              <img
                src={photoSrc}
                alt="Special romantic reveal portrait"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-top"
              />

              {/* Scratch Canvas Overlay */}
              <canvas
                ref={canvasRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className={`absolute inset-0 h-full w-full cursor-crosshair transition-opacity duration-700 ${
                  isRevealed ? 'pointer-events-none opacity-0' : 'opacity-100'
                }`}
                style={{ touchAction: 'none' }}
              />
            </div>
          </div>

          {/* Preset Portrait Quick Switcher + Upload / Reset Scratch Actions */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleUploadCustomPhoto}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-3.5 py-2 text-xs font-medium text-white hover:bg-white/10 whitespace-nowrap shrink-0"
            >
              <ImagePlus className="h-3.5 w-3.5 text-[#f9a8d4]" />
              Choose Your Own Photo
            </button>

            {hasCustomPhoto && (
              <button
                type="button"
                onClick={handleRevertDefaultPhoto}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-white/15 px-3 py-2 text-xs text-white/75 hover:bg-white/5 whitespace-nowrap shrink-0"
              >
                Use Default Photo
              </button>
            )}

            {isRevealed ? (
              <button
                type="button"
                onClick={handleResetCover}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/15 px-3.5 py-2 text-xs text-white/80 hover:bg-white/10 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Foil
              </button>
            ) : (
              <button
                type="button"
                onClick={() => triggerCompleteReveal()}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#fde68a]/40 bg-[#fbbf24]/15 px-3.5 py-2 text-xs font-medium text-[#fde68a] hover:bg-[#fbbf24]/25 whitespace-nowrap shrink-0"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Reveal Now
              </button>
            )}
          </div>
        </div>

        {/* Final Personalized Love Message */}
        <div className="flex flex-col justify-center rounded-2xl border border-white/15 bg-[#121530]/85 p-6 text-center shadow-2xl sm:p-10 lg:col-span-6 lg:text-left">
          <p className="font-mono-tabular text-xs tracking-[0.2em] text-[#fde68a]">
            {storyConfig.myName} &amp; {storyConfig.girlfriendName}
          </p>

          <h2 className="font-serif-display mt-3 text-3xl font-semibold text-white sm:text-4xl">
            {storyConfig.chapter7.finalTitle}
          </h2>

          <p
            className={`mt-4 font-serif-display text-xl leading-relaxed text-[#f8f5ff]/95 transition-opacity duration-700 sm:text-2xl ${
              isRevealed || reducedMotion ? 'opacity-100' : 'opacity-65'
            }`}
          >
            {storyConfig.chapter7.finalMessage}
          </p>

          <p className="mt-6 font-serif-display text-2xl italic text-[#f9a8d4]">
            {storyConfig.chapter7.finalSignature}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
            <button
              type="button"
              onClick={onReplayStory}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#f472b6] to-[#a855f7] px-7 py-3 text-sm font-semibold text-white shadow-[0_0_28px_rgba(244,114,182,0.45)] transition-transform hover:scale-[1.02] whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4" />
              Replay Our Story
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
