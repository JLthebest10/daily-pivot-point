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

