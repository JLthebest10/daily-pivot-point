import { useCallback, useLayoutEffect, useRef, type ReactNode } from "react";

import { cn } from "@/lib/utils";

const EASE = "cubic-bezier(.22,.8,.24,1)";
const DIVE_MS = 460;

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Row of tabs with one white pill that slides to the chosen one. */
export function SlidingTabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: readonly (readonly [T, string])[];
  value: T;
  onChange: (value: T) => void;
}) {
  const row = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const shown = useRef<T | null>(null);

  useLayoutEffect(() => {
    const el = pill.current;
    const box = row.current;
    if (!el || !box) return;
    const place = () => {
      const tab = box.querySelector<HTMLElement>("[aria-pressed=true]");
      if (!tab) return;
      el.style.width = `${tab.offsetWidth}px`;
      el.style.transform = `translateX(${tab.offsetLeft}px)`;
    };
    if (shown.current !== null && shown.current !== value && !reducedMotion()) {
      // Start from where the pill is right now, even in the middle of a slide.
      const { width, transform } = getComputedStyle(el);
      el.getAnimations().forEach((a) => a.cancel());
      place();
      el.animate(
        [
          { width, transform },
          { width: el.style.width, transform: el.style.transform },
        ],
        { duration: 380, easing: EASE },
      );
    } else place();
    shown.current = value;
    // Label widths change when the font arrives.
    const resize = new ResizeObserver(place);
    resize.observe(box);
    return () => resize.disconnect();
  }, [value]);

  return (
    <div ref={row} className="relative flex gap-1.5">
      <span ref={pill} aria-hidden className="absolute inset-y-0 left-0 w-0 rounded-full bg-primary" />
      {tabs.map(([key, label]) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          onClick={() => onChange(key)}
          className={cn(
            "relative rounded-full border px-3.5 py-1.5 text-xs transition-colors duration-200",
            value === key
              ? "border-transparent bg-transparent text-primary-foreground shadow-none backdrop-filter-none"
              : "border-border text-muted-foreground backdrop-filter-none",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

type Leaving = { copy: HTMLElement; top: number; deeper: boolean; day: string };

/**
 * Dive between calendar views: going deeper (year to day) zooms into `day`, going back zooms out.
 * Call `leave` right before switching: it keeps a still copy of the current view, so only one view
 * is ever live. Everything animated is transform/opacity.
 */
export function useDive(view: string) {
  const stage = useRef<HTMLDivElement>(null);
  const live = useRef<HTMLDivElement>(null);
  const leaving = useRef<Leaving | null>(null);
  const stop = useRef<(() => void) | null>(null);

  const leave = useCallback((deeper: boolean, day: string) => {
    stop.current?.();
    const from = live.current;
    if (!from || reducedMotion()) return;
    leaving.current = { copy: snapshot(from), top: from.getBoundingClientRect().top, deeper, day };
  }, []);

  useLayoutEffect(() => {
    const box = stage.current;
    const enter = live.current;
    const left = leaving.current;
    leaving.current = null;
    if (!box || !enter || !left) return;
    const { copy, deeper, day } = left;

    const area = box.getBoundingClientRect();
    const below = parseFloat(getComputedStyle(box.closest("main") ?? box).paddingBottom) || 0;
    const visible = Math.max(0, window.innerHeight - area.top - below);
    box.style.minHeight = `${visible}px`;
    // The page may have scrolled when the height changed: keep the copy where it was on screen.
    copy.style.top = `${left.top - area.top}px`;
    box.append(copy);
    box.classList.add("calendar-diving");

    // Both views scale around the same point: the day, as it appears in the wider view.
    const target = (deeper ? copy : enter).querySelector(`[data-day="${day}"]`)?.getBoundingClientRect();
    const x = target ? target.left + target.width / 2 : area.left + area.width / 2;
    const y = target ? target.top + target.height / 2 : area.top + visible / 2;
    const top = Math.max(0, area.top);
    const cy = Math.min(Math.max(y, top), Math.max(top, window.innerHeight - below));
    for (const el of [copy, enter]) {
      const r = el.getBoundingClientRect();
      el.style.transformOrigin = `${x - r.left}px ${cy - r.top}px`;
    }

    const near = (o: number) => ({ transform: "scale(2.4)", opacity: 0, offset: o });
    const far = (o: number) => ({ transform: "scale(.3)", opacity: 0, offset: o });
    const rest = (o: number) => ({ transform: "scale(1)", opacity: 1, offset: o });
    const timing = { duration: DIVE_MS, easing: EASE, fill: "both" } as const;
    const out = copy.animate(
      deeper
        ? [rest(0), { opacity: 0, offset: 0.55 }, near(1)]
        : [rest(0), { opacity: 1, offset: 0.3 }, far(1)],
      timing,
    );
    const into = enter.animate(
      deeper
        ? [far(0), { opacity: 1, offset: 0.7 }, rest(1)]
        : // Not quite 0: a fully invisible view would only be painted halfway through, and skip.
          [{ ...near(0), opacity: 0.01 }, { opacity: 0.01, offset: 0.45 }, rest(1)],
      timing,
    );
    const finish = () => {
      stop.current = null;
      out.cancel();
      into.cancel();
      copy.remove();
      enter.style.transformOrigin = "";
      box.style.minHeight = "";
      box.classList.remove("calendar-diving");
    };
    stop.current = finish;
    into.onfinish = finish;
  }, [view]);

  useLayoutEffect(() => () => stop.current?.(), []);

  return { stage, live, leave };
}

/** Still copy of a view. A carousel keeps only the cards on screen, laid out where they were. */
function snapshot(from: HTMLElement) {
  const copy = from.cloneNode(true) as HTMLElement;
  copy.setAttribute("aria-hidden", "true");
  copy.inert = true;
  Object.assign(copy.style, { position: "absolute", left: "0", right: "0", pointerEvents: "none" });
  const sources = from.querySelectorAll<HTMLElement>("[data-carousel]");
  copy.querySelectorAll<HTMLElement>("[data-carousel]").forEach((el, i) => {
    const source = sources[i]!;
    const x = source.scrollLeft;
    const kept: HTMLElement[] = [];
    Array.from(source.children as HTMLCollectionOf<HTMLElement>).forEach((card, n) => {
      if (card.offsetLeft + card.offsetWidth < x || card.offsetLeft > x + source.clientWidth) return;
      const twin = el.children[n] as HTMLElement;
      if (kept.length === 0) {
        const padding = parseFloat(getComputedStyle(source).paddingLeft) || 0;
        twin.style.marginLeft = `${card.offsetLeft - x - padding}px`;
      }
      kept.push(twin);
    });
    el.replaceChildren(...kept);
    el.style.overflow = "hidden";
  });
  return copy;
}

export function DiveStage({ stage, live, children }: Omit<ReturnType<typeof useDive>, "leave"> & { children: ReactNode }) {
  return (
    <div ref={stage} className="relative -mx-5 -mt-1 lg:-mx-10">
      <div ref={live} className="px-5 pt-1 lg:px-10">
        {children}
      </div>
    </div>
  );
}
