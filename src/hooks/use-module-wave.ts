import { useEffect, useRef, type RefObject } from "react";
import { useRouter } from "@tanstack/react-router";

import { stillCopy } from "@/lib/still-copy";
import { holdGlass } from "@/lib/still-glass";

const EASE = "cubic-bezier(.22,.8,.24,1)";
const STAGGER_MS = 30;
/** Blocks after this one arrive together, so a full screen is never slow to settle. */
const LAST_STEP = 10;

const moduleOf = (pathname: string) => `/${pathname.split("/")[1] ?? ""}`;

/**
 * Wave between modules: the old screen slides away while the blocks of the new one
 * follow each other in, from the side its tab is on. `order` lists the modules as the bar
 * shows them. Only transform and opacity move; the old screen is a still copy.
 */
export function useModuleWave(main: RefObject<HTMLElement | null>, order: string[]) {
  const router = useRouter();
  const orderRef = useRef(order);
  useEffect(() => {
    orderRef.current = order;
  });

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let left: { from: string; copy: HTMLElement; box: DOMRect } | null = null;
    let running: Animation[] = [];
    let layer: HTMLElement | null = null;
    let late: MutationObserver | null = null;
    let releases: (() => void)[] = [];
    // Safari already slides the page on a back swipe: do not animate it twice.
    let browserAnimated = false;

    const stop = () => {
      late?.disconnect();
      late = null;
      running.forEach((a) => a.cancel());
      running = [];
      layer?.remove();
      layer = null;
      releases.forEach((release) => release());
      releases = [];
      main.current?.classList.remove("module-moving");
    };
    const onPop = (event: PopStateEvent) => {
      browserAnimated = (event as PopStateEvent & { hasUAVisualTransition?: boolean }).hasUAVisualTransition === true;
    };
    window.addEventListener("popstate", onPop, true);

    const offLeave = router.subscribe("onBeforeLoad", ({ fromLocation, toLocation }) => {
      left = null;
      const skip = browserAnimated;
      browserAnimated = false;
      const page = main.current?.firstElementChild as HTMLElement | null;
      if (!page || !fromLocation || skip || reduced.matches) return;
      const from = moduleOf(fromLocation.pathname);
      if (from === moduleOf(toLocation.pathname)) return;
      stop();
      left = { from, copy: stillCopy(page), box: page.getBoundingClientRect() };
    });

    // Runs after the new screen is in place and its scroll restored, still before it is painted.
    const offEnter = router.subscribe("onRendered", ({ toLocation }) => {
      const leaving = left;
      left = null;
      const root = main.current;
      const page = root?.firstElementChild as HTMLElement | null;
      const to = moduleOf(toLocation.pathname);
      if (!leaving || !root || !page || leaving.from === to) return;
      stop();

      const rank = (path: string) => {
        const i = orderRef.current.indexOf(path);
        return i < 0 ? orderRef.current.length : i;
      };
      const side = rank(to) >= rank(leaving.from) ? 1 : -1;
      const travel = Math.min(page.clientWidth * 0.7, 320);

      layer = document.createElement("div");
      layer.className = "pointer-events-none fixed inset-0 overflow-hidden lg:left-60";
      // Below the header, which is back in place when the old screen was scrolled.
      layer.style.top = `${Math.max(0, root.getBoundingClientRect().top)}px`;
      root.append(layer);
      const { copy, box } = leaving;
      const area = layer.getBoundingClientRect();
      Object.assign(copy.style, {
        left: `${box.left - area.left}px`,
        top: `${box.top - area.top}px`,
        right: "auto",
        width: `${box.width}px`,
        margin: "0",
      });
      layer.append(copy);
      holdGlass([copy]);
      root.classList.add("module-moving");

      const out = copy.animate(
        [
          { transform: "none", opacity: 1 },
          { transform: `translateX(${-side * travel * 0.4}px)`, opacity: 0 },
        ],
        { duration: 240, easing: "ease-out", fill: "both" },
      );
      running = [out];
      const seen = new Set<HTMLElement>();
      const bringIn = () => {
        const fresh = blocksOnScreen(page).filter((el) => !seen.has(el) && ![...seen].some((s) => s.contains(el) || el.contains(s)));
        if (fresh.length > 0) releases.push(holdGlass(fresh));
        fresh.forEach((el, i) => {
          seen.add(el);
          running.push(
            el.animate(
              [
                { transform: `translateX(${side * travel}px)`, opacity: 0 },
                { transform: "none", opacity: 1 },
              ],
              { duration: 420, delay: Math.min(i, LAST_STEP) * STAGGER_MS, easing: EASE, fill: "backwards" },
            ),
          );
        });
      };
      bringIn();
      // Data that lands during the wave (first visit to a module) joins it instead of popping in.
      late = new MutationObserver(bringIn);
      late.observe(page, { childList: true, subtree: true });
      const settle = (count: number): Promise<void> =>
        Promise.all(running.map((a) => a.finished)).then(() => (running.length > count ? settle(running.length) : stop()));
      settle(running.length).catch(() => {});
    });

    return () => {
      window.removeEventListener("popstate", onPop, true);
      offLeave();
      offEnter();
      stop();
    };
  }, [main, router]);
}

/** The cards and rows in view, in reading order: tall wrappers are opened up, cards are kept whole. */
function blocksOnScreen(page: HTMLElement): HTMLElement[] {
  const found: HTMLElement[] = [];
  const visit = (el: HTMLElement, depth: number) => {
    const { top, bottom, height } = el.getBoundingClientRect();
    if (height === 0 || bottom < 0 || top > window.innerHeight) return;
    const wrapper =
      depth < 6 &&
      height > 160 &&
      /^(DIV|SECTION|UL|OL|ARTICLE|FORM)$/.test(el.tagName) &&
      el.childElementCount > 0 &&
      !el.matches(".glass-simulated, .surface-plain, [data-carousel]");
    if (!wrapper) found.push(el);
    else for (const child of el.children) if (child instanceof HTMLElement) visit(child, depth + 1);
  };
  for (const child of page.children) if (child instanceof HTMLElement) visit(child, 0);
  return found;
}
