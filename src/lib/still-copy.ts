/** Still, inert copy of a view, to animate it out after the live one is gone. A carousel keeps only the cards on screen, laid out where they were. */
export function stillCopy(from: HTMLElement) {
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
