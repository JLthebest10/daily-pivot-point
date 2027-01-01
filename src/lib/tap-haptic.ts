/**
 * A light tick on the phone at the very tap that ticks a check. Used as the `ref` of the button.
 *
 * Android has a command for it. The iPhone has none, and only gives the tick of its own native
 * switch, and only to a real finger (since iOS 26.5 a click made by code is silent). So there a
 * see-through label covers the button: the tap still reaches the button, and the label passes it
 * on to a hidden switch. The switch itself is never under the finger, so scrolling is unaffected.
 */
const TICK_MS = 14;

export function tapHaptic(button: HTMLElement | null) {
  if (!button) return;
  // Checks have their own animation: the press feedback of the other buttons skips them.
  button.dataset.check = "";

  if (typeof navigator.vibrate === "function") {
    const tick = () => void navigator.vibrate(TICK_MS);
    button.addEventListener("click", tick);
    return () => button.removeEventListener("click", tick);
  }

  if (!navigator.maxTouchPoints || !("switch" in HTMLInputElement.prototype)) return;
  const label = document.createElement("label");
  label.className = "tap-haptic";
  label.setAttribute("aria-hidden", "true");
  const native = document.createElement("input");
  native.type = "checkbox";
  native.tabIndex = -1;
  native.setAttribute("switch", "");
  // The label's own click already reached the button: this second one would undo the check.
  const stop = (event: Event) => event.stopPropagation();
  for (const type of ["click", "input", "change"]) native.addEventListener(type, stop);
  label.append(native);
  button.append(label);
  return () => label.remove();
}
