import { isValidHex } from "@/lib/theme-color";

export type BackgroundSettings = { kind: "grid" | "image"; image_path: string | null; brightness: number; luminosity: number; opacity: number; color?: string | null };
export const ORIGINAL_BACKGROUND: BackgroundSettings = { kind: "grid", image_path: null, brightness: 100, luminosity: 0, opacity: 100 };
function clamp(value: unknown, fallback: number, min: number, max: number) {
  return typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback;
}
export function normalizeBackground(value: unknown): BackgroundSettings {
  const v = value && typeof value === "object" ? value as Record<string, unknown> : {};
  const path = typeof v.image_path === "string" ? v.image_path : null;
  return { kind: v.kind === "image" && path ? "image" : "grid", image_path: path,
    brightness: clamp(v.brightness, 100, 0, 200), luminosity: clamp(v.luminosity, 0, -100, 100), opacity: clamp(v.opacity, 100, 0, 100),
    ...(v.color === null || typeof v.color === "string" && isValidHex(v.color) ? { color: v.color as string | null } : {}) };
}
export function backgroundFilter(settings: BackgroundSettings) {
  return `brightness(${settings.brightness / 100})`;
}
export function backgroundOverlay(settings: BackgroundSettings) {
  return { color: settings.luminosity >= 0 ? "white" : "black", alpha: Math.abs(settings.luminosity) / 100 };
}

// Transient preview only. The account's source of truth stays in Lovable Cloud.
let preview: BackgroundSettings | null = null;
const listeners = new Set<() => void>();
export const getBackgroundPreview = () => preview;
export const subscribeBackgroundPreview = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export function previewBackground(settings: BackgroundSettings | null) { preview = settings; listeners.forEach((listener) => listener()); }

// System background, drawn by the app itself (no image file): subtle fine grid,
// soft light flashes on the sides and tiny white particles, like the Cerebrum
// wallpaper. It is the default for new users and can never be deleted.
export function systemBackgroundImage(line: string) {
  const particles = [
    "12% 8%", "78% 5%", "34% 14%", "90% 18%", "6% 26%", "58% 22%", "84% 34%",
    "22% 38%", "68% 44%", "10% 52%", "46% 58%", "92% 62%", "30% 68%", "74% 72%",
    "16% 80%", "54% 86%", "88% 90%", "40% 94%", "64% 10%", "4% 70%",
  ].map((pos) => `radial-gradient(circle at ${pos}, rgb(255 255 255 / 0.55) 0 1px, transparent 1.6px)`).join(", ");
  return [
    particles,
    "radial-gradient(ellipse 55% 32% at -8% 22%, rgb(255 255 255 / 0.16), transparent 70%)",
    "radial-gradient(ellipse 50% 30% at 108% 68%, rgb(255 255 255 / 0.15), transparent 70%)",
    "radial-gradient(ellipse 45% 26% at -6% 88%, rgb(255 255 255 / 0.09), transparent 70%)",
    "radial-gradient(ellipse 40% 24% at 106% 8%, rgb(255 255 255 / 0.08), transparent 70%)",
    `linear-gradient(${line} 1px, transparent 1px)`,
    `linear-gradient(90deg, ${line} 1px, transparent 1px)`,
  ].join(", ");
}
export const SYSTEM_BACKGROUND_SIZE = "100% 100%, 100% 100%, 100% 100%, 100% 100%, 100% 100%, 28px 28px, 28px 28px";
