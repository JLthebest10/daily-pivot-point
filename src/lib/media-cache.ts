/**
 * Instant-paint cache for the two images that define the app's first impression:
 * the wallpaper and the profile photo. Both normally wait on the profile query,
 * a signed storage URL and a download, so a cold open flashed the bare grid
 * first and swapped the images in afterwards. Keeping a small local copy lets
 * the very first paint already show them; the fresh version replaces it silently.
 */
export const WALLPAPER_CACHE_KEY = "lifehub-wallpaper-cache";
/** Tone of that wallpaper: "light"/"dark" for the system one, "photo-light"/"photo-dark" for the user's own. */
export const WALLPAPER_GROUND_KEY = "lifehub-wallpaper-ground";
export const PHOTO_CACHE_KEY = "lifehub-photo-cache";

export function readMediaCache(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeMediaCache(key: string, value: string | null): boolean {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
    return true;
  } catch {
    /* storage full or unavailable: the cache is best-effort */
    return false;
  }
}

/** Downscale a canvas into a JPEG data URL small enough for localStorage. */
export function canvasToCacheUrl(source: HTMLCanvasElement, maxDimension: number, quality = 0.82) {
  const scale = Math.min(1, maxDimension / Math.max(source.width, source.height));
  if (scale === 1) return source.toDataURL("image/jpeg", quality);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(source.width * scale));
  canvas.height = Math.max(1, Math.round(source.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}

/** Download an image once and keep a small local copy for the next cold open. */
export function cacheImageUrl(key: string, url: string, maxDimension: number) {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.onload = () => {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(image, 0, 0);
      const dataUrl = canvasToCacheUrl(canvas, maxDimension, 0.85);
      if (dataUrl) writeMediaCache(key, dataUrl);
    } catch {
      /* tainted canvas or storage error: skip caching */
    }
  };
  image.src = url;
}
