import React, { useMemo } from 'react';
import { storyConfig } from '../config/storyConfig';

interface AmbientBackdropProps {
  reducedMotion: boolean;
  activeChapter: number;
}

export const AmbientBackdrop: React.FC<AmbientBackdropProps> = ({
  reducedMotion,
  activeChapter,
}) => {
  const stars = useMemo(
    () =>
      Array.from({ length: 75 }, (_, i) => ({
        id: i,
        left: `${(i * 37.3 + 11) % 100}%`,
        top: `${(i * 53.7 + 7) % 100}%`,
        size: i % 7 === 0 ? 3 : i % 3 === 0 ? 2 : 1.3,
        delay: `${(i * 0.37) % 4.5}s`,
        duration: `${2.8 + (i % 4)}s`,
        opacity: 0.35 + ((i * 19) % 60) / 100,
      })),
    [],
  );

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#070918]"
    >
      {/* Generated panoramic night sky layer blended softly */}
      <img
        src={storyConfig.assets.heroSky}
        alt=""
        referrerPolicy="no-referrer"
        className="h-full w-full object-cover opacity-35 transition-opacity duration-1000"
        style={{
          opacity: activeChapter === 1 ? 0.38 : activeChapter === 7 ? 0.42 : 0.24,
        }}
      />

      {/* Deep midnight atmospheric radial vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 25%, rgba(46, 33, 82, 0.42) 0%, rgba(12, 15, 38, 0.82) 55%, rgba(7, 9, 24, 0.96) 100%)',
        }}
      />

      {/* Soft anime aurora ribbons */}
      <div
        className={`absolute -top-32 left-[-10%] h-[55vh] w-[120%] rounded-full blur-3xl ${
          reducedMotion ? '' : 'animate-aurora'
        }`}
        style={{
          background:
            'linear-gradient(110deg, rgba(196, 181, 253, 0.14) 0%, rgba(244, 114, 182, 0.16) 45%, rgba(251, 191, 36, 0.08) 80%)',
        }}
      />

      {/* Crescent Moon Aura */}
      <div
        className="absolute right-[8%] top-[10%] h-24 w-24 rounded-full opacity-35 blur-2xl sm:h-36 sm:w-36"
        style={{ backgroundColor: '#fde68a' }}
      />

      {/* Twinkling starfield */}
      {stars.map((s) => (
        <span
          key={s.id}
          className="absolute rounded-full bg-white"
          style={{
            left: s.left,
            top: s.top,
            width: `${s.size}px`,
            height: `${s.size}px`,
            opacity: s.opacity,
            animation: reducedMotion
              ? undefined
              : `pulse ${s.duration} ease-in-out ${s.delay} infinite`,
          }}
        />
      ))}
    </div>
  );
};
