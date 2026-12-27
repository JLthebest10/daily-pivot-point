import { createContext, useContext, useEffect, useState, useSyncExternalStore, type HTMLAttributes, type ReactNode } from "react";

import { GlassCard } from "@/components/liquid-glass/glass-card";
import { DEFAULT_GLASS_OPACITY, glassOpacityLevel, subscribeGlassOpacity } from "@/lib/theme-color";
import { cn } from "@/lib/utils";

/** True inside a glass card: nested cards stay plain so glass is never stacked on glass. */
const InsideGlass = createContext(false);

/** Wraps the content of a panel that is already glass (dialog, sheet, drawer): cards inside stay plain. */
export function PlainSurfaces({ children }: { children?: ReactNode }) {
  return <InsideGlass.Provider value>{children}</InsideGlass.Provider>;
}

export type SurfaceProps = HTMLAttributes<HTMLDivElement> & {
  /** `liquid`: real refraction, for the main cards. `hybrid`: calmer glass where text must stay readable. */
  glass?: "liquid" | "hybrid";
};

let watchingPage = false;
/**
 * The page colour fades when the theme or the chosen background changes, and the glass reads the
 * page as that fade starts. Once it ends, ask the glass to read it again (it listens to `resize`).
 */
function watchPageColour() {
  if (watchingPage) return;
  watchingPage = true;
  document.body.addEventListener("transitionend", (event) => {
    if (event.target === document.body && event.propertyName === "background-color") {
      window.dispatchEvent(new Event("resize"));
    }
  });
}

const serverOpacity = () => DEFAULT_GLASS_OPACITY / 100;

/** The app's card: a GlassCard that follows the user's opacity setting. */
const TEXT_TONE = /(?:^|\s)text-(muted-foreground|destructive|primary|success|overdue)(?:\s|$)/;

let glassQueue = 0;

export function Surface({ glass = "hybrid", className, children, style, ...rest }: SurfaceProps) {
  const nested = useContext(InsideGlass);
  const opacity = useSyncExternalStore(subscribeGlassOpacity, glassOpacityLevel, serverOpacity);
  useEffect(watchPageColour, []);
  // The glass engine photographs the page when a card mounts. A screen full of
  // cards mounting on tap dropped frames during the tab transition, so cards
  // paint as plain frosted glass first and switch the real glass on staggered,
  // just after the transition settles.
  const [glassOn, setGlassOn] = useState(false);
  useEffect(() => {
    if (nested) return;
    const slot = glassQueue++;
    const timer = window.setTimeout(() => setGlassOn(true), 280 + (slot % 12) * 45);
    return () => window.clearTimeout(timer);
  }, [nested]);
  if (!nested && !glassOn) {
    return (
      <div
        className={cn("surface-plain rounded-xl backdrop-blur-md", className)}
        style={{ color: `var(--${TEXT_TONE.exec(className ?? "")?.[1] ?? "foreground"})`, ...style }}
        {...rest}
      >
        <InsideGlass.Provider value>{children}</InsideGlass.Provider>
      </div>
    );
  }
  if (nested) {
    return (
      <div className={cn("surface-plain", className)} {...rest}>
        {children}
      </div>
    );
  }
  return (
    <GlassCard
      surface={glass}
      tint={opacity}
      tintAmount={opacity}
      className={cn("rounded-xl", className)}
      // Inline, so the app's own text colour wins over the card's light/dark tone classes.
      style={{ color: `var(--${TEXT_TONE.exec(className ?? "")?.[1] ?? "foreground"})`, ...style }}
      {...rest}
    >
      <InsideGlass.Provider value>{children}</InsideGlass.Provider>
    </GlassCard>
  );
}
