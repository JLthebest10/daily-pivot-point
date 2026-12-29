/**
 * For a press-and-hold that changes the screen: the finger is still down when the new screen
 * arrives, and the phone would take it as a press on whatever is now under it (selecting text,
 * lifting a picture). Until the finger is lifted, nothing on the screen can be touched or selected.
 */
const CLASS = "finger-down";
/** The phone may still answer the touch just after it ends. */
const AFTER_MS = 80;

/** Call when the press starts, on the pressed element. `cover` when the screen is about to change. */
export function guardFinger(pressed: HTMLElement) {
  const root = document.documentElement;
  const stop = new AbortController();
  let shield: HTMLElement | null = null;
  root.classList.add(CLASS);

  const lift = () => {
    if (stop.signal.aborted) return;
    stop.abort();
    const end = () => {
      shield?.remove();
      root.classList.remove(CLASS);
    };
    if (!shield) return end();
    getSelection()?.removeAllRanges();
    window.setTimeout(end, AFTER_MS);
  };
  const block = (event: Event) => {
    if (shield && event.cancelable) event.preventDefault();
  };

  const on = { signal: stop.signal, capture: true };
  // Once its element leaves the page, a touch is only reported to that element.
  for (const type of ["touchend", "touchcancel"]) {
    pressed.addEventListener(type, lift, on);
    window.addEventListener(type, lift, on);
  }
  pressed.addEventListener("touchmove", block, { ...on, passive: false });
  // The browser cancels the pointer when the element goes away, with the finger still down: only
  // a mouse is over when its pointer is.
  window.addEventListener("pointerup", (event) => event.pointerType === "mouse" && lift(), on);
  // Never stuck: a new press, or leaving the app, means the first one is over.
  window.addEventListener("pointerdown", lift, on);
  document.addEventListener("visibilitychange", lift, on);
  for (const type of ["selectstart", "dragstart", "contextmenu"])
    document.addEventListener(type, block, on);

  return {
    lift,
    cover() {
      if (stop.signal.aborted || shield) return;
      getSelection()?.removeAllRanges();
      shield = document.createElement("div");
      shield.className = "finger-shield";
      shield.setAttribute("aria-hidden", "true");
      document.body.append(shield);
    },
  };
}
