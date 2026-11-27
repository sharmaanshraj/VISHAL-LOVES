import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { storyConfig } from './config/storyConfig';
import { audioEngine } from './utils/audioEngine';
import { loadPrefs, savePrefs } from './utils/storage';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import { CustomCursor } from './components/CustomCursor';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GlobalFooterNav, GlobalHeader } from './components/GlobalControls';
import { LoadingScreen } from './components/LoadingScreen';
import {
  ParticleBurstOptions,
  ParticleCanvas,
  ParticleCanvasHandle,
} from './components/ParticleCanvas';

// Lazy-load all 7 story chapters for fast initial startup
const Chapter1Arrow = lazy(() =>
  import('./components/chapters/Chapter1Arrow').then((m) => ({ default: m.Chapter1Arrow })),
);
const Chapter2Gate = lazy(() =>
  import('./components/chapters/Chapter2Gate').then((m) => ({ default: m.Chapter2Gate })),
);
const Chapter3Destiny = lazy(() =>
  import('./components/chapters/Chapter3Destiny').then((m) => ({ default: m.Chapter3Destiny })),
);
const Chapter4Reasons = lazy(() =>
  import('./components/chapters/Chapter4Reasons').then((m) => ({ default: m.Chapter4Reasons })),
);
const Chapter5Letter = lazy(() =>
  import('./components/chapters/Chapter5Letter').then((m) => ({ default: m.Chapter5Letter })),
);
const Chapter6Gallery = lazy(() =>
  import('./components/chapters/Chapter6Gallery').then((m) => ({ default: m.Chapter6Gallery })),
);
const Chapter7FinalReveal = lazy(() =>
  import('./components/chapters/Chapter7FinalReveal').then((m) => ({
    default: m.Chapter7FinalReveal,
  })),
);

const TOTAL_CHAPTERS = 7;

export default function App() {
  const [loadingDone, setLoadingDone] = useState(false);
  const [currentChapter, setCurrentChapter] = useState<number>(1);

  // Audio & Accessibility State
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [hasCustomUploadedMusic, setHasCustomUploadedMusic] = useState(false);
  const [trackLabel, setTrackLabel] = useState(storyConfig.music.trackTitle);

  const initialPrefs = useRef(loadPrefs());
  const [isMuted, setIsMuted] = useState<boolean>(initialPrefs.current.muted ?? false);
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(
    initialPrefs.current.soundEnabled ?? true,
  );
  const [volume, setVolume] = useState<number>(initialPrefs.current.volume ?? 0.55);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof initialPrefs.current.reducedMotion === 'boolean') {
      return initialPrefs.current.reducedMotion;
    }
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  });

  const particleRef = useRef<ParticleCanvasHandle | null>(null);
  const touchSwipeRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  // Initialize optional configured MP3 url without autoplaying
  useEffect(() => {
    if (storyConfig.music.customMp3Url) {
      audioEngine.initCustomUrl(storyConfig.music.customMp3Url);
    }
  }, []);

  // Sync audio & reduced-motion preferences
  useEffect(() => {
    audioEngine.setMuted(isMuted);
    audioEngine.setVolume(volume);
    audioEngine.setSfxEnabled(sfxEnabled);

    savePrefs({
      reducedMotion,
      soundEnabled: sfxEnabled,
      muted: isMuted,
      volume,
    });

    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('reduce-motion', reducedMotion);
    }
  }, [isMuted, volume, sfxEnabled, reducedMotion]);

  const goToChapter = useCallback((chapterId: number) => {
    const clamped = Math.max(1, Math.min(TOTAL_CHAPTERS, chapterId));
    setCurrentChapter(clamped);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleNext = useCallback(() => {
    goToChapter(currentChapter + 1);
  }, [currentChapter, goToChapter]);

  const handlePrev = useCallback(() => {
    goToChapter(currentChapter - 1);
  }, [currentChapter, goToChapter]);

  // Global keyboard arrow navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'ArrowRight') {
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        handlePrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNext, handlePrev]);

  const handleToggleMusic = async () => {
    if (isMusicPlaying) {
      audioEngine.pauseMusic();
      setIsMusicPlaying(false);
    } else {
      await audioEngine.playMusic();
      setIsMusicPlaying(true);
    }
  };

  const handleUploadMusicFile = async (file: File) => {
    const name = audioEngine.loadLocalAudioFile(file);
    setTrackLabel(name);
    setHasCustomUploadedMusic(true);
    await audioEngine.playMusic();
    setIsMusicPlaying(true);
  };

  const handleResetDefaultMusic = () => {
    audioEngine.clearCustomTrack();
    setTrackLabel(storyConfig.music.trackTitle);
    setHasCustomUploadedMusic(false);
  };

  const triggerBurst = useCallback(
    (x: number, y: number, opts?: ParticleBurstOptions) => {
      particleRef.current?.burst(x, y, opts);
    },
    [],
  );

  const triggerPetalRain = useCallback((count?: number) => {
    particleRef.current?.spawnRainOfPetals(count);
  }, []);

  // Mobile horizontal swipe gestures (avoiding interactive canvas/drag zones)
  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    const target = e.target as HTMLElement;
    if (
      target.tagName === 'CANVAS' ||
      target.closest('input, textarea, button, [role="dialog"]')
    ) {
      touchSwipeRef.current.active = false;
      return;
    }
    const touch = e.touches[0];
    touchSwipeRef.current = { x: touch.clientX, y: touch.clientY, active: true };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    if (!touchSwipeRef.current.active) return;
    touchSwipeRef.current.active = false;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - touchSwipeRef.current.x;
    const dy = touch.clientY - touchSwipeRef.current.y;
    if (Math.abs(dx) > 72 && Math.abs(dx) > Math.abs(dy) * 1.8) {
      if (dx < 0 && currentChapter < TOTAL_CHAPTERS) handleNext();
      else if (dx > 0 && currentChapter > 1) handlePrev();
    }
  };

  return (
    <div className="relative flex min-h-dvh flex-col text-[#f8f5ff]">
      {!loadingDone && (
        <LoadingScreen
          reducedMotion={reducedMotion}
          onComplete={() => setLoadingDone(true)}
        />
      )}

      <AmbientBackdrop reducedMotion={reducedMotion} activeChapter={currentChapter} />
      <ParticleCanvas
        ref={particleRef}
        reducedMotion={reducedMotion}
        ambientIntensity={currentChapter === 2 || currentChapter === 7 ? 'high' : 'medium'}
      />
      <CustomCursor reducedMotion={reducedMotion} />

      <GlobalHeader
        currentChapter={currentChapter}
        onSelectChapter={goToChapter}
        isMusicPlaying={isMusicPlaying}
        onToggleMusic={handleToggleMusic}
        isMuted={isMuted}
        onToggleMute={() => setIsMuted((m) => !m)}
        volume={volume}
        onChangeVolume={setVolume}
        trackLabel={trackLabel}
        onUploadMusicFile={handleUploadMusicFile}
        onResetDefaultMusic={handleResetDefaultMusic}
        hasCustomUploadedMusic={hasCustomUploadedMusic}
        sfxEnabled={sfxEnabled}
        onToggleSfx={() => setSfxEnabled((s) => !s)}
        reducedMotion={reducedMotion}
        onToggleReducedMotion={() => setReducedMotion((r) => !r)}
      />

      <main
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative z-10 flex flex-1 flex-col justify-center"
      >
        <ErrorBoundary onReset={() => goToChapter(currentChapter)}>
          <Suspense
            fallback={
              <div className="flex min-h-[55vh] items-center justify-center text-sm text-[#c4b5fd]/80">
                Preparing chapter under the stars...
              </div>
            }
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={currentChapter}
                initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="w-full"
              >
                {currentChapter === 1 && (
                  <Chapter1Arrow
                    reducedMotion={reducedMotion}
                    onTriggerBurst={triggerBurst}
                    onRainPetals={triggerPetalRain}
                    onNextChapter={handleNext}
                  />
                )}
                {currentChapter === 2 && (
                  <Chapter2Gate
                    reducedMotion={reducedMotion}
                    onTriggerBurst={triggerBurst}
                    onRainPetals={triggerPetalRain}
                    onNextChapter={handleNext}
                  />
                )}
                {currentChapter === 3 && (
                  <Chapter3Destiny
                    reducedMotion={reducedMotion}
                    onTriggerBurst={triggerBurst}
                    onNextChapter={handleNext}
                  />
                )}
                {currentChapter === 4 && (
                  <Chapter4Reasons
                    reducedMotion={reducedMotion}
                    onTriggerBurst={triggerBurst}
                    onNextChapter={handleNext}
                  />
                )}
                {currentChapter === 5 && (
                  <Chapter5Letter
                    reducedMotion={reducedMotion}
                    onTriggerBurst={triggerBurst}
                    onRainPetals={triggerPetalRain}
                    onNextChapter={handleNext}
                  />
                )}
                {currentChapter === 6 && (
                  <Chapter6Gallery
                    reducedMotion={reducedMotion}
                    onNextChapter={handleNext}
                  />
                )}
                {currentChapter === 7 && (
                  <Chapter7FinalReveal
                    reducedMotion={reducedMotion}
                    onTriggerBurst={triggerBurst}
                    onRainPetals={triggerPetalRain}
                    onReplayStory={() => goToChapter(1)}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </Suspense>
        </ErrorBoundary>
      </main>

      <GlobalFooterNav
        currentChapter={currentChapter}
        totalChapters={TOTAL_CHAPTERS}
        onPrev={handlePrev}
        onNext={handleNext}
      />
    </div>
  );
}
