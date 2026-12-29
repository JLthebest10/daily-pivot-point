import { useSyncExternalStore } from "react";

function subscribe(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributeFilter: ["data-ground"] });
  return () => observer.disconnect();
}

/** Whether the ground really on screen is dark, for drawings that cannot follow CSS. */
export function useDarkGround() {
  return useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.ground !== "light",
    () => true,
  );
}
