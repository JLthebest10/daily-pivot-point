import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { cachedBackgroundColor, colorForTheme, themeGround } from "@/lib/theme-color";
import { systemBackgroundImage } from "@/lib/system-background";

export type Theme = "light" | "dark" | "system";

const KEY = "lifehub-theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";
type State = { theme: Theme; dark: boolean };

const SERVER: State = { theme: "system", dark: true };
const listeners = new Set<() => void>();
let state: State | null = null;

function resolve(theme: Theme): State {
  return { theme, dark: theme === "dark" || (theme === "system" && window.matchMedia(DARK_QUERY).matches) };
}

function stored(): Theme {
  try {
    const value = localStorage.getItem(KEY);
    return value === "light" || value === "dark" ? value : "system";
  } catch {
    return "system";
  }
}

const getState = () => (state ??= resolve(stored()));

function paint({ dark }: State) {
  const root = document.documentElement;
  root.classList.toggle("dark", dark);
  const ground = colorForTheme(cachedBackgroundColor(), dark, false) ?? themeGround(dark);
  root.style.backgroundColor = ground;
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => meta.setAttribute("content", ground));
}

function commit(next: State) {
  state = next;
  paint(next);
  listeners.forEach((listener) => listener());
}

let request = 0;

/** Old and new looks dissolve into each other; where the browser cannot, the change is instant. */
async function change(next: State) {
  const mine = ++request;
  if (next.dark === getState().dark) return commit(next);
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!document.startViewTransition || still) return commit(next);
  // Ready before the change, or the new wallpaper would appear a moment late.
  const picture = new Image();
  picture.src = systemBackgroundImage(next.dark);
  await picture.decode().catch(() => undefined);
  if (mine !== request) return;
  document.startViewTransition(async () => {
    flushSync(() => commit(next));
    // The wallpaper layer follows in an effect of its own.
    await new Promise((done) => setTimeout(done, 0));
  });
}

function setTheme(theme: Theme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* storage unavailable: valid until the app closes */
  }
  void change(resolve(theme));
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) {
    paint(getState());
    window.matchMedia(DARK_QUERY).addEventListener("change", followDevice);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.matchMedia(DARK_QUERY).removeEventListener("change", followDevice);
  };
}

function followDevice() {
  if (getState().theme === "system") void change(resolve("system"));
}

/** `theme` is the choice; `dark` is what it means on this device right now. */
export function useTheme() {
  const { theme, dark } = useSyncExternalStore(subscribe, getState, () => SERVER);
  return { theme, dark, setTheme };
}
