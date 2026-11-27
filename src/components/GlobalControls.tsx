import React, { useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Music,
  Pause,
  Play,
  SlidersHorizontal,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { storyConfig } from '../config/storyConfig';

interface GlobalHeaderProps {
  currentChapter: number;
  onSelectChapter: (chapter: number) => void;
  isMusicPlaying: boolean;
  onToggleMusic: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  volume: number;
  onChangeVolume: (vol: number) => void;
  trackLabel: string;
  onUploadMusicFile: (file: File) => void;
  onResetDefaultMusic: () => void;
  hasCustomUploadedMusic: boolean;
  sfxEnabled: boolean;
  onToggleSfx: () => void;
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
}

export const GlobalHeader: React.FC<GlobalHeaderProps> = ({
  currentChapter,
  onSelectChapter,
  isMusicPlaying,
  onToggleMusic,
  isMuted,
  onToggleMute,
  volume,
  onChangeVolume,
  trackLabel,
  onUploadMusicFile,
  onResetDefaultMusic,
  hasCustomUploadedMusic,
  sfxEnabled,
  onToggleSfx,
  reducedMotion,
  onToggleReducedMotion,
}) => {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const musicInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadMusicFile(file);
    }
    e.target.value = '';
  };

  return (
    <>
      <header className="sticky top-0 z-40 flex h-12 w-full items-center justify-between gap-4 border-b border-white/10 bg-[#070918]/92 px-4 sm:h-14 sm:px-8">
        {/* Zone 1: Brand Title */}
        <button
          type="button"
          onClick={() => onSelectChapter(1)}
          className="font-serif-display text-lg font-semibold tracking-wide text-white hover:text-[#f9a8d4] transition-colors whitespace-nowrap shrink-0 sm:text-xl"
        >
          {storyConfig.storyTitle}
        </button>

        {/* Zone 2: 7-Chapter Progress Indicator */}
        <nav aria-label="Story chapters" className="hidden items-center gap-1 md:flex">
          {storyConfig.chapters.map((ch) => {
            const active = ch.id === currentChapter;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => onSelectChapter(ch.id)}
                className={`relative px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active ? 'text-[#fde68a]' : 'text-white/65 hover:text-white'
                }`}
              >
                <span className="font-mono-tabular mr-1">0{ch.id}</span>
                <span className="hidden lg:inline">{ch.shortTitle}</span>
                {active && (
                  <span className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-gradient-to-r from-[#f472b6] to-[#fde68a]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Mobile compact chapter selector */}
        <div className="flex items-center gap-1.5 md:hidden">
          {storyConfig.chapters.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => onSelectChapter(ch.id)}
              aria-label={`Jump to ${ch.title}`}
              className={`h-2 rounded-full transition-all ${
                ch.id === currentChapter
                  ? 'w-5 bg-[#f472b6]'
                  : 'w-2 bg-white/25 hover:bg-white/45'
              }`}
            />
          ))}
        </div>

        {/* Zone 3: Music & Accessibility Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleMusic}
            aria-label={isMusicPlaying ? 'Pause background music' : 'Play background music'}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              isMusicPlaying
                ? 'border-[#f472b6]/50 bg-[#f472b6]/20 text-pink-100'
                : 'border-white/15 bg-white/5 text-white/85 hover:bg-white/10'
            }`}
          >
            {isMusicPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{isMusicPlaying ? 'Pause' : 'Music'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white/85 hover:bg-white/10"
          >
            {isMuted ? <VolumeX className="h-4 w-4 text-rose-300" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen((o) => !o)}
            aria-label="Open audio and accessibility settings"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white/85 hover:bg-white/10"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Music & Accessibility Drawer */}
      {settingsOpen && (
        <div
          role="dialog"
          aria-label="Audio and accessibility controls"
          className="fixed right-4 top-14 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-white/15 bg-[#0e1128]/98 p-5 text-sm shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <span className="font-serif-display text-lg font-semibold text-white">
              Sound &amp; Experience
            </span>
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              aria-label="Close settings"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 space-y-4">
            {/* Now Playing */}
            <div>
              <div className="flex items-center gap-2 text-xs text-[#c4b5fd]">
                <Music className="h-3.5 w-3.5 text-[#f472b6]" />
                <span className="truncate font-medium text-white">{trackLabel}</span>
              </div>
              <label className="mt-2.5 flex items-center justify-between gap-3 text-xs text-white/80">
                <span>Volume</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={volume}
                  onChange={(e) => onChangeVolume(parseFloat(e.target.value))}
                  className="w-36 accent-[#f472b6]"
                />
              </label>

              <div className="mt-3 flex flex-wrap gap-2">
                <input
                  ref={musicInputRef}
                  type="file"
                  accept="audio/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => musicInputRef.current?.click()}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3 py-1.5 text-xs text-white hover:bg-white/10"
                >
                  <Upload className="h-3.5 w-3.5 text-[#fde68a]" />
                  Add Your MP3
                </button>
                {hasCustomUploadedMusic && (
                  <button
                    type="button"
                    onClick={onResetDefaultMusic}
                    className="inline-flex min-h-[36px] items-center rounded-lg border border-white/15 px-2.5 py-1.5 text-xs text-white/75 hover:bg-white/5"
                  >
                    Use Music Box
                  </button>
                )}
              </div>
            </div>

            {/* Sound Effects Toggle */}
            <div className="flex items-center justify-between border-t border-white/10 pt-3">
              <div>
                <p className="text-xs font-medium text-white">Sound Effects</p>
                <p className="text-[11px] text-white/60">Chimes, arrows &amp; shooting stars</p>
              </div>
              <button
                type="button"
                onClick={onToggleSfx}
                className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                  sfxEnabled
                    ? 'bg-[#f472b6] text-white'
                    : 'border border-white/20 bg-white/5 text-white/70'
                }`}
              >
                {sfxEnabled ? 'On' : 'Off'}
              </button>
            </div>

            {/* Reduced Motion Accessibility Toggle */}
            <div className="flex items-center justify-between border-t border-white/10 pt-3">
              <div>
                <p className="text-xs font-medium text-white">Reduced Motion</p>
                <p className="text-[11px] text-white/60">Calm transitions &amp; static sky</p>
              </div>
              <button
                type="button"
                onClick={onToggleReducedMotion}
                className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                  reducedMotion
                    ? 'bg-[#c4b5fd] text-[#070918]'
                    : 'border border-white/20 bg-white/5 text-white/70'
                }`}
              >
                {reducedMotion ? 'On' : 'Off'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

interface GlobalFooterNavProps {
  currentChapter: number;
  totalChapters: number;
  onPrev: () => void;
  onNext: () => void;
}

export const GlobalFooterNav: React.FC<GlobalFooterNavProps> = ({
  currentChapter,
  totalChapters,
  onPrev,
  onNext,
}) => {
  const activeMeta = storyConfig.chapters.find((c) => c.id === currentChapter);

  return (
    <footer className="sticky bottom-0 z-40 flex h-12 w-full items-center justify-between border-t border-white/10 bg-[#070918]/92 px-4 sm:px-8">
      <button
        type="button"
        disabled={currentChapter <= 1}
        onClick={onPrev}
        className="inline-flex min-h-[38px] items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium text-white/85 hover:bg-white/10 disabled:pointer-events-none disabled:opacity-35 whitespace-nowrap shrink-0"
      >
        <ChevronLeft className="h-4 w-4" />
        Previous
      </button>

      <div className="min-w-0 px-2 text-center">
        <p className="truncate text-xs text-[#c4b5fd]/90">
          <span className="font-mono-tabular text-[#fde68a]">
            0{currentChapter} / 0{totalChapters}
          </span>
          <span aria-hidden="true" className="mx-2">·</span>
          <span className="hidden sm:inline">{activeMeta?.subtitle}</span>
          <span className="sm:hidden">{activeMeta?.shortTitle}</span>
        </p>
      </div>

      <button
        type="button"
        disabled={currentChapter >= totalChapters}
        onClick={onNext}
        className="inline-flex min-h-[38px] items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium text-white/85 hover:bg-white/10 disabled:pointer-events-none disabled:opacity-35 whitespace-nowrap shrink-0"
      >
        Next
        <ChevronRight className="h-4 w-4" />
      </button>
    </footer>
  );
};
