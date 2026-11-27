import React, { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Edit3, Heart, Plus, Shuffle } from 'lucide-react';
import { storyConfig } from '../../config/storyConfig';
import { LoveReasonItem } from '../../types/story';
import { audioEngine } from '../../utils/audioEngine';
import { loadSavedReasons, saveReasons } from '../../utils/storage';
import { ParticleBurstOptions } from '../ParticleCanvas';

interface Chapter4ReasonsProps {
  reducedMotion: boolean;
  onTriggerBurst: (x: number, y: number, opts?: ParticleBurstOptions) => void;
  onNextChapter: () => void;
}

export const Chapter4Reasons: React.FC<Chapter4ReasonsProps> = ({
  reducedMotion,
  onTriggerBurst,
  onNextChapter,
}) => {
  const [reasons, setReasons] = useState<LoveReasonItem[]>(() => {
    return loadSavedReasons() || storyConfig.chapter4.reasons;
  });
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [draftText, setDraftText] = useState('');
  const [draftSeason, setDraftSeason] = useState('Always');

  useEffect(() => {
    saveReasons(reasons);
  }, [reasons]);

  const currentReason = reasons[currentIndex] || reasons[0];

  const flipToIndex = (nextIdx: number, e?: React.MouseEvent) => {
    audioEngine.playSfx('cardFlip');
    setIsEditing(false);
    setIsFlipped(false);
    window.setTimeout(
      () => {
        setCurrentIndex(nextIdx);
        setIsFlipped(true);
        if (e) {
          onTriggerBurst(e.clientX, e.clientY, {
            petals: 10,
            hearts: 8,
            sparkles: 18,
            speed: 0.7,
          });
        }
      },
      reducedMotion ? 10 : 180,
    );
  };

  const handleSurprise = (e: React.MouseEvent) => {
    if (reasons.length <= 1) return;
    let rand = currentIndex;
    while (rand === currentIndex) {
      rand = Math.floor(Math.random() * reasons.length);
    }
    flipToIndex(rand, e);
  };

  const handlePrev = (e: React.MouseEvent) => {
    const nextIdx = (currentIndex - 1 + reasons.length) % reasons.length;
    flipToIndex(nextIdx, e);
  };

  const handleNext = (e: React.MouseEvent) => {
    const nextIdx = (currentIndex + 1) % reasons.length;
    flipToIndex(nextIdx, e);
  };

  const openEdit = () => {
    setDraftText(currentReason.text);
    setDraftSeason(currentReason.season || 'Always');
    setIsEditing(true);
  };

  const saveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftText.trim()) return;
    setReasons((prev) =>
      prev.map((r, i) =>
        i === currentIndex
          ? { ...r, text: draftText.trim(), season: draftSeason.trim() || 'Always' }
          : r,
      ),
    );
    setIsEditing(false);
  };

  const addNewReason = () => {
    const newItem: LoveReasonItem = {
      id: `r-${Date.now()}`,
      text: 'Another quiet reason my heart keeps choosing you every day.',
      season: 'New',
    };
    setReasons((prev) => [...prev, newItem]);
    setCurrentIndex(reasons.length);
    setIsFlipped(true);
    setDraftText(newItem.text);
    setDraftSeason('New');
    setIsEditing(true);
  };

  return (
    <section className="relative mx-auto flex min-h-[calc(100dvh-8.5rem)] w-full max-w-4xl flex-col items-center justify-between gap-6 px-4 py-4 sm:px-8">
      {/* Header */}
      <div className="text-center">
        <p className="font-mono-tabular text-xs tracking-[0.22em] text-[#c4b5fd]/85 uppercase">
          Chapter 04 · {reasons.length} Saved Reasons
        </p>
        <h1 className="font-serif-display mt-1 text-3xl font-semibold text-white sm:text-5xl">
          {storyConfig.chapter4.heading}
        </h1>
        <p className="mt-1.5 text-sm text-[#e2ddff]/80">{storyConfig.chapter4.subheading}</p>
      </div>

      {/* Floating Decorative Background Heart Silhouettes */}
      <div className="relative flex w-full flex-1 items-center justify-center py-2">
        {!reducedMotion && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            {[
              { left: '8%', top: '18%', size: 22, delay: '0s' },
              { left: '86%', top: '22%', size: 26, delay: '1.2s' },
              { left: '14%', top: '76%', size: 18, delay: '2.1s' },
              { left: '84%', top: '74%', size: 20, delay: '0.7s' },
            ].map((h, i) => (
              <Heart
                key={i}
                style={{ left: h.left, top: h.top, width: h.size, height: h.size, animationDelay: h.delay }}
                className="animate-float-slow absolute text-[#f472b6]/25 fill-[#f472b6]/15"
              />
            ))}
          </div>
        )}

        {/* Interactive 3D Flip Card */}
        <div className="perspective-1200 w-full max-w-lg">
          <div
            onClick={() => !isEditing && setIsFlipped((f) => !f)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && !isEditing) {
                e.preventDefault();
                setIsFlipped((f) => !f);
              }
            }}
            aria-label="Flip love reason card"
            className="preserve-3d relative h-72 w-full cursor-pointer transition-transform duration-700 sm:h-80"
            style={{
              transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
            }}
          >
            {/* Front Face (Sealed Heart Crest) */}
            <div className="backface-hidden absolute inset-0 flex flex-col items-center justify-center rounded-3xl border border-[#fde68a]/30 bg-gradient-to-br from-[#191d42] via-[#121530] to-[#23153b] p-8 text-center shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
              <div className="pointer-events-none absolute inset-3 rounded-2xl border border-[#fde68a]/20" />
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-[#f472b6]/45 bg-[#f472b6]/15 text-[#f9a8d4] shadow-[0_0_24px_rgba(244,114,182,0.3)]">
                <Heart className="h-8 w-8 fill-current" />
              </div>
              <span className="font-mono-tabular text-xs tracking-widest text-[#fde68a]">
                REASON #{String(currentIndex + 1).padStart(2, '0')}
              </span>
              <p className="font-serif-display mt-2 text-2xl text-white">
                Tap to reveal this reason
              </p>
            </div>

            {/* Back Face (Reason Content) */}
            <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between rounded-3xl border border-[#f472b6]/40 bg-gradient-to-br from-[#1a183b] via-[#121530] to-[#24163d] p-6 shadow-[0_24px_60px_rgba(244,114,182,0.18)] sm:p-8">
              <div className="pointer-events-none absolute inset-3 rounded-2xl border border-[#fde68a]/15" />
              <div className="flex items-center justify-between text-xs text-[#c4b5fd]">
                <span className="font-mono-tabular">
                  {String(currentIndex + 1).padStart(2, '0')} / {String(reasons.length).padStart(2, '0')}
                  <span aria-hidden="true" className="mx-2">·</span>
                  {currentReason.season || 'Always'}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openEdit();
                  }}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs text-white/80 hover:bg-white/15 whitespace-nowrap shrink-0"
                >
                  <Edit3 className="h-3 w-3" />
                  Edit
                </button>
              </div>

              {isEditing ? (
                <form
                  onSubmit={saveEdit}
                  onClick={(e) => e.stopPropagation()}
                  className="my-auto flex flex-col gap-2.5"
                >
                  <textarea
                    rows={3}
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    className="w-full rounded-xl border border-white/20 bg-[#090d22] p-3 text-sm text-white focus:border-[#f472b6] focus:outline-none"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={draftSeason}
                      onChange={(e) => setDraftSeason(e.target.value)}
                      placeholder="Theme"
                      className="w-28 rounded-lg border border-white/20 bg-[#090d22] px-2.5 py-1.5 text-xs text-white focus:outline-none"
                    />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="rounded-lg bg-[#f472b6] px-3.5 py-1.5 text-xs font-semibold text-white"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsEditing(false)}
                        className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white/75"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </form>
              ) : (
                <p className="font-serif-display my-auto text-center text-2xl leading-snug text-white sm:text-3xl">
                  “{currentReason.text}”
                </p>
              )}

              <div className="flex items-center justify-center gap-2 text-xs text-[#f9a8d4]/80">
                <Heart className="h-3.5 w-3.5 fill-current" />
                <span>For {storyConfig.girlfriendName}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Card Controls + Continue */}
      <div className="flex w-full flex-col items-center gap-4">
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={handlePrev}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-white hover:bg-white/10 whitespace-nowrap shrink-0"
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </button>

          <button
            type="button"
            onClick={handleSurprise}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#fde68a]/40 bg-[#fbbf24]/15 px-4 py-2 text-xs font-semibold text-[#fde68a] hover:bg-[#fbbf24]/25 whitespace-nowrap shrink-0"
          >
            <Shuffle className="h-3.5 w-3.5" />
            Surprise Reason
          </button>

          <button
            type="button"
            onClick={handleNext}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-white hover:bg-white/10 whitespace-nowrap shrink-0"
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={addNewReason}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[#f472b6]/40 bg-[#f472b6]/15 px-3.5 py-2 text-xs font-medium text-pink-100 hover:bg-[#f472b6]/25 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Reason
          </button>
        </div>

        <button
          type="button"
          onClick={onNextChapter}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#f472b6] to-[#a855f7] px-7 py-3 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-[1.02] whitespace-nowrap shrink-0"
        >
          Continue to The Love Letter
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
};
