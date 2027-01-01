import { guardFinger } from "@/lib/finger-guard";

/**
 * Every button and link answers the finger the moment it lands, as in a native app: it sinks a
 * little and, where it has no fill of its own, lights up. One listener for the whole app.
 *
 * Checks are left out on purpose (`tapHaptic` marks them): they have an animation of their own.
 * So is anything that already answers the press by itself.
 */
const CONTROLS = "button, a[href], [role=button], [role=tab]";
const OWN_ANSWER =
  "[data-check], [role=switch], [role=checkbox], :disabled, [aria-disabled=true], .module-shortcut, .touch-none, .auth-submit, .auth-provider, [data-editing] *";

const PRESS_MS = 110;
const RELEASE_MS = 260;
/** A finger that is starting to scroll lights nothing up. */
const TOUCH_WAIT_MS = 45;
const MOVE_TOLERANCE_PX = 8;
/** Before the iPhone begins to select text (half a second). */
const HOLD_MS = 300;
const EASE_OUT = "cubic-bezier(.23,1,.32,1)";

/** About the same few pixels whatever the size, so a wide row does not seem to jump. */
export function pressedScale(size: number) {
  return Math.min(0.985, Math.max(0.9, 1 - 7 / Math.max(size, 1)));
}

function pressedLook(el: HTMLElement): Record<string, string> {
  const box = el.getBoundingClientRect();
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const look: Record<string, string> = {
    scale: still ? "1" : String(pressedScale(Math.max(box.width, box.height))),
  };
  const style = getComputedStyle(el);
  if (style.backgroundColor === "rgba(0, 0, 0, 0)" && style.backgroundImage === "none") {
    // A bare word has no shape to light up. Nothing with glass inside goes here: below full
    // opacity the browser drops its blur.
    const shaped = parseFloat(style.borderTopLeftRadius) > 0 || box.width > 200;
    if (shaped) look.backgroundColor = "color-mix(in oklab, var(--foreground) 11%, transparent)";
    else if (!el.querySelector("[data-glass-host]")) look.opacity = "0.55";
  }
  return look;
}

export function installPressFeedback() {
  const stop = new AbortController();
  let end: ((tapped: boolean) => void) | null = null;
  let moved = (_event: PointerEvent) => false;

  function press(event: PointerEvent) {
    end?.(false);
    if (!event.isPrimary || event.button !== 0) return;
    const el = (event.target as Element).closest?.<HTMLElement>(CONTROLS);
    if (!el) return;
    const touch = event.pointerType === "touch";
    // Holding still must not select what is written around the control either.
    // (The shortcuts of Hoje guard the finger themselves.)
    const guarded = touch && !el.matches(".module-shortcut");
    const hold = guarded ? window.setTimeout(() => guardFinger(el), HOLD_MS) : 0;
    const answers = !el.matches(OWN_ANSWER) && !/(^|\s)active:/.test(el.getAttribute("class") ?? "");

    let look: Record<string, string> | null = null;
    let down: Animation | null = null;
    let since = 0;
    const sink = () => {
      if (!answers || down || !el.isConnected) return;
      look = pressedLook(el);
      since = performance.now();
      down = el.animate(look, { duration: PRESS_MS, easing: EASE_OUT, fill: "forwards" });
    };
    const wait = touch ? window.setTimeout(sink, TOUCH_WAIT_MS) : 0;
    if (!touch) sink();

    end = (tapped) => {
      end = null;
      clearTimeout(wait);
      clearTimeout(hold);
      // A tap quicker than the wait is still seen.
      if (tapped) sink();
      if (!down || !look) return;
      const pressed = down;
      const from = look;
      window.setTimeout(
        () => {
          const own = getComputedStyle(el);
          pressed.cancel();
          const back = Object.fromEntries(
            Object.keys(from).map((key) => [
              key,
              [from[key]!, key === "scale" ? "1" : own.getPropertyValue(key === "opacity" ? key : "background-color")],
            ]),
          );
          el.animate(back, { duration: RELEASE_MS, easing: EASE_OUT });
        },
        Math.max(0, PRESS_MS - (performance.now() - since)),
      );
    };
    const x = event.clientX;
    const y = event.clientY;
    moved = (e) => Math.hypot(e.clientX - x, e.clientY - y) > MOVE_TOLERANCE_PX;
  }

  const on = { signal: stop.signal, capture: true, passive: true };
  document.addEventListener("pointerdown", press, on);
  document.addEventListener("pointermove", (e) => end && moved(e) && end(false), on);
  document.addEventListener("pointerup", () => end?.(true), on);
  document.addEventListener("pointercancel", () => end?.(false), on);
  return () => {
    end?.(false);
    stop.abort();
  };
}
