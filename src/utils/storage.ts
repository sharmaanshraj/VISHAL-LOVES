import { LoveReasonItem, MemoryPhotoItem, MilestoneItem } from '../types/story';

const DB_NAME = 'our_little_universe_db';
const DB_VERSION = 1;
const STORE_NAME = 'user_media';

const KEYS = {
  PREFS: 'olu_prefs_v1',
  MILESTONES: 'olu_milestones_v2',
  REASONS: 'olu_reasons_v2',
  GALLERY_META: 'olu_gallery_meta_v5',
  FINAL_PHOTO: 'final_reveal_photo_v2',
};

export interface UserPrefs {
  reducedMotion: boolean;
  soundEnabled: boolean;
  muted: boolean;
  volume: number;
}

function openMediaDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveMediaBlob(key: string, dataUrl: string): Promise<void> {
  try {
    const db = await openMediaDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(dataUrl, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Graceful fallback if IndexedDB is restricted
  }
}

export async function loadMediaBlob(key: string): Promise<string | null> {
  try {
    const db = await openMediaDB();
    const res = await new Promise<string | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve((req.result as string) || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return res;
  } catch {
    return null;
  }
}

export async function deleteMediaBlob(key: string): Promise<void> {
  try {
    const db = await openMediaDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore cleanup errors
  }
}

export function loadPrefs(): Partial<UserPrefs> {
  try {
    const raw = localStorage.getItem(KEYS.PREFS);
    return raw ? (JSON.parse(raw) as Partial<UserPrefs>) : {};
  } catch {
    return {};
  }
}

export function savePrefs(prefs: UserPrefs): void {
  try {
    localStorage.setItem(KEYS.PREFS, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSavedMilestones(): MilestoneItem[] | null {
  try {
    const raw = localStorage.getItem(KEYS.MILESTONES);
    return raw ? (JSON.parse(raw) as MilestoneItem[]) : null;
  } catch {
    return null;
  }
}

export function saveMilestones(items: MilestoneItem[]): void {
  try {
    localStorage.setItem(KEYS.MILESTONES, JSON.stringify(items));
  } catch {
    // Ignore
  }
}

export function loadSavedReasons(): LoveReasonItem[] | null {
  try {
    const raw = localStorage.getItem(KEYS.REASONS);
    return raw ? (JSON.parse(raw) as LoveReasonItem[]) : null;
  } catch {
    return null;
  }
}

export function saveReasons(items: LoveReasonItem[]): void {
  try {
    localStorage.setItem(KEYS.REASONS, JSON.stringify(items));
  } catch {
    // Ignore
  }
}

export interface StoredGalleryEntry {
  id: string;
  caption: string;
  date: string;
  location?: string;
  isUserUploaded?: boolean;
  staticSrc?: string;
  imageRotation?: number;
  cropScale?: number;
}

export async function loadGalleryPhotos(
  defaultPhotos: MemoryPhotoItem[],
): Promise<MemoryPhotoItem[]> {
  try {
    const raw = localStorage.getItem(KEYS.GALLERY_META);
    if (!raw) return defaultPhotos;
    const entries = JSON.parse(raw) as StoredGalleryEntry[];
    const hydrated = await Promise.all(
      entries.map(async (entry): Promise<MemoryPhotoItem | null> => {
        if (entry.isUserUploaded) {
          const dataUrl = await loadMediaBlob(`gallery_${entry.id}`);
          if (!dataUrl) return null;
          return {
            id: entry.id,
            src: dataUrl,
            caption: entry.caption,
            date: entry.date,
            location: entry.location,
            isUserUploaded: true,
          };
        }
        const matchedDefault = defaultPhotos.find((d) => d.id === entry.id);
        return {
          id: entry.id,
          src: entry.staticSrc || matchedDefault?.src || '',
          caption: entry.caption,
          date: entry.date,
          location: entry.location,
          imageRotation: entry.imageRotation ?? matchedDefault?.imageRotation,
          cropScale: entry.cropScale ?? matchedDefault?.cropScale,
        };
      }),
    );
    const valid = hydrated.filter((p): p is MemoryPhotoItem => Boolean(p && p.src));
    return valid.length > 0 ? valid : defaultPhotos;
  } catch {
    return defaultPhotos;
  }
}

export async function saveGalleryPhotos(photos: MemoryPhotoItem[]): Promise<void> {
  try {
    const entries: StoredGalleryEntry[] = [];
    for (const photo of photos) {
      if (photo.isUserUploaded) {
        await saveMediaBlob(`gallery_${photo.id}`, photo.src);
      }
      entries.push({
        id: photo.id,
        caption: photo.caption,
        date: photo.date,
        location: photo.location,
        isUserUploaded: photo.isUserUploaded,
        staticSrc: photo.isUserUploaded ? undefined : photo.src,
        imageRotation: photo.imageRotation,
        cropScale: photo.cropScale,
      });
    }
    localStorage.setItem(KEYS.GALLERY_META, JSON.stringify(entries));
  } catch {
    // Ignore
  }
}

export async function saveFinalPhoto(dataUrl: string): Promise<void> {
  await saveMediaBlob(KEYS.FINAL_PHOTO, dataUrl);
}

export async function loadFinalPhoto(): Promise<string | null> {
  return loadMediaBlob(KEYS.FINAL_PHOTO);
}

export async function clearFinalPhoto(): Promise<void> {
  await deleteMediaBlob(KEYS.FINAL_PHOTO);
}

/**
 * Downscales and compresses user-uploaded images safely in-browser so large
 * smartphone photos remain fast, crisp, and well within IndexedDB limits.
 */
export function readAndOptimizeImageFile(file: File, maxDimension = 1600): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.onload = () => {
      const result = reader.result as string;
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.88));
      };
      img.onerror = () => resolve(result);
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}
