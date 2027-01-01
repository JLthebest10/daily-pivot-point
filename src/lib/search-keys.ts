import type { KeyboardEvent } from "react";

/**
 * For a field that filters as the person types: the keyboard's key says "buscar" and puts the
 * keyboard away, showing the results, instead of submitting whatever form is around.
 */
export const searchKeys = {
  enterKeyHint: "search" as const,
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (matchMedia("(pointer: coarse)").matches) event.currentTarget.blur();
  },
};
