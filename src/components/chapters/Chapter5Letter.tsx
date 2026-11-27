import React, { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowRight, Flame, Heart, RotateCcw, Sparkles } from 'lucide-react';
import { storyConfig } from '../../config/storyConfig';
import { audioEngine } from '../../utils/audioEngine';
import { ParticleBurstOptions } from '../ParticleCanvas';
import { TypewriterText } from '../TypewriterText';

interface Chapter5LetterProps {
  reducedMotion: boolean;
  onTriggerBurst: (x: number, y: number, opts?: ParticleBurstOptions) => void;
  onRainPetals: (count?: number) => void;
  onNextChapter: () => void;
}

export const Chapter5Letter: React.FC<Chapter5LetterProps> = ({
  reducedMotion,
  onTriggerBurst,
  onRainPetals,
  onNextChapter,
}) => {
  const [isOpened, setIsOpened] = useState(false);
  const [letterOut, setLetterOut] = useState(false);
  const [typingDone, setTypingDone] = useState(reducedMotion);
  const [skipTyping, setSkipTyping] = useState(false);
  const [replayKey, setReplayKey] = useState(0);

  // Interactive letter states
  const [envelopeTilt, setEnvelopeTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });
  const [keepsakeFlipped, setKeepsakeFlipped] = useState(false);
  const [secretRevealed, setSecretRevealed] = useState(false);
  const [heartStamped, setHeartStamped] = useState(false);
  const [candleWarmth, setCandleWarmth] = useState(true);

  const flapRef = useRef<HTMLDivElement | null>(null);
  const sealRef = useRef<HTMLButtonElement | null>(null);
  const peekingSheetRef = useRef<HTMLDivElement | null>(null);
  const letterCardRef = useRef<HTMLDivElement | null>(null);

  const fullBody = storyConfig.chapter5.paragraphs.join('\n\n');

  const handleTypingComplete = useCallback(() => {
    setTypingDone(true);
  }, []);

  const openEnvelope = (e?: React.MouseEvent) => {
    if (isOpened) return;
    setIsOpened(true);
    setEnvelopeTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });
    audioEngine.playSfx('waxSeal');

    if (e) {
      onTriggerBurst(e.clientX, e.clientY, {
        petals: 32,
        hearts: 18,
        sparkles: 52,
        speed: 0.92,
      });
    }
    onRainPetals(24);

    if (reducedMotion) {
      setLetterOut(true);
      setTypingDone(true);
      return;
    }

    const tl = gsap.timeline();
    if (sealRef.current) {
      tl.to(sealRef.current, {
        scale: 1.32,
        rotate: 12,
        opacity: 0,
        duration: 0.34,
        ease: 'back.in(2.2)',
      });
    }
    if (flapRef.current) {
      tl.to(
        flapRef.current,
        {
          rotateX: -176,
          duration: 0.62,
          ease: 'power2.inOut',
        },
        '-=0.12',
      );
      tl.set(flapRef.current, { zIndex: 5 });
    }
    if (peekingSheetRef.current) {
      tl.to(
        peekingSheetRef.current,
        {
          y: -68,
          opacity: 1,
          duration: 0.5,
          ease: 'power3.out',
        },
        '-=0.18',
      );
    }
    tl.call(() => setLetterOut(true));
  };

  // Animate full parchment card entrance once mounted
  useEffect(() => {
    if (!letterOut || reducedMotion || !letterCardRef.current) return;
    gsap.fromTo(
      letterCardRef.current,
      { y: 42, opacity: 0, scale: 0.95 },
      { y: 0, opacity: 1, scale: 1, duration: 0.72, ease: 'power3.out' },
    );
  }, [letterOut, reducedMotion]);

  const handleReplay = () => {
    setIsOpened(false);
    setLetterOut(false);
    setTypingDone(reducedMotion);
    setSkipTyping(false);
    setKeepsakeFlipped(false);
    setSecretRevealed(false);
    setHeartStamped(false);
    setReplayKey((k) => k + 1);
    if (flapRef.current) {
      gsap.set(flapRef.current, { rotateX: 0, zIndex: 20 });
    }
    if (sealRef.current) {
      gsap.set(sealRef.current, { scale: 1, rotate: 0, opacity: 1 });
    }
    if (peekingSheetRef.current) {
      gsap.set(peekingSheetRef.current, { y: 0, opacity: 0.85 });
    }
  };

  useEffect(() => {
    if (flapRef.current) gsap.set(flapRef.current, { rotateX: 0, zIndex: 20 });
    if (peekingSheetRef.current) gsap.set(peekingSheetRef.current, { y: 0, opacity: 0.85 });
  }, []);

  const handleEnvelopeMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isOpened || reducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    setEnvelopeTilt({
      rx: (0.5 - ny) * 12,
      ry: (nx - 0.5) * 14,
      gx: nx * 100,
      gy: ny * 100,
    });
  };

  const handleToggleKeepsake = (e: React.MouseEvent) => {
    audioEngine.playSfx('cardFlip');
    setKeepsakeFlipped((prev) => !prev);
    onTriggerBurst(e.clientX, e.clientY, { petals: 8, hearts: 4, sparkles: 16, speed: 0.65 });
  };

  const handleRevealSecret = (e: React.MouseEvent) => {
    audioEngine.playSfx('starlight', 4);
    setSecretRevealed((prev) => !prev);
    onTriggerBurst(e.clientX, e.clientY, { petals: 10, hearts: 5, sparkles: 24, speed: 0.7 });
  };

  const handleHeartStamp = (e: React.MouseEvent) => {
    audioEngine.playSfx('heartBurst');
    setHeartStamped(true);
    onTriggerBurst(e.clientX, e.clientY, { petals: 26, hearts: 18, sparkles: 44, speed: 0.9 });
    onRainPetals(18);
  };

  const handleToggleCandle = (e: React.MouseEvent) => {
    audioEngine.playSfx('starlight', candleWarmth ? 1 : 5);
    setCandleWarmth((prev) => !prev);
    onTriggerBurst(e.clientX, e.clientY, { petals: 4, hearts: 2, sparkles: 18, speed: 0.5 });
  };

  return (
    <section className="relative mx-auto flex min-h-[calc(100dvh-8.5rem)] w-full max-w-4xl flex-col items-center justify-between gap-5 px-4 py-4 sm:px-8">
      {/* Warm flickering candlelight glow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute left-1/2 top-1/2 -z-10 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl transition-opacity duration-700 sm:h-[30rem] sm:w-[30rem] ${
          candleWarmth ? 'bg-[#fbbf24]/20 opacity-100' : 'bg-[#c4b5fd]/10 opacity-60'
        } ${reducedMotion ? '' : 'animate-candlelight'}`}
      />

      {/* Header */}
      <div className="text-center">
        <p className="font-mono-tabular text-xs tracking-[0.22em] text-[#c4b5fd]/85 uppercase">
          Chapter 05 · The Love Letter
        </p>
        <h1 className="font-serif-display mt-1 text-3xl font-semibold text-white sm:text-5xl">
          {storyConfig.chapter5.heading}
        </h1>
        {!isOpened ? (
          <p className="mt-1.5 text-sm text-[#e2ddff]/80">
            Move over the envelope and break the crimson wax seal to unfold my letter.
          </p>
        ) : (
          <p className="mt-1.5 text-xs tracking-wide text-[#fde68a]/80 sm:text-sm">
            Tap the keepsake photo, folded corner, or wax heart stamp to explore hidden touches.
          </p>
        )}
      </div>

      {/* Main Stage: 3D Interactive Envelope OR Opened Parchment Letter */}
      <div className="flex w-full flex-1 flex-col items-center justify-center">
        {!letterOut ? (
          <div className="perspective-1200 relative flex w-full max-w-md flex-col items-center justify-center py-8">
            {/* Ambient floating stars around envelope */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -left-3 top-6 text-[#fde68a]/70 ${
                reducedMotion ? '' : 'animate-float-slow'
              }`}
            >
              <Sparkles className="h-5 w-5" />
            </div>
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -right-2 bottom-8 text-[#f9a8d4]/70 ${
                reducedMotion ? '' : 'animate-float-slow'
              }`}
            >
              <Sparkles className="h-4 w-4" />
            </div>

            {/* 3D Hover-Tilt Envelope Body */}
            <div
              onMouseMove={handleEnvelopeMouseMove}
              onMouseLeave={() => setEnvelopeTilt({ rx: 0, ry: 0, gx: 50, gy: 50 })}
              onClick={openEnvelope}
              style={{
                transform: `rotateX(${envelopeTilt.rx}deg) rotateY(${envelopeTilt.ry}deg)`,
              }}
              className="preserve-3d relative h-64 w-full cursor-pointer overflow-visible rounded-2xl border border-[#fde68a]/35 bg-gradient-to-br from-[#241944] via-[#171336] to-[#311641] shadow-[0_28px_70px_rgba(0,0,0,0.72)] transition-transform duration-200 ease-out sm:h-72"
            >
              {/* Cursor-following Starlight Sheen */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-2xl transition-opacity duration-300"
                style={{
                  background: `radial-gradient(circle at ${envelopeTilt.gx}% ${envelopeTilt.gy}%, rgba(253,230,138,0.16), transparent 55%)`,
                }}
              />

              {/* Subtle Gold Foil Inner Frame */}
              <div className="pointer-events-none absolute inset-3 rounded-xl border border-[#fde68a]/25" />

              {/* Peeking Parchment Letter Inside Pocket */}
              <div
                ref={peekingSheetRef}
                aria-hidden="true"
                className="pointer-events-none absolute left-5 right-5 top-4 z-10 h-36 rounded-t-xl border border-[#d6b384]/50 bg-gradient-to-b from-[#fffaf0] to-[#f4e6cf] px-5 pt-4 shadow-md"
              >
                <p className="font-serif-display text-sm italic text-[#881337]/80">
                  {storyConfig.chapter5.salutation}
                </p>
                <div className="mt-2 space-y-1.5 opacity-45">
                  <div className="h-1.5 w-4/5 rounded-full bg-[#881337]/30" />
                  <div className="h-1.5 w-3/5 rounded-full bg-[#881337]/25" />
                </div>
              </div>

              {/* Celestial Postmark Stamp (top right) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-5 top-5 z-20 flex h-12 w-12 rotate-6 flex-col items-center justify-center rounded-md border border-dashed border-[#fde68a]/45 bg-[#1b1438]/75 text-[8px] tracking-widest text-[#fde68a]/80 uppercase"
              >
                <Sparkles className="mb-0.5 h-3 w-3 text-[#f9a8d4]" />
                <span>Star</span>
                <span>Mail</span>
              </div>

              {/* Bottom & Side Envelope Pocket Folds */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-2xl"
              >
                <div
                  className="absolute inset-0 bg-[#1e173d]"
                  style={{ clipPath: 'polygon(0 100%, 50% 45%, 100% 100%)' }}
                />
                <div
                  className="absolute inset-0 bg-[#271c4a]/85"
                  style={{ clipPath: 'polygon(0 0, 48% 52%, 0 100%)' }}
                />
                <div
                  className="absolute inset-0 bg-[#271c4a]/85"
                  style={{ clipPath: 'polygon(100% 0, 52% 52%, 100% 100%)' }}
                />
                {/* Delicate Gold Pocket Rim */}
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="absolute inset-0 h-full w-full opacity-40"
                >
                  <polyline
                    points="0,100 50,45 100,100"
                    fill="none"
                    stroke="#fde68a"
                    strokeWidth="0.45"
                  />
                </svg>
              </div>

              {/* 3D Top Flap */}
              <div
                ref={flapRef}
                className="preserve-3d absolute left-0 right-0 top-0 z-20 h-40 origin-top"
              >
                <div
                  className="h-full w-full rounded-t-2xl border-t border-[#fde68a]/40 bg-gradient-to-b from-[#33215c] via-[#261a4a] to-[#1e153c] shadow-lg"
                  style={{ clipPath: 'polygon(0 0, 100% 0, 50% 96%)' }}
                />
              </div>

              {/* Embossed Crimson Wax Seal Button */}
              <button
                ref={sealRef}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openEnvelope(e);
                }}
                aria-label="Break wax seal and open love letter"
                className="group absolute left-1/2 top-[45%] z-30 flex h-18 w-18 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#fde68a]/75 bg-[radial-gradient(circle_at_30%_30%,#fb7185,#be123c_65%,#881337)] text-[#fef3c7] shadow-[0_10px_30px_rgba(225,29,72,0.7)] transition-transform hover:scale-110 active:scale-95"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-1 rounded-full border border-[#fde68a]/40"
                />
                <span
                  aria-hidden="true"
                  className="absolute -inset-2 rounded-full bg-[#f43f5e]/25 opacity-75 blur-md transition-opacity group-hover:opacity-100"
                />
                <Heart className="relative h-6 w-6 fill-[#fef3c7]/90 text-[#fef3c7]" />
              </button>

              {/* Addressed To Line */}
              <div className="pointer-events-none absolute bottom-5 left-0 right-0 z-20 text-center">
                <p className="font-serif-display text-xl italic tracking-wide text-[#fde68a]/95 drop-shadow">
                  For {storyConfig.girlfriendName}
                </p>
                <p className="mt-0.5 text-[10px] tracking-[0.22em] text-[#c4b5fd]/70 uppercase">
                  Tap seal to unseal
                </p>
              </div>
            </div>
          </div>
        ) : (
          /* Illuminated Parchment Love Letter Card */
          <div
            ref={letterCardRef}
            className={`relative w-full max-w-2xl overflow-hidden rounded-2xl border border-[#fde68a]/40 p-6 text-[#271c2b] shadow-[0_28px_80px_rgba(0,0,0,0.72)] transition-colors duration-500 sm:p-10 ${
              candleWarmth
                ? 'bg-gradient-to-b from-[#fffbf2] via-[#fbf1df] to-[#f4e4ca]'
                : 'bg-gradient-to-b from-[#f9f6ff] via-[#f1ebfa] to-[#e6ddf4]'
            }`}
          >
            {/* Subtle Stationery Ruled Lines */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[0.18]"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(to bottom, transparent 0px, transparent 31px, rgba(168, 125, 86, 0.35) 32px)',
              }}
            />

            {/* Gold Filigree Inner Frame & Corner Ornaments */}
            <div className="pointer-events-none absolute inset-3 rounded-xl border border-[#cfa874]/50" />
            <svg
              aria-hidden="true"
              viewBox="0 0 40 40"
              className="pointer-events-none absolute left-4 top-4 h-7 w-7 text-[#b8864b]/65"
            >
              <path d="M2 24 V4 H22 M6 14 Q6 6 14 6" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <circle cx="4" cy="4" r="1.5" fill="currentColor" />
            </svg>
            <svg
              aria-hidden="true"
              viewBox="0 0 40 40"
              className="pointer-events-none absolute right-4 top-4 h-7 w-7 rotate-90 text-[#b8864b]/65"
            >
              <path d="M2 24 V4 H22 M6 14 Q6 6 14 6" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <circle cx="4" cy="4" r="1.5" fill="currentColor" />
            </svg>

            {/* Top Utility Row: Candlelight Mood Toggle + Skip Typing */}
            <div className="relative z-20 mb-4 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleToggleCandle}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#b8864b]/35 bg-[#fffdf8]/75 px-3 py-1 text-[11px] font-medium text-[#6b3a4a] shadow-sm transition-colors hover:bg-[#fffdf8]"
                title="Toggle warm candlelight or moonlight paper tone"
              >
                <Flame
                  className={`h-3.5 w-3.5 ${
                    candleWarmth ? 'fill-[#f59e0b] text-[#d97706]' : 'text-[#7c3aed]'
                  }`}
                />
                {candleWarmth ? 'Candlelight Glow' : 'Moonlight Paper'}
              </button>

              {!typingDone && !skipTyping && (
                <button
                  type="button"
                  onClick={() => {
                    setSkipTyping(true);
                    setTypingDone(true);
                  }}
                  className="rounded-full border border-[#881337]/25 bg-[#881337]/10 px-3 py-1 text-[11px] font-medium text-[#881337] transition-colors hover:bg-[#881337]/15"
                >
                  Reveal Full Letter
                </button>
              )}
            </div>

            {/* Interactive Flippable Tucked Keepsake Mini Polaroid */}
            <button
              type="button"
              onClick={handleToggleKeepsake}
              aria-label="Flip keepsake polaroid to read hidden back note"
              className="perspective-1200 group relative z-20 float-right mb-3 ml-4 w-24 cursor-pointer text-left focus-visible:outline-none sm:w-28"
            >
              <div
                className={`preserve-3d relative transition-transform duration-500 ${
                  keepsakeFlipped ? 'rotate-y-180' : 'rotate-3 group-hover:rotate-0 group-hover:scale-[1.03]'
                }`}
              >
                {/* Front Face */}
                <div className="backface-hidden rounded-lg bg-white p-1.5 pb-2.5 shadow-md ring-1 ring-[#d6b384]/55">
                  <div className="mx-auto -mt-3 mb-1 h-2.5 w-8 rounded-sm bg-[#fbbf24]/60" />
                  <div className="aspect-[4/5] w-full overflow-hidden rounded-sm bg-[#181436]">
                    <img
                      src={storyConfig.assets.letterKeepsake}
                      alt="Keepsake twilight portrait"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <p className="mt-1 text-center font-serif-display text-[10px] italic text-[#6b3a4a]">
                    Tap to flip
                  </p>
                </div>

                {/* Back Face */}
                <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col items-center justify-center rounded-lg border border-[#d6b384]/60 bg-[#fff9ee] p-2 text-center shadow-md">
                  <Heart className="mb-1 h-3.5 w-3.5 fill-[#e11d48] text-[#e11d48]" />
                  <p className="font-serif-display text-[11px] leading-snug italic text-[#5c2538]">
                    Forever my favorite evening with you.
                  </p>
                  <span className="mt-1.5 text-[9px] text-[#881337]/70">
                    — {storyConfig.myName}
                  </span>
                </div>
              </div>
            </button>

            {/* Letter Prose */}
            <div className="relative z-10">
              <p className="font-serif-display text-2xl font-semibold italic text-[#881337] sm:text-3xl">
                {storyConfig.chapter5.salutation}
              </p>

              <div className="mt-4 whitespace-pre-line font-serif-display text-lg italic leading-relaxed text-[#2c1e31] sm:text-xl">
                <TypewriterText
                  text={fullBody}
                  speedMs={16}
                  reducedMotion={reducedMotion || skipTyping}
                  replayKey={replayKey}
                  onComplete={handleTypingComplete}
                />
              </div>

              {/* Signature & Interactive Wax Heart Stamp */}
              <div
                className={`mt-7 border-t border-[#d6b384]/45 pt-4 transition-opacity duration-500 ${
                  typingDone ? 'opacity-100' : 'opacity-45'
                }`}
              >
                <div className="flex flex-col-reverse items-start justify-between gap-4 sm:flex-row sm:items-end">
                  <div className="max-w-sm">
                    <p className="font-serif-display text-sm italic text-[#5c3f50]">
                      {storyConfig.chapter5.postscript}
                    </p>

                    {/* Secret Folded Note Toggle */}
                    <button
                      type="button"
                      onClick={handleRevealSecret}
                      className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-[#b8864b]/35 bg-[#fffdf7]/80 px-2.5 py-1 text-xs font-medium text-[#881337] transition-colors hover:bg-[#fde68a]/25"
                    >
                      <Sparkles className="h-3 w-3 text-[#d97706]" />
                      {secretRevealed ? 'Hide Secret P.P.S.' : 'Unfold Secret P.P.S.'}
                    </button>

                    {secretRevealed && (
                      <p className="mt-2 rounded-lg border border-[#d6b384]/45 bg-[#fffdf8]/90 px-3 py-2 font-serif-display text-sm italic text-[#6d1b38] shadow-sm">
                        P.P.S. Even when words fall short, my heart finds you in every quiet moment, {storyConfig.girlfriendName}.
                      </p>
                    )}
                  </div>

                  <div className="self-end text-right">
                    <p className="font-serif-display text-lg italic text-[#4c2839]">
                      {storyConfig.chapter5.closing}
                    </p>
                    <p className="font-serif-display mt-0.5 text-2xl font-semibold text-[#881337]">
                      {storyConfig.myName}
                    </p>

                    {/* Interactive Seal With Love Wax Heart Stamp */}
                    <button
                      type="button"
                      onClick={handleHeartStamp}
                      className={`mt-2.5 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all ${
                        heartStamped
                          ? 'scale-105 border-[#be123c]/50 bg-[#be123c] text-white shadow-[0_6px_18px_rgba(190,18,60,0.35)]'
                          : 'border-[#be123c]/35 bg-[#be123c]/10 text-[#9f1239] hover:bg-[#be123c]/20'
                      }`}
                    >
                      <Heart
                        className={`h-3.5 w-3.5 ${
                          heartStamped ? 'fill-white text-white' : 'fill-[#e11d48]/40 text-[#be123c]'
                        }`}
                      />
                      {heartStamped ? 'Sealed & Kept in Heart' : 'Stamp with Love'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        {letterOut && (
          <button
            type="button"
            onClick={handleReplay}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-4 py-2 text-xs font-medium text-white hover:bg-white/10 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Replay Letter Animation
          </button>
        )}

        <button
          type="button"
          onClick={onNextChapter}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#f472b6] to-[#a855f7] px-7 py-3 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-[1.02] whitespace-nowrap shrink-0"
        >
          Continue to Our Memory Gallery
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
};
