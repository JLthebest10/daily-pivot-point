/**
 * The shortcut a module is being opened from. Set just before navigating; the transition between
 * modules (`useModuleWave`) takes it once and opens the screen out of that spot instead of sideways.
 */
let doorway: { el: HTMLElement; to: string } | null = null;

export function openThrough(el: HTMLElement, to: string) {
  doorway = { el, to };
}

/** The shortcut, when this navigation is the one it asked for. Always forgets it. */
export function takeDoorway(to: string): HTMLElement | null {
  const found = doorway;
  doorway = null;
  return found && found.to === to && found.el.isConnected ? found.el : null;
}
