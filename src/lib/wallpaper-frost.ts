/**
 * A small, already-soft copy of the wallpaper, shared as `--wallpaper-frost`.
 * Panels that move paint this picture instead of using a live backdrop blur,
 * which the browser would have to recompute on every frame of the movement.
 */
const VAR = "--wallpaper-frost";
const LONG_SIDE = 160;

let request = 0;

/** `css` is the wallpaper's full `background-image`; `src` is the picture inside it. */
export function publishWallpaperFrost(css: string, src: string) {
  const mine = ++request;
  const image = new Image();
  image.onload = () => {
    if (mine !== request) return;
    try {
      const scale = LONG_SIDE / Math.max(image.naturalWidth, image.naturalHeight);
      const width = Math.max(1, Math.round(image.naturalWidth * scale));
      const height = Math.max(1, Math.round(image.naturalHeight * scale));
      // Shrinking and enlarging again is the blur; it works in every browser.
      const tiny = document.createElement("canvas");
      tiny.width = Math.max(1, Math.round(width / 8));
      tiny.height = Math.max(1, Math.round(height / 8));
      const soft = document.createElement("canvas");
      soft.width = width;
      soft.height = height;
      const tinyCtx = tiny.getContext("2d");
      const softCtx = soft.getContext("2d");
      if (!tinyCtx || !softCtx) return;
      tinyCtx.imageSmoothingQuality = "high";
      tinyCtx.drawImage(image, 0, 0, tiny.width, tiny.height);
      softCtx.imageSmoothingQuality = "high";
      softCtx.drawImage(tiny, 0, 0, width, height);
      document.body.style.setProperty(VAR, css.replace(src, soft.toDataURL("image/jpeg", 0.9)));
    } catch {
      /* the panel keeps its plain colour */
    }
  };
  image.src = src;
}

export function clearWallpaperFrost() {
  request++;
  document.body.style.removeProperty(VAR);
}
