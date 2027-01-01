import { guardFinger } from "@/lib/finger-guard";

/**
 * Holding a finger on a button or link must not select the text written around it, as a web page
 * would. Nothing is drawn: the person asked for no extra look on touch.
 */
const CONTROLS = "button, a[href], [role=button], [role=tab]";
/** Before the iPhone begins to select text (half a second). */
const HOLD_MS = 300;
const MOVE_TOLERANCE_PX = 8;

export function installHoldGuard() {
  const stop = new AbortController();
  let timer = 0;
  let from = { x: 0, y: 0 };
  const cancel = () => clearTimeout(timer);

  const on = { signal: stop.signal, capture: true, passive: true };
  document.addEventListener(
    "pointerdown",
    (event) => {
      cancel();
      if (!event.isPrimary || event.pointerType !== "touch") return;
      const el = (event.target as Element).closest?.<HTMLElement>(CONTROLS);
      // The shortcuts of Hoje guard the finger themselves.
      if (!el || el.matches(".module-shortcut")) return;
      from = { x: event.clientX, y: event.clientY };
      timer = window.setTimeout(() => guardFinger(el), HOLD_MS);
    },
    on,
  );
  document.addEventListener(
    "pointermove",
    (event) => {
      if (Math.hypot(event.clientX - from.x, event.clientY - from.y) > MOVE_TOLERANCE_PX) cancel();
    },
    on,
  );
  for (const type of ["pointerup", "pointercancel"] as const)
    document.addEventListener(type, cancel, on);
  return () => {
    cancel();
    stop.abort();
  };
}
