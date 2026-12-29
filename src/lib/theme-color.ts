/**
 * Preserve the user-chosen color independently from the monochromatic interface.
 */
const KEY = "lifehub-primary";
const VARS = ["--personal-primary"];
const FG_VARS = ["--personal-primary-foreground"];

export function isValidHex(v: string) {
  return /^#[0-9a-fA-F]{6}$/.test(v);
}

/** Readable text color on top of the given hex (WCAG relative luminance). */
export function foregroundFor(hex: string) {
  const c = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const L = 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
  return L > 0.4 ? "oklch(0.2 0.02 150)" : "oklch(0.985 0.005 120)";
}

export function applyPrimaryColor(hex: string | null | undefined) {
  if (typeof document === "undefined") return;
  const s = document.documentElement.style;
  if (!hex || !isValidHex(hex)) {
    [...VARS, ...FG_VARS].forEach((v) => s.removeProperty(v));
    return;
  }
  VARS.forEach((v) => s.setProperty(v, hex));
  const fg = foregroundFor(hex);
  FG_VARS.forEach((v) => s.setProperty(v, fg));
}

export function cachePrimaryColor(hex: string | null) {
  try {
    if (hex) localStorage.setItem(KEY, hex);
    else localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export function cachedPrimaryColor(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

/* ---------------- Background color (independent from primary) ---------------- */
const BG_KEY = "lifehub-background";
const BG_VARS = [
  "--background", "--foreground", "--card", "--card-foreground", "--popover", "--popover-foreground",
  "--secondary", "--secondary-foreground", "--muted", "--muted-foreground", "--accent-foreground",
  "--border", "--input", "--sidebar", "--sidebar-foreground", "--sidebar-accent",
  "--sidebar-accent-foreground", "--sidebar-border", "--accent",
  "--glass-tint", "--glass-lightness", "--glass-highlight", "--glass-shadow", "--grid-line",
  "--primary", "--primary-foreground", "--ring", "--success", "--success-foreground", "--overdue",
];

export function luminance(hex: string) {
  const c = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
}

export const isDarkHex = (hex: string) => luminance(hex) < 0.18;

/** Html colour behind the page, seen before the wallpaper and past its edges. */
export const themeGround = (dark: boolean) => (dark ? "#18181b" : "#d9d9d9");

export const isDarkTheme = () => document.documentElement.classList.contains("dark");

/** Glass, logo and dialogs follow the ground really on screen: a photo can be dark in the light theme. */
export function setGround(dark: boolean) {
  document.documentElement.dataset.ground = dark ? "dark" : "light";
}

/** Over the system background the theme rules: a saved colour of the opposite tone would undo it. */
export function colorForTheme(hex: string | null | undefined, dark: boolean, photo: boolean) {
  if (!hex || !isValidHex(hex)) return null;
  return photo || isDarkHex(hex) === dark ? hex : null;
}

/** Derived surface palette for a background hex; keeps cards/fields distinguishable. */
export function backgroundPalette(hex: string): Record<string, string> {
  const dark = isDarkHex(hex);
  const fg = dark ? "oklch(0.96 0 0)" : "oklch(0.22 0 0)";
  const mutedFg = dark ? "oklch(0.78 0 0)" : "oklch(0.38 0 0)";
  const card = "var(--glass-tint)";
  const border = dark ? "oklch(1 0 0 / 13%)" : "oklch(0 0 0 / 11%)";
  const accent = dark ? "oklch(1 0 0 / 13%)" : "oklch(1 0 0 / 68%)";
  const highlight = dark ? "oklch(1 0 0 / 19%)" : "oklch(1 0 0 / 85%)";
  return {
    "--background": hex,
    "--foreground": fg,
    "--glass-lightness": dark ? "0.5" : "1",
    "--glass-tint": "oklch(var(--glass-lightness) 0 0 / var(--glass-opacity))",
    "--glass-highlight": highlight,
    "--glass-shadow": `inset 0 1px 0 ${highlight}, 0 10px 32px oklch(0 0 0 / ${dark ? "24%" : "7%"}), 0 2px 8px oklch(0 0 0 / 4%)`,
    "--grid-line": dark ? "oklch(1 0 0 / 3.5%)" : "oklch(0 0 0 / 3.5%)",
    "--card": card,
    "--card-foreground": fg,
    "--popover": dark ? card : "oklch(1 0 0 / max(0.72, var(--glass-opacity)))",
    "--popover-foreground": fg,
    "--primary": dark ? "oklch(0.9 0 0)" : "oklch(0.28 0 0)",
    "--primary-foreground": dark ? "oklch(0.18 0 0)" : "oklch(0.98 0 0)",
    "--ring": fg,
    "--success": dark ? "oklch(0.78 0.12 152)" : "oklch(0.46 0.12 152)",
    "--success-foreground": dark ? "oklch(0.18 0 0)" : "oklch(0.98 0 0)",
    "--overdue": dark ? "oklch(0.76 0.14 25)" : "oklch(0.48 0.18 25)",
    "--secondary": dark ? "oklch(1 0 0 / 8%)" : "oklch(0 0 0 / 5%)",
    "--secondary-foreground": fg,
    "--muted": dark ? "oklch(1 0 0 / 7%)" : "oklch(0 0 0 / 8%)",
    "--muted-foreground": mutedFg,
    "--accent": accent,
    "--accent-foreground": fg,
    "--border": border,
    "--input": dark ? "oklch(1 0 0 / 17%)" : "oklch(0 0 0 / 13%)",
    "--sidebar": card,
    "--sidebar-foreground": fg,
    "--sidebar-accent": accent,
    "--sidebar-accent-foreground": fg,
    "--sidebar-border": border,
  };
}

export function applyBackgroundColor(hex: string | null | undefined) {
  if (typeof document === "undefined") return;
  const s = document.documentElement.style;
  if (!hex || !isValidHex(hex)) {
    BG_VARS.forEach((v) => s.removeProperty(v));
    setGround(isDarkTheme());
    return;
  }
  Object.entries(backgroundPalette(hex)).forEach(([k, v]) => s.setProperty(k, v));
  setGround(isDarkHex(hex));
}

export function cacheBackgroundColor(hex: string | null) {
  try {
    if (hex) localStorage.setItem(BG_KEY, hex);
    else localStorage.removeItem(BG_KEY);
  } catch {
    /* ignore */
  }
}

export function cachedBackgroundColor(): string | null {
  try {
    return localStorage.getItem(BG_KEY);
  } catch {
    return null;
  }
}

export const DEFAULT_GLASS_OPACITY = 12;

/** Opacity affects the material only, never its text or contents. */
export function normalizeGlassOpacity(value: number | null | undefined) {
  return value == null || !Number.isFinite(value)
    ? DEFAULT_GLASS_OPACITY
    : Math.min(100, Math.max(0, Math.round(value)));
}

export function glassOpacityVariables(value: number | null | undefined) {
  const alpha = normalizeGlassOpacity(value) / 100;
  return { "--glass-opacity": String(alpha), "--glass-blur": `${4 + alpha * 20}px`, "--glass-sheen": `${alpha * 12}%` };
}

let glassLevel = DEFAULT_GLASS_OPACITY / 100;
const glassListeners = new Set<() => void>();

/** Current glass opacity as a 0–1 share, for components that draw their own glass. */
export function glassOpacityLevel() {
  return glassLevel;
}

export function subscribeGlassOpacity(listener: () => void) {
  glassListeners.add(listener);
  return () => {
    glassListeners.delete(listener);
  };
}

export function applyGlassOpacity(value: number | null | undefined) {
  if (typeof document === "undefined") return;
  const level = normalizeGlassOpacity(value) / 100;
  if (level !== glassLevel) {
    glassLevel = level;
    glassListeners.forEach((listener) => listener());
  }
  Object.entries(glassOpacityVariables(value)).forEach(([key, v]) => document.documentElement.style.setProperty(key, v));
}

/** Text and surfaces readable over the colour really on screen, keeping the chosen base colour. */
export function adaptPaletteTo(hex: string) {
  Object.entries(backgroundPalette(hex)).forEach(([key, value]) => {
    if (key !== "--background") document.documentElement.style.setProperty(key, value);
  });
  setGround(isDarkHex(hex));
}
