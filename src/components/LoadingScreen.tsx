import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { storyConfig } from '../config/storyConfig';

interface LoadingScreenProps {
  onComplete: () => void;
  reducedMotion: boolean;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  onComplete,
  reducedMotion,
}) => {
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (reducedMotion) {
      setProgress(100);
      const t = window.setTimeout(() => {
        setVisible(false);
        onComplete();
      }, 320);
      return () => clearTimeout(t);
    }

    const start = performance.now();
    const duration = 1150;
    let raf = 0;

    const step = (now: number) => {
      const pct = Math.min(100, Math.round(((now - start) / duration) * 100));
      setProgress(pct);
      if (pct < 100) {
        raf = requestAnimationFrame(step);
      } else {
        window.setTimeout(() => {
          setVisible(false);
          onComplete();
        }, 220);
      }
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [onComplete, reducedMotion]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] } }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#070918] px-6 text-center"
        >
          {/* Animated orbital star emblem */}
          <div className="relative mb-8 flex h-28 w-28 items-center justify-center">
            <div className="absolute inset-0 rounded-full border border-[#c4b5fd]/25" />
            <motion.div
              animate={reducedMotion ? undefined : { rotate: 360 }}
              transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
              className="absolute inset-1 rounded-full border border-dashed border-[#f472b6]/40"
            />
            <svg
              viewBox="0 0 64 64"
              className="h-14 w-14 text-[#fde68a] drop-shadow-[0_0_16px_rgba(251,191,36,0.65)]"
              fill="none"
            >
              <path
                d="M39 14C30.2 14 23 21.2 23 30C23 38.8 30.2 46 39 46C42.1 46 45 45.1 47.4 43.5C43.5 47.9 37.9 50.6 31.6 50.6C20 50.6 10.6 41.2 10.6 29.6C10.6 18 20 8.6 31.6 8.6C37.9 8.6 43.5 11.3 47.4 15.7C45 14.6 42.1 14 39 14Z"
                fill="currentColor"
              />
              <circle cx="48" cy="22" r="2.6" fill="#f472b6" />
              <circle cx="53" cy="34" r="1.8" fill="#c4b5fd" />
            </svg>
          </div>

          <h1 className="font-serif-display text-3xl font-semibold tracking-wide text-white sm:text-4xl">
            {storyConfig.storyTitle}
          </h1>
          <p className="mt-2 text-sm text-[#c4b5fd]/85">{storyConfig.storySubtitle}</p>

          <div className="mt-8 w-56 overflow-hidden rounded-full bg-white/10 p-0.5">
            <div
              className="h-1.5 rounded-full bg-gradient-to-r from-[#c4b5fd] via-[#f472b6] to-[#fbbf24] transition-[width] duration-75"
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="font-mono-tabular mt-2.5 text-xs text-white/55">{progress}%</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
