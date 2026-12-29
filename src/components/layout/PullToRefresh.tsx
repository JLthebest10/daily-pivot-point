import { useEffect, useRef, type CSSProperties, type RefObject } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { refreshAll } from "@/lib/refresh";

/** The finger must clearly go down before the page follows it. */
const START_PX = 10;
/** Where the page rests while it refreshes, and how far it must be pulled for that. */
const REST_PX = 60;
const MAX_PX = 130;
/** Shorter than this, the spinner would only blink. */
const MIN_SPIN_MS = 700;
const BACK = "translate .38s cubic-bezier(.22,.8,.24,1)";

/** Things that use the finger themselves. */
const OWN_GESTURE = ".touch-none, input, textarea, select, [role=slider], [role=dialog], [data-editing]";

/**
 * Pull the page down to refresh it. The page follows the finger with direct style writes (no
 * React updates), and the listeners are passive, so ordinary scrolling is never held back.
 */
export function PullToRefresh({ moving }: { moving: RefObject<HTMLElement | null>[] }) {
  const qc = useQueryClient();
  const spinner = useRef<HTMLDivElement>(null);
  const parts = useRef(moving);
  useEffect(() => {
    parts.current = moving;
  });

  useEffect(() => {
    const wheel = spinner.current;
    const root = wheel?.parentElement;
    if (!wheel || !root) return;
    let from: { x: number; y: number } | null = null;
    let pulling = false;
    let busy = false;
    let pulled = 0;
    let frame = 0;
    let closing = 0;
    let gone = false;

    const place = (y: number, transition = "") => {
      for (const { current: el } of parts.current) {
        if (!el) continue;
        el.style.transition = transition;
        el.style.translate = y > 0 ? `0 ${y}px` : transition ? "0 0" : "";
      }
    };
    /** On its own layer, the page is moved by the graphics chip instead of being drawn again. */
    const lift = (on: boolean) => {
      for (const { current: el } of parts.current) if (el) el.style.willChange = on ? "translate" : "";
    };
    const close = () => {
      place(0, BACK);
      wheel.dataset.state = "closing";
      closing = window.setTimeout(() => {
        place(0);
        lift(false);
        delete wheel.dataset.state;
      }, 400);
    };
    const draw = () => {
      frame = 0;
      place(pulled);
      wheel.style.setProperty("--pull", String(Math.min(1, pulled / REST_PX)));
    };

    const onStart = (e: TouchEvent) => {
      from = null;
      const target = e.target as Element;
      if (busy || e.touches.length !== 1 || window.scrollY > 0 || target.closest?.(OWN_GESTURE)) return;
      // Inside a list that scrolls by itself, the finger is for that list.
      for (let el: Element | null = target; el && el !== root; el = el.parentElement) if (el.scrollTop > 0) return;
      from = { x: e.touches[0]!.clientX, y: e.touches[0]!.clientY };
    };
    const onMove = (e: TouchEvent) => {
      if (!from) return;
      if (e.touches.length !== 1) return onEnd();
      const dx = e.touches[0]!.clientX - from.x;
      const dy = e.touches[0]!.clientY - from.y;
      if (!pulling) {
        if (Math.abs(dx) > START_PX || dy < -START_PX || window.scrollY > 0) from = null;
        else if (dy > START_PX) {
          pulling = true;
          window.clearTimeout(closing);
          lift(true);
          wheel.dataset.state = "pulling";
        }
        if (!pulling) return;
      }
      // Gives less and less, as on iPhone.
      const way = window.scrollY > 0 ? 0 : Math.max(0, dy - START_PX);
      pulled = MAX_PX * (1 - Math.exp(-way / 170));
      frame ||= requestAnimationFrame(draw);
    };
    const onEnd = () => {
      from = null;
      if (!pulling) return;
      pulling = false;
      cancelAnimationFrame(frame);
      frame = 0;
      if (pulled >= REST_PX) void refresh();
      else close();
    };
    const refresh = async () => {
      busy = true;
      wheel.dataset.state = "busy";
      place(REST_PX, BACK);
      const [ok] = await Promise.all([refreshAll(qc), new Promise((r) => window.setTimeout(r, MIN_SPIN_MS))]);
      busy = false;
      if (gone) return;
      if (!ok) toast.error("Não foi possível atualizar. Verifique a internet e tente de novo.");
      close();
    };

    const passive = { passive: true };
    root.addEventListener("touchstart", onStart, passive);
    root.addEventListener("touchmove", onMove, passive);
    root.addEventListener("touchend", onEnd, passive);
    root.addEventListener("touchcancel", onEnd, passive);
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      window.clearTimeout(closing);
      place(0);
      lift(false);
      root.removeEventListener("touchstart", onStart);
      root.removeEventListener("touchmove", onMove);
      root.removeEventListener("touchend", onEnd);
      root.removeEventListener("touchcancel", onEnd);
    };
  }, [qc]);

  return (
    <div ref={spinner} className="pull-spinner" aria-hidden="true">
      <svg viewBox="0 0 28 28" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
        {Array.from({ length: 8 }, (_, i) => (
          <line key={i} x1="14" y1="3" x2="14" y2="8" transform={`rotate(${i * 45} 14 14)`} style={{ "--i": i } as CSSProperties} />
        ))}
      </svg>
    </div>
  );
}
