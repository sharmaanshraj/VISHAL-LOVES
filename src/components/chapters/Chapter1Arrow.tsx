import React, { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Crosshair, RotateCcw, Sparkles, ArrowRight } from 'lucide-react';
import { storyConfig } from '../../config/storyConfig';
import { audioEngine } from '../../utils/audioEngine';
import { ParticleBurstOptions } from '../ParticleCanvas';
import { TypewriterText } from '../TypewriterText';

interface Chapter1ArrowProps {
  reducedMotion: boolean;
  onTriggerBurst: (x: number, y: number, opts?: ParticleBurstOptions) => void;
  onRainPetals: (count?: number) => void;
  onNextChapter: () => void;
}

export const Chapter1Arrow: React.FC<Chapter1ArrowProps> = ({
  reducedMotion,
  onTriggerBurst,
  onRainPetals,
  onNextChapter,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const heartRef = useRef<HTMLDivElement | null>(null);
  const bowRef = useRef<HTMLDivElement | null>(null);
  const arrowRef = useRef<HTMLDivElement | null>(null);

  const [guidedAim, setGuidedAim] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.innerWidth < 768;
  });
  const [aimAngle, setAimAngle] = useState<number>(0); // degrees from straight up (-55 to +55)
  const [drawPower, setDrawPower] = useState<number>(0); // 0 to 1
  const [isAiming, setIsAiming] = useState<boolean>(false);
  const [shotState, setShotState] = useState<'idle' | 'flying' | 'hit'>('idle');
  const [replayKey, setReplayKey] = useState<number>(0);

  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const isFiringRef = useRef<boolean>(false);

  const computeAngleToHeart = useCallback((clientX: number, clientY: number) => {
    if (!bowRef.current) return 0;
    const bowRect = bowRef.current.getBoundingClientRect();
    const bx = bowRect.left + bowRect.width / 2;
    const by = bowRect.top + bowRect.height / 2;
    const dx = clientX - bx;
    const dy = by - clientY;
    const deg = (Math.atan2(dx, Math.max(40, dy)) * 180) / Math.PI;
    return Math.max(-52, Math.min(52, deg));
  }, []);

  const fireArrow = useCallback(
    (overrideAngle?: number) => {
      if (isFiringRef.current || shotState !== 'idle') return;
      if (!stageRef.current || !bowRef.current || !heartRef.current || !arrowRef.current) return;

      isFiringRef.current = true;
      setShotState('flying');
      audioEngine.playSfx('arrowShoot');

      const finalAngle = guidedAim ? 0 : (overrideAngle ?? aimAngle);
      setAimAngle(finalAngle);

      const bowRect = bowRef.current.getBoundingClientRect();
      const heartRect = heartRef.current.getBoundingClientRect();

      const startX = bowRect.left + bowRect.width / 2;
      const startY = bowRect.top + bowRect.height / 2;
      const heartCenterX = heartRect.left + heartRect.width / 2;
      const heartCenterY = heartRect.top + heartRect.height / 2;

      const distance = Math.hypot(heartCenterX - startX, heartCenterY - startY);
      const rad = (finalAngle * Math.PI) / 180;
      const targetX = startX + Math.sin(rad) * distance;
      const targetY = startY - Math.cos(rad) * distance;

      const hitTolerance = guidedAim ? 999 : Math.max(68, heartRect.width * 0.68);
      const willHit = Math.hypot(targetX - heartCenterX, targetY - heartCenterY) <= hitTolerance;

      const dx = (willHit ? heartCenterX : targetX) - startX;
      const dy = (willHit ? heartCenterY : targetY) - startY;

      if (reducedMotion) {
        if (willHit) {
          setShotState('hit');
          audioEngine.playSfx('heartBurst');
          onTriggerBurst(heartCenterX, heartCenterY, {
            petals: 70,
            hearts: 30,
            sparkles: 80,
          });
        } else {
          setShotState('idle');
        }
        isFiringRef.current = false;
        setDrawPower(0);
        return;
      }

      const tl = gsap.timeline();
      tl.to(arrowRef.current, {
        x: dx,
        y: dy,
        duration: willHit ? 0.36 : 0.48,
        ease: 'power2.in',
        onComplete: () => {
          if (willHit) {
            setShotState('hit');
            audioEngine.playSfx('heartBurst');

            // Screen shake + camera zoom + slow-mo dilation feel
            if (stageRef.current) {
              gsap
                .timeline()
                .to(stageRef.current, {
                  scale: 1.07,
                  duration: 0.25,
                  ease: 'power2.out',
                })
                .to(
                  stageRef.current,
                  {
                    x: -7,
                    y: 5,
                    duration: 0.05,
                    repeat: 5,
                    yoyo: true,
                    ease: 'sine.inOut',
                  },
                  '<',
                )
                .to(stageRef.current, {
                  x: 0,
                  y: 0,
                  scale: 1,
                  duration: 0.9,
                  ease: 'power3.out',
                });
            }

            // Primary crystalline heart explosion + sakura flowers + sparkles
            onTriggerBurst(heartCenterX, heartCenterY, {
              petals: 140,
              hearts: 65,
              sparkles: 160,
              shards: 90,
              speed: 1.4,
            });
            window.setTimeout(() => {
              onRainPetals(42);
            }, 260);
          } else {
            // Missed — gently reset arrow back to bow
            gsap.to(arrowRef.current, {
              opacity: 0,
              duration: 0.15,
              onComplete: () => {
                gsap.set(arrowRef.current, { x: 0, y: 0, opacity: 1 });
                setShotState('idle');
                isFiringRef.current = false;
              },
            });
          }
          setDrawPower(0);
        },
      });
    },
    [aimAngle, guidedAim, onRainPetals, onTriggerBurst, reducedMotion, shotState],
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (shotState !== 'idle') return;
    if ((e.target as HTMLElement).closest('button')) return;

    setIsAiming(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY };

    if (!guidedAim) {
      setAimAngle(computeAngleToHeart(e.clientX, e.clientY));
    } else {
      setAimAngle(0);
    }
    setDrawPower(0.65);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isAiming || shotState !== 'idle') return;
    if (!guidedAim) {
      setAimAngle(computeAngleToHeart(e.clientX, e.clientY));
    }
    if (dragStartRef.current) {
      const pull = Math.hypot(
        e.clientX - dragStartRef.current.x,
        e.clientY - dragStartRef.current.y,
      );
      setDrawPower(Math.min(1, 0.5 + pull / 160));
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isAiming || shotState !== 'idle') return;
    setIsAiming(false);
    dragStartRef.current = null;
    const angle = guidedAim ? 0 : computeAngleToHeart(e.clientX, e.clientY);
    fireArrow(angle);
  };

  const handleReset = () => {
    isFiringRef.current = false;
    setShotState('idle');
    setDrawPower(0);
    setAimAngle(0);
    setReplayKey((k) => k + 1);
    if (arrowRef.current) {
      gsap.set(arrowRef.current, { x: 0, y: 0, opacity: 1 });
    }
  };

  // Keep arrow reset cleanly on mount
  useEffect(() => {
    if (arrowRef.current) {
      gsap.set(arrowRef.current, { x: 0, y: 0, opacity: 1 });
    }
  }, []);

  return (
    <section
      ref={stageRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      className="relative flex min-h-[calc(100dvh-8.5rem)] w-full select-none flex-col items-center justify-between overflow-hidden px-4 py-6 sm:px-8"
      style={{ touchAction: shotState === 'idle' ? 'none' : 'pan-y' }}
    >
      {/* Top Scene Instruction & Guided Aim Toggle */}
      <div className="z-10 flex w-full max-w-3xl flex-col items-center gap-3 text-center">
        <p className="font-mono-tabular text-xs tracking-[0.22em] text-[#c4b5fd]/85 uppercase">
          Chapter 01 · The Arrow of Love
        </p>
        <h1 className="font-serif-display text-3xl font-semibold text-white sm:text-5xl">
          {shotState === 'hit'
            ? storyConfig.chapter1.revealedHeading
            : 'Awaken the Starlit Sky'}
        </h1>

        {shotState !== 'hit' && (
          <div className="flex flex-wrap items-center justify-center gap-3">
            <p className="text-sm text-[#e2ddff]/80">
              {guidedAim ? storyConfig.chapter1.guidedHint : storyConfig.chapter1.instruction}
            </p>
            <button
              type="button"
              onClick={() => setGuidedAim((g) => !g)}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                guidedAim
                  ? 'border-[#f472b6]/60 bg-[#f472b6]/20 text-pink-100'
                  : 'border-white/20 bg-white/5 text-white/80 hover:bg-white/10'
              }`}
            >
              <Crosshair className="h-3.5 w-3.5" />
              {guidedAim ? 'Guided Aim: On' : 'Guided Aim: Off'}
            </button>
          </div>
        )}
      </div>

      {/* Central Floating Heart OR Post-Hit Message Card */}
      <div className="relative z-10 my-4 flex flex-1 w-full max-w-2xl flex-col items-center justify-center">
        {shotState !== 'hit' ? (
          <div
            ref={heartRef}
            className={`relative flex items-center justify-center ${
              reducedMotion ? '' : 'animate-float-slow'
            }`}
          >
            {/* Outer starry halo */}
            <div className="absolute h-44 w-44 rounded-full bg-[#f472b6]/25 blur-3xl sm:h-56 sm:w-56" />
            <div className="absolute h-28 w-28 rounded-full bg-[#fbbf24]/20 blur-xl" />

            {/* Faceted Anime Crystal Heart SVG */}
            <svg
              viewBox="0 0 200 185"
              className="relative h-36 w-40 drop-shadow-[0_0_26px_rgba(244,114,182,0.75)] sm:h-44 sm:w-48"
            >
              <defs>
                <linearGradient id="crystalHeartGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fbcfe8" />
                  <stop offset="48%" stopColor="#f472b6" />
                  <stop offset="100%" stopColor="#a855f7" />
                </linearGradient>
                <linearGradient id="crystalHighlight" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
                  <stop offset="100%" stopColor="#f472b6" stopOpacity="0.1" />
                </linearGradient>
              </defs>
              {/* Main Heart Body */}
              <path
                d="M100 170 C100 170 18 116 18 58 C18 28 42 10 68 10 C84 10 95 20 100 32 C105 20 116 10 132 10 C158 10 182 28 182 58 C182 116 100 170 100 170 Z"
                fill="url(#crystalHeartGrad)"
                stroke="#fde68a"
                strokeWidth="2.5"
              />
              {/* Facet lines */}
              <path
                d="M100 32 L78 75 L100 170 M100 32 L122 75 L100 170 M18 58 L78 75 L122 75 L182 58"
                stroke="rgba(255,255,255,0.4)"
                strokeWidth="1.4"
                fill="none"
              />
              {/* Upper glossy highlight */}
              <path
                d="M68 20 C48 20 32 34 32 54 C32 63 37 72 44 79 C42 61 52 38 76 28 Z"
                fill="url(#crystalHighlight)"
              />
            </svg>

            {/* Target reticle ring when aiming */}
            {(isAiming || guidedAim) && (
              <div className="pointer-events-none absolute h-44 w-44 rounded-full border border-dashed border-[#fde68a]/45 sm:h-52 sm:w-52" />
            )}
          </div>
        ) : (
          <div className="w-full rounded-2xl border border-[#fde68a]/25 bg-[#121530]/85 p-6 text-center shadow-[0_0_55px_rgba(244,114,182,0.22)] sm:p-10">
            {/* Luminous Portrait Cameo */}
            <div className="relative mx-auto mb-5 h-32 w-28 sm:h-36 sm:w-32">
              <div className="absolute -inset-2 rounded-full bg-gradient-to-tr from-[#f472b6]/40 via-[#fde68a]/35 to-[#c084fc]/40 blur-md" />
              <div className="relative h-full w-full overflow-hidden rounded-t-full rounded-b-2xl border-2 border-[#fde68a]/70 bg-[#070918] shadow-xl">
                <img
                  src={storyConfig.assets.heroCameo}
                  alt="Portrait of Sneha"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top"
                />
              </div>
              <span
                aria-hidden="true"
                className="absolute -bottom-2 left-1/2 flex h-7 w-7 -translate-x-1/2 items-center justify-center rounded-full border border-[#fde68a]/70 bg-[#121530] text-[#f9a8d4] shadow-md"
              >
                <Sparkles className="h-3.5 w-3.5" />
              </span>
            </div>

            <p className="font-serif-display text-xl leading-relaxed text-[#f8f5ff] sm:text-2xl">
              <TypewriterText
                text={storyConfig.chapter1.revealedMessage}
                speedMs={20}
                reducedMotion={reducedMotion}
                replayKey={replayKey}
              />
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={onNextChapter}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#f472b6] to-[#c084fc] px-7 py-3 text-sm font-semibold text-white shadow-[0_0_28px_rgba(244,114,182,0.5)] transition-transform hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap shrink-0"
              >
                Continue to The Magical Gate
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-medium text-white/80 hover:bg-white/10 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Replay Shot
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Interactive Bow & Luminous Arrow */}
      {shotState !== 'hit' && (
        <div className="relative z-10 flex flex-col items-center gap-3 pb-2">
          <div
            ref={bowRef}
            className="relative flex h-28 w-44 items-center justify-center"
            style={{
              transform: `rotate(${guidedAim ? 0 : aimAngle}deg)`,
              transition: isAiming ? 'none' : 'transform 160ms ease-out',
            }}
          >
            {/* Aiming trajectory dotted laser */}
            {(isAiming || guidedAim) && shotState === 'idle' && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-16 left-1/2 h-40 w-[2px] -translate-x-1/2 border-l-2 border-dashed border-[#fde68a]/45"
              />
            )}

            {/* Ornate Golden Anime Bow SVG */}
            <svg viewBox="0 0 180 90" className="h-24 w-44 overflow-visible">
              <defs>
                <linearGradient id="bowGold" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#c4b5fd" />
                  <stop offset="50%" stopColor="#fde68a" />
                  <stop offset="100%" stopColor="#f472b6" />
                </linearGradient>
              </defs>
              {/* Bow Limbs */}
              <path
                d="M15 58 Q90 -4 165 58"
                fill="none"
                stroke="url(#bowGold)"
                strokeWidth="5"
                strokeLinecap="round"
              />
              {/* Bowstring pulled back by drawPower */}
              <path
                d={`M15 58 L90 ${58 + drawPower * 22} L165 58`}
                fill="none"
                stroke="rgba(255,255,255,0.75)"
                strokeWidth="1.6"
              />
            </svg>

            {/* Arrow sitting on bowstring */}
            <div
              ref={arrowRef}
              className="pointer-events-none absolute left-1/2 top-2 -translate-x-1/2"
              style={{
                marginTop: `${drawPower * 18}px`,
              }}
            >
              <svg viewBox="0 0 28 96" className="h-24 w-7 drop-shadow-[0_0_12px_rgba(253,230,138,0.85)]">
                {/* Arrowhead (heart-tipped crystal) */}
                <path d="M14 2 L24 22 L14 17 L4 22 Z" fill="#f472b6" stroke="#fde68a" strokeWidth="1.2" />
                {/* Shaft */}
                <line x1="14" y1="16" x2="14" y2="86" stroke="#fde68a" strokeWidth="2.6" />
                {/* Feathers */}
                <path d="M14 74 L6 92 M14 74 L22 92" stroke="#c4b5fd" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
            </div>
          </div>

          <button
            type="button"
            disabled={shotState !== 'idle'}
            onClick={() => fireArrow(guidedAim ? 0 : aimAngle)}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#f472b6] to-[#a855f7] px-6 py-2.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(244,114,182,0.45)] transition-transform hover:scale-[1.03] active:scale-[0.97] disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            Shoot Arrow
          </button>
        </div>
      )}
    </section>
  );
};
