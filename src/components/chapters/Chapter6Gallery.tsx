import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Edit3,
  ImagePlus,
  Maximize2,
  Pause,
  Play,
  Trash2,
  X,
} from 'lucide-react';
import { storyConfig } from '../../config/storyConfig';
import { MemoryPhotoItem } from '../../types/story';
import {
  loadGalleryPhotos,
  readAndOptimizeImageFile,
  saveGalleryPhotos,
} from '../../utils/storage';

interface Chapter6GalleryProps {
  reducedMotion: boolean;
  onNextChapter: () => void;
}

export const Chapter6Gallery: React.FC<Chapter6GalleryProps> = ({
  reducedMotion,
  onNextChapter,
}) => {
  const [photos, setPhotos] = useState<MemoryPhotoItem[]>(storyConfig.chapter6.initialPhotos);
  const [hydrated, setHydrated] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [slideshowActive, setSlideshowActive] = useState(false);
  const [slideshowPlaying, setSlideshowPlaying] = useState(true);
  const [slideshowIdx, setSlideshowIdx] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState({ caption: '', date: '' });
  const [uploadError, setUploadError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Hydrate persisted local photos on mount
  useEffect(() => {
    let active = true;
    loadGalleryPhotos(storyConfig.chapter6.initialPhotos).then((loaded) => {
      if (active) {
        setPhotos(loaded);
        setHydrated(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Save changes to local browser storage / IndexedDB
  useEffect(() => {
    if (!hydrated) return;
    void saveGalleryPhotos(photos);
  }, [photos, hydrated]);

  // Cinematic slideshow timer
  useEffect(() => {
    if (!slideshowActive || !slideshowPlaying || photos.length <= 1) return;
    const id = window.setInterval(() => {
      setSlideshowIdx((i) => (i + 1) % photos.length);
    }, 4200);
    return () => clearInterval(id);
  }, [slideshowActive, slideshowPlaying, photos.length]);

  // Lightbox keyboard navigation
  useEffect(() => {
    if (lightboxIdx === null && !slideshowActive) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIdx(null);
        setSlideshowActive(false);
      } else if (e.key === 'ArrowRight') {
        if (lightboxIdx !== null) setLightboxIdx((i) => ((i ?? 0) + 1) % photos.length);
        if (slideshowActive) setSlideshowIdx((i) => (i + 1) % photos.length);
      } else if (e.key === 'ArrowLeft') {
        if (lightboxIdx !== null)
          setLightboxIdx((i) => ((i ?? 0) - 1 + photos.length) % photos.length);
        if (slideshowActive) setSlideshowIdx((i) => (i - 1 + photos.length) % photos.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx, slideshowActive, photos.length]);

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadError(null);

    try {
      const added: MemoryPhotoItem[] = [];
      for (const file of Array.from(files)) {
        if (!file.type.startsWith('image/')) continue;
        const dataUrl = await readAndOptimizeImageFile(file);
        added.push({
          id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          src: dataUrl,
          caption: file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '),
          date: new Date().toISOString().slice(0, 10),
          isUserUploaded: true,
        });
      }
      if (added.length > 0) {
        setPhotos((prev) => [...added, ...prev]);
      }
    } catch {
      setUploadError('One or more photos could not be loaded. Please try standard JPEG/PNG images.');
    } finally {
      e.target.value = '';
    }
  };

  const handleDelete = (id: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== id));
    if (lightboxIdx !== null) setLightboxIdx(null);
  };

  const startEdit = (photo: MemoryPhotoItem) => {
    setEditingId(photo.id);
    setEditDraft({ caption: photo.caption, date: photo.date });
  };

  const saveEdit = (id: string) => {
    setPhotos((prev) =>
      prev.map((p) =>
        p.id === id
          ? { ...p, caption: editDraft.caption.trim() || p.caption, date: editDraft.date || p.date }
          : p,
      ),
    );
    setEditingId(null);
  };

  return (
    <section className="relative mx-auto flex min-h-[calc(100dvh-8.5rem)] w-full max-w-6xl flex-col justify-between gap-6 px-4 py-4 sm:px-8">
      {/* Header & Gallery Toolbar */}
      <div className="flex flex-col items-center justify-between gap-4 text-center md:flex-row md:text-left">
        <div>
          <p className="font-mono-tabular text-xs tracking-[0.22em] text-[#c4b5fd]/85 uppercase">
            Chapter 06 · {photos.length} Frames Saved Locally
          </p>
          <h1 className="font-serif-display mt-1 text-3xl font-semibold text-white sm:text-4xl">
            {storyConfig.chapter6.heading}
          </h1>
          <p className="mt-1 max-w-xl text-sm text-[#e2ddff]/80">
            {storyConfig.chapter6.subheading}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*"
            onChange={handleUploadFiles}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#f472b6]/50 bg-[#f472b6]/20 px-4 py-2 text-xs font-semibold text-pink-100 hover:bg-[#f472b6]/30 whitespace-nowrap shrink-0"
          >
            <ImagePlus className="h-4 w-4" />
            Add Local Photos
          </button>

          <button
            type="button"
            disabled={photos.length === 0}
            onClick={() => {
              setSlideshowIdx(0);
              setSlideshowPlaying(true);
              setSlideshowActive(true);
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#fde68a]/40 bg-[#fbbf24]/15 px-4 py-2 text-xs font-semibold text-[#fde68a] hover:bg-[#fbbf24]/25 disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <Play className="h-4 w-4" />
            Cinema Slideshow
          </button>
        </div>
      </div>

      {uploadError && (
        <p role="alert" className="rounded-xl border border-rose-400/40 bg-rose-950/50 px-4 py-2 text-xs text-rose-200">
          {uploadError}
        </p>
      )}

      {/* Polaroid Showcase Grid */}
      <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
        {photos.map((photo, idx) => (
          <PolaroidCard
            key={photo.id}
            photo={photo}
            tiltDirection={idx % 2 === 0 ? -1.4 : 1.4}
            reducedMotion={reducedMotion}
            isEditing={editingId === photo.id}
            editDraft={editDraft}
            onChangeDraft={setEditDraft}
            onStartEdit={() => startEdit(photo)}
            onSaveEdit={() => saveEdit(photo.id)}
            onCancelEdit={() => setEditingId(null)}
            onDelete={() => handleDelete(photo.id)}
            onOpenLightbox={() => setLightboxIdx(idx)}
          />
        ))}
      </div>

      {/* Continue Button */}
      <div className="flex justify-center pt-2">
        <button
          type="button"
          onClick={onNextChapter}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#f472b6] to-[#a855f7] px-7 py-3 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-[1.02] whitespace-nowrap shrink-0"
        >
          Continue to Final Scratch Reveal
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* Full-Screen Lightbox Viewer */}
      {lightboxIdx !== null && photos[lightboxIdx] && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#040510]/95 p-4 backdrop-blur-md"
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            aria-label="Close lightbox"
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="relative flex h-[74vh] w-full max-w-4xl items-center justify-center gap-3">
            <button
              type="button"
              onClick={() =>
                setLightboxIdx((i) => ((i ?? 0) - 1 + photos.length) % photos.length)
              }
              aria-label="Previous photo"
              className="z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <div className="flex h-full flex-1 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-black/50 p-2">
              <img
                src={photos[lightboxIdx].src}
                alt={photos[lightboxIdx].caption}
                referrerPolicy="no-referrer"
                className="max-h-[68vh] max-w-full rounded-xl object-contain shadow-2xl"
                style={{
                  transform: photos[lightboxIdx].imageRotation
                    ? `rotate(${photos[lightboxIdx].imageRotation}deg) scale(0.92)`
                    : undefined,
                }}
              />
            </div>

            <button
              type="button"
              onClick={() => setLightboxIdx((i) => ((i ?? 0) + 1) % photos.length)}
              aria-label="Next photo"
              className="z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-4 text-center">
            <p className="font-serif-display text-2xl text-white">
              {photos[lightboxIdx].caption}
            </p>
            <p className="font-mono-tabular mt-1 text-xs text-[#c4b5fd]/85">
              {photos[lightboxIdx].date}
              {photos[lightboxIdx].location ? ` · ${photos[lightboxIdx].location}` : ''}
            </p>
          </div>
        </div>
      )}

      {/* Cinematic Slideshow Modal */}
      {slideshowActive && photos[slideshowIdx] && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#040510] p-4"
        >
          <div className="relative flex h-[74vh] w-full max-w-5xl items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-black">
            <img
              key={photos[slideshowIdx].id}
              src={photos[slideshowIdx].src}
              alt={photos[slideshowIdx].caption}
              referrerPolicy="no-referrer"
              className={`max-h-full max-w-full object-contain ${
                reducedMotion || photos[slideshowIdx].imageRotation ? '' : 'animate-ken-burns'
              }`}
              style={{
                transform: photos[slideshowIdx].imageRotation
                  ? `rotate(${photos[slideshowIdx].imageRotation}deg) scale(0.88)`
                  : undefined,
              }}
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-6 text-center">
              <p className="font-serif-display text-2xl text-white sm:text-3xl">
                {photos[slideshowIdx].caption}
              </p>
              <p className="font-mono-tabular mt-1 text-xs text-[#fde68a]">
                {photos[slideshowIdx].date} · {slideshowIdx + 1} / {photos.length}
              </p>
            </div>
          </div>

          <div className="mt-5 flex items-center gap-3">
            <button
              type="button"
              onClick={() =>
                setSlideshowIdx((i) => (i - 1 + photos.length) % photos.length)
              }
              aria-label="Previous slide"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setSlideshowPlaying((p) => !p)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white/15 px-5 py-2 text-xs font-semibold text-white hover:bg-white/25 whitespace-nowrap shrink-0"
            >
              {slideshowPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {slideshowPlaying ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              onClick={() => setSlideshowIdx((i) => (i + 1) % photos.length)}
              aria-label="Next slide"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setSlideshowActive(false)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/20 px-4 py-2 text-xs text-white/85 hover:bg-white/10 whitespace-nowrap shrink-0"
            >
              <X className="h-4 w-4" />
              Exit
            </button>
          </div>
        </div>
      )}
    </section>
  );
};

interface PolaroidCardProps {
  photo: MemoryPhotoItem;
  tiltDirection: number;
  reducedMotion: boolean;
  isEditing: boolean;
  editDraft: { caption: string; date: string };
  onChangeDraft: React.Dispatch<React.SetStateAction<{ caption: string; date: string }>>;
  onStartEdit: () => void;
  onSaveEdit: () => void;
  onCancelEdit: () => void;
  onDelete: () => void;
  onOpenLightbox: () => void;
}

const PolaroidCard: React.FC<PolaroidCardProps> = ({
  photo,
  tiltDirection,
  reducedMotion,
  isEditing,
  editDraft,
  onChangeDraft,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onDelete,
  onOpenLightbox,
}) => {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [imgFailed, setImgFailed] = useState(false);

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 10, ry: nx * 10 });
  };

  return (
    <article
      onPointerMove={handleMove}
      onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
      className="group relative flex flex-col rounded-xl bg-gradient-to-b from-[#fffdf9] to-[#f7f0e6] p-3.5 pb-4 text-[#1e1b2e] shadow-[0_18px_40px_rgba(0,0,0,0.45)] ring-1 ring-[#fde68a]/35 transition-transform duration-200 hover:-translate-y-1.5"
      style={{
        transform: reducedMotion
          ? undefined
          : `perspective(900px) rotate(${tiltDirection}deg) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
      }}
    >
      {/* Decorative translucent gold-sakura tape strip */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-2.5 left-1/2 z-10 h-5 w-20 -translate-x-1/2 -rotate-2 rounded-sm bg-gradient-to-r from-[#f472b6]/45 via-[#fde68a]/55 to-[#c4b5fd]/45 shadow-sm"
      />

      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-[#121530]">
        {!imgFailed ? (
          <img
            src={photo.src}
            alt={photo.caption}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            onClick={onOpenLightbox}
            className="h-full w-full cursor-pointer object-cover object-top transition-transform duration-500 group-hover:scale-105"
            style={{
              transform: photo.imageRotation
                ? `rotate(${photo.imageRotation}deg) scale(${photo.cropScale ?? 1.38})`
                : undefined,
            }}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#191d42] to-[#2e173f] p-3 text-center text-xs text-white/75">
            {photo.caption}
          </div>
        )}

        <button
          type="button"
          onClick={onOpenLightbox}
          aria-label={`Expand ${photo.caption}`}
          className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-lg bg-black/55 text-white opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100"
        >
          <Maximize2 className="h-4 w-4" />
        </button>
      </div>

      {isEditing ? (
        <div className="mt-3 flex flex-col gap-2">
          <input
            type="text"
            value={editDraft.caption}
            onChange={(e) => onChangeDraft((d) => ({ ...d, caption: e.target.value }))}
            className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900"
          />
          <input
            type="date"
            value={editDraft.date}
            onChange={(e) => onChangeDraft((d) => ({ ...d, date: e.target.value }))}
            className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onSaveEdit}
              className="rounded bg-[#be185d] px-2.5 py-1 text-xs font-medium text-white"
            >
              Save
            </button>
            <button
              type="button"
              onClick={onCancelEdit}
              className="rounded border border-slate-300 px-2.5 py-1 text-xs text-slate-700"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex flex-col justify-between gap-2">
          <p className="font-serif-display line-clamp-2 text-lg font-semibold leading-snug text-[#1e1b2e]">
            {photo.caption}
          </p>
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span className="font-mono-tabular">
              {photo.date}
              {photo.location ? ` · ${photo.location}` : ''}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onStartEdit}
                aria-label="Edit photo caption"
                className="flex h-7 w-7 items-center justify-center rounded hover:bg-slate-200 text-slate-600"
              >
                <Edit3 className="h-3.5 w-3.5" />
              </button>
              {photo.isUserUploaded && (
                <button
                  type="button"
                  onClick={onDelete}
                  aria-label="Delete uploaded photo"
                  className="flex h-7 w-7 items-center justify-center rounded hover:bg-rose-100 text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </article>
  );
};
