import { useEffect, useState, useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/hooks/use-profile";
import { useTheme } from "@/hooks/use-theme";
import { adaptPaletteTo, applyBackgroundColor, colorForTheme, isDarkTheme, themeGround } from "@/lib/theme-color";
import { backgroundOverlay, getBackgroundPreview, normalizeBackground, subscribeBackgroundPreview } from "@/lib/background";
import { systemBackgroundImage } from "@/lib/system-background";
import { WALLPAPER_CACHE_KEY, WALLPAPER_GROUND_KEY, canvasToCacheUrl, readMediaCache, writeMediaCache } from "@/lib/media-cache";
import { clearWallpaperFrost, publishWallpaperFrost } from "@/lib/wallpaper-frost";
import { clearStillGlass, publishStillGlass } from "@/lib/still-glass";

export function useBackgroundImage(path: string | null) {
  return useQuery({ queryKey: ["background-image", path], enabled: !!path, staleTime: 50 * 60 * 1000, refetchInterval: 50 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("media").createSignedUrl(path!, 3600);
      if (error) throw error;
      return data.signedUrl;
    } });
}
const serverPreview = () => null;
export function PersonalBackground() {
  const { data: profile } = useProfile();
  const preview = useSyncExternalStore(subscribeBackgroundPreview, getBackgroundPreview, serverPreview);
  const settings = preview ?? normalizeBackground(profile?.background_settings);
  const { data: url } = useBackgroundImage(settings.kind === "image" ? settings.image_path : null);
  const [fixedImage, setFixedImage] = useState<string | null>(() => {
    const cached = readMediaCache(WALLPAPER_CACHE_KEY);
    return cached ? `url("${cached}")` : null;
  });
  const { dark } = useTheme();
  const photo = settings.kind === "image";
  // A photo looks the same in both themes, so only the system background is redone.
  const systemDark = photo ? null : dark;
  const profileLoaded = profile !== undefined;
  useEffect(() => {
    // Before the profile arrives, settings fall back to the default grid. Acting on
    // that fallback erased the cached wallpaper and caused the blink on cold open,
    // so keep the cached paint untouched until the real settings are known.
    if (!profileLoaded && !preview) return;
    let cancelled = false;
    const body = document.body;
    const reset = () => {
      setFixedImage(null);
      clearWallpaperFrost();
      clearStillGlass();
      applyBackgroundColor(colorForTheme(profile?.background_color, isDarkTheme(), photo));
      body.style.removeProperty("background-image");
      body.style.removeProperty("background-size");
      body.style.removeProperty("background-repeat");
      body.style.removeProperty("background-position");
      body.style.removeProperty("background-attachment");
    };
    // Bake adjustments once, rather than applying a live full-screen filter on every frame.
    const adaptContrast = (red: number, green: number, blue: number) => {
      const hex = "#" + [red, green, blue].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("");
      adaptPaletteTo(hex);
    };
    const base = colorForTheme(profile?.background_color, isDarkTheme(), photo) ?? themeGround(isDarkTheme());
    const baseRgb = [1, 3, 5].map((offset) => parseInt(base.slice(offset, offset + 2), 16));
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      if (cancelled) return;
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 1280 / Math.max(image.naturalWidth, image.naturalHeight));
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale)); canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const ctx = canvas.getContext("2d"); if (!ctx) return;
      const gain = settings.brightness / 100;
      // GPU brightness when available; the per-pixel loop over a full-screen image
      // was a visible hitch on cold open, so it is only the fallback.
      if (gain !== 1 && "filter" in ctx) ctx.filter = `brightness(${gain})`;
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      ctx.filter = "none";
      if (gain !== 1 && !("filter" in ctx)) {
        const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
        for (let i = 0; i < frame.data.length; i += 4) {
          frame.data[i] = frame.data[i]! * gain;
          frame.data[i + 1] = frame.data[i + 1]! * gain;
          frame.data[i + 2] = frame.data[i + 2]! * gain;
        }
        ctx.putImageData(frame, 0, 0);
      }
      const overlay = backgroundOverlay(settings);
      ctx.globalAlpha = overlay.alpha; ctx.fillStyle = overlay.color; ctx.fillRect(0, 0, canvas.width, canvas.height);
      try {
        const sample = document.createElement("canvas"); sample.width = 16; sample.height = 16;
        const sampleCtx = sample.getContext("2d");
        if (sampleCtx) {
          sampleCtx.drawImage(canvas, 0, 0, 16, 16);
          const pixels = sampleCtx.getImageData(0, 0, 16, 16).data;
          const sums = [0, 0, 0];
          for (let i = 0; i < pixels.length; i += 4) { sums[0] += pixels[i]!; sums[1] += pixels[i + 1]!; sums[2] += pixels[i + 2]!; }
          const alpha = settings.opacity / 100;
          const rgb = sums.map((sum, index) => sum / 256 * alpha + baseRgb[index]! * (1 - alpha));
          adaptContrast(rgb[0]!, rgb[1]!, rgb[2]!);
          // Solid parts (the bottom bar) take the photo's tone too, or a dark photo in the
          // light theme would put light text on a light bar.
          if (!profile?.background_color) {
            document.documentElement.style.setProperty("--background", themeGround(document.documentElement.dataset.ground === "dark"));
          }
        }
        writeMediaCache(WALLPAPER_GROUND_KEY, `photo-${document.documentElement.dataset.ground}`);
        const src = canvas.toDataURL("image/jpeg", 0.9);
        const veil = 1 - settings.opacity / 100;
        const bgImage = `linear-gradient(color-mix(in srgb, ${base} ${veil * 100}%, transparent), color-mix(in srgb, ${base} ${veil * 100}%, transparent)), url("${src}")`;
        body.style.backgroundImage = bgImage;
        body.style.backgroundSize = "cover";
        body.style.backgroundRepeat = "no-repeat";
        body.style.backgroundPosition = "center";
        body.style.backgroundAttachment = "fixed";
        // Keep a small copy so the next cold open paints the wallpaper immediately.
        // The veil is baked into the cache copy so the stored value is a plain data
        // URL; retry smaller if localStorage refuses the first attempt.
        const veilCanvas = document.createElement("canvas");
        veilCanvas.width = canvas.width; veilCanvas.height = canvas.height;
        const veilCtx = veilCanvas.getContext("2d");
        if (veilCtx) {
          veilCtx.drawImage(canvas, 0, 0);
          if (veil > 0) {
            veilCtx.globalAlpha = veil;
            veilCtx.fillStyle = base;
            veilCtx.fillRect(0, 0, veilCanvas.width, veilCanvas.height);
          }
          const cachedSrc = canvasToCacheUrl(veilCanvas, 720, 0.7);
          if (!cachedSrc || !writeMediaCache(WALLPAPER_CACHE_KEY, cachedSrc)) {
            const smaller = canvasToCacheUrl(veilCanvas, 480, 0.65);
            if (smaller) writeMediaCache(WALLPAPER_CACHE_KEY, smaller);
          }
        }
        setFixedImage(bgImage);
        publishWallpaperFrost(bgImage, src);
        publishStillGlass(bgImage, src);
        window.dispatchEvent(new Event("resize"));
      } catch { reset(); }
    };
    image.onerror = reset;
    if (settings.kind === "image" && url) image.src = url;
    else {
      // Official system background: the Cerebrum wallpaper for the theme, default for
      // new users and never deletable. Adjustments still apply over it.
      const picture = systemBackgroundImage(dark);
      const veil = 1 - settings.opacity / 100;
      const systemImage = `linear-gradient(color-mix(in srgb, var(--background) ${veil * 100}%, transparent), color-mix(in srgb, var(--background) ${veil * 100}%, transparent)), url("${picture}")`;
      setFixedImage(systemImage);
      writeMediaCache(WALLPAPER_CACHE_KEY, picture);
      writeMediaCache(WALLPAPER_GROUND_KEY, dark ? "dark" : "light");
      body.style.backgroundImage = systemImage;
      body.style.backgroundSize = "cover"; body.style.backgroundRepeat = "no-repeat";
      body.style.backgroundPosition = "center";
      body.style.backgroundAttachment = "fixed";
      const gridOverlay = backgroundOverlay({ ...settings, luminosity: settings.luminosity * settings.opacity / 100 });
      const gridRgb = baseRgb.map((channel) => channel * (1 - gridOverlay.alpha) + (gridOverlay.color === "white" ? 255 : 0) * gridOverlay.alpha);
      adaptContrast(gridRgb[0]!, gridRgb[1]!, gridRgb[2]!);
      if (settings.luminosity !== 0) {
        const overlay = gridOverlay;
        body.style.backgroundImage = `linear-gradient(rgb(${overlay.color === "white" ? "255 255 255" : "0 0 0"} / ${overlay.alpha}), rgb(${overlay.color === "white" ? "255 255 255" : "0 0 0"} / ${overlay.alpha})), ${body.style.backgroundImage}`;
      }
      publishWallpaperFrost(body.style.backgroundImage, picture);
      publishStillGlass(systemImage, picture);
      window.dispatchEvent(new Event("resize"));
    }
    return () => { cancelled = true; image.onload = null; image.onerror = null; reset(); };
  }, [profileLoaded, preview, settings.kind, settings.image_path, settings.brightness, settings.luminosity, settings.opacity, url, profile?.background_color, systemDark]);
  if (!fixedImage) return null;
  return (
    <div
      aria-hidden="true"
      data-glass-skip=""
      data-testid="personal-background-layer"
      className="pointer-events-none fixed inset-0 z-0"
      style={{ backgroundImage: fixedImage, backgroundSize: "cover", backgroundRepeat: "no-repeat", backgroundPosition: "center" }}
    />
  );
}
