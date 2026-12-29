import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";

/**
 * Bottom bar with a cradle: the chosen icon floats in a ball that dips, runs and rises
 * at the next tab, with the curve of the bar following it. Positions come from CSS alone
 * (`--active`, `--tabs`), so nothing is measured and only transforms move.
 */
export function CradleBar({ active, tabs, children }: { active: number; tabs: number; children: ReactNode }) {
  const ball = useRef<HTMLSpanElement>(null);
  const shown = useRef(active);

  useLayoutEffect(() => {
    if (shown.current === active) return;
    shown.current = active;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = ball.current;
    el?.getAnimations().forEach((a) => a.cancel());
    el?.animate(
      [
        { transform: "none", easing: "ease-in" },
        { transform: "translateY(46px) scale(.72)", offset: 0.42, easing: "cubic-bezier(.22,.8,.24,1)" },
        { transform: "none" },
      ],
      { duration: 500 },
    );
  }, [active]);

  return (
    <nav
      aria-label="Abas principais"
      className="cradle-bar fixed inset-x-0 bottom-0 z-30 lg:hidden"
      style={{ "--active": active, "--tabs": tabs } as CSSProperties}
    >
      <div aria-hidden className="cradle-shape">
        <svg className="cradle-moving" width="100%" height="100%">
          <svg x="50%" overflow="visible">
            <path className="cradle-fill" d={`${CURVE}V200H-2000Z`} />
            <path className="cradle-edge" d={CURVE} />
          </svg>
        </svg>
      </div>
      <div aria-hidden className="cradle-ball cradle-moving">
        <span ref={ball} />
      </div>
      <div className="cradle-tabs">{children}</div>
    </nav>
  );
}

/** Top edge of the bar, with the dip centred on x = 0. */
const CURVE = "M-2000 1H-48C-30 1-32 35 0 35C32 35 30 1 48 1H2000";
