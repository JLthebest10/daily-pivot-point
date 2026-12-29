import { useEffect, useRef, type RefObject } from "react";
import { useRouter } from "@tanstack/react-router";

import { takeDoorway } from "@/lib/module-doorway";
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
 * Opened from a shortcut (`openThrough`), the new screen comes out of it instead: the old one
 * is passed through, the shortcut's name flies into the title and the blocks ripple outwards.
 */
export function useModuleWave(main: RefObject<HTMLElement | null>, order: string[]) {
  const router = useRouter();
  const orderRef = useRef(order);
  useEffect(() => {
    orderRef.current = order;
  });

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let left: { from: string; copy: HTMLElement; box: DOMRect; door: Door | null } | null = null;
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
      const shortcut = takeDoorway(toLocation.pathname);
      const skip = browserAnimated;
      browserAnimated = false;
      const page = main.current?.firstElementChild as HTMLElement | null;
      if (!page || !fromLocation || skip || reduced.matches) return;
      const from = moduleOf(fromLocation.pathname);
      if (from === moduleOf(toLocation.pathname)) return;
      stop();
      const door = shortcut && doorOf(shortcut);
      const copy = stillCopy(page);
      // Its name leaves on its own.
      if (door) copy.querySelector<HTMLElement>("[data-holding] [data-text=labels]")?.style.setProperty("visibility", "hidden");
      left = { from, copy, box: page.getBoundingClientRect(), door };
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
      const { copy, box, door } = leaving;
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

      if (door) {
        copy.style.transformOrigin = `${door.x - box.left}px ${door.y - box.top}px`;
        running = [
          copy.animate([{ transform: "none" }, { transform: "scale(1.22)" }], { duration: 340, easing: "cubic-bezier(.3,0,.4,1)", fill: "both" }),
          copy.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 210, easing: "ease-out", fill: "both" }),
        ];
      } else {
        running = [
          copy.animate(
            [
              { transform: "none", opacity: 1 },
              { transform: `translateX(${-side * travel * 0.4}px)`, opacity: 0 },
            ],
            { duration: 240, easing: "ease-out", fill: "both" },
          ),
        ];
      }
      const title = door && page.querySelector<HTMLElement>("h1");
      const seen = new Set<HTMLElement>();
      const bringIn = () => {
        const fresh = blocksOnScreen(page).filter((el) => !seen.has(el) && ![...seen].some((s) => s.contains(el) || el.contains(s)));
        if (fresh.length > 0) releases.push(holdGlass(fresh));
        const boxes = door ? fresh.map((el) => el.getBoundingClientRect()) : [];
        fresh.forEach((el, i) => {
          seen.add(el);
          if (door) {
            running.push(...emerge(el, boxes[i]!, door, !!title && el.contains(title)));
            return;
          }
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
      // Measured before the blocks start to move.
      const flight = title && flyName(door, title, layer);
      bringIn();
      if (flight) {
        running.push(...flight.moves);
        releases.push(flight.land);
      }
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

type Door = { x: number; y: number; name: { picture: HTMLElement; box: DOMRect; text: string } | null };

/** The text alone, as it is on screen, free of the rules of the place it came from. */
function textPicture(el: HTMLElement) {
  const style = getComputedStyle(el);
  const picture = document.createElement("span");
  picture.textContent = el.textContent;
  const { fontFamily, fontSize, fontWeight, letterSpacing, lineHeight, color } = style;
  Object.assign(picture.style, { fontFamily, fontSize, fontWeight, letterSpacing, lineHeight, color });
  Object.assign(picture.style, { position: "absolute", left: "0", top: "0", whiteSpace: "nowrap", transformOrigin: "0 0" });
  return picture;
}

function doorOf(shortcut: HTMLElement): Door {
  const { left, top, width, height } = shortcut.getBoundingClientRect();
  const label = shortcut.querySelector<HTMLElement>("[data-text=labels]");
  return {
    x: left + width / 2,
    y: top + height / 2,
    name: label && { picture: textPicture(label), box: label.getBoundingClientRect(), text: label.textContent ?? "" },
  };
}

/** A block grows out of the shortcut: the further from it, the later. What is around the title waits for it to land. */
function emerge(el: HTMLElement, box: DOMRect, door: Door, aroundTitle: boolean): Animation[] {
  const dx = door.x - (box.left + box.width / 2);
  const dy = door.y - (box.top + box.height / 2);
  const timing = { delay: aroundTitle ? 270 : 80 + Math.min(Math.hypot(dx, dy) * 0.28, 170), fill: "backwards" } as const;
  return [
    el.animate([{ transform: `translate(${dx * 0.22}px, ${dy * 0.22}px) scale(.8)` }, { transform: "none" }], { ...timing, duration: 480, easing: EASE }),
    el.animate([{ opacity: 0 }, { opacity: 1 }], { ...timing, duration: 260, easing: "ease-out" }),
  ];
}

/** The shortcut's name becomes the title: two pictures of the text, small and large, that swap on the way. */
function flyName(door: Door, title: HTMLElement, layer: HTMLElement) {
  if (!door.name || title.textContent?.trim() !== door.name.text.trim()) return null;
  const from = door.name.box;
  const range = document.createRange();
  range.selectNodeContents(title);
  const to = range.getBoundingClientRect();
  if (!to.width || !from.width) return null;
  const area = layer.getBoundingClientRect();
  const seat = (box: DOMRect) => ({ x: box.left - area.left, y: box.top + box.height / 2 - area.top });
  const a = seat(from);
  const b = seat(to);
  // Across and up on separate elements with separate curves: the path bends.
  const across = document.createElement("div");
  const up = document.createElement("div");
  Object.assign(across.style, { position: "absolute", left: "0", top: "0" });
  across.append(up);
  const timing = { duration: 460, fill: "both" } as const;
  const moves = [
    across.animate([{ transform: `translateX(${a.x}px)` }, { transform: `translateX(${b.x}px)` }], { ...timing, easing: "cubic-bezier(.5,0,.15,1)" }),
    up.animate([{ transform: `translateY(${a.y}px)` }, { transform: `translateY(${b.y}px)` }], { ...timing, easing: "cubic-bezier(.3,0,.15,1)" }),
  ];
  const large = textPicture(title);
  const pair = [
    { picture: door.name.picture, own: from, fade: [1, 0, 0] },
    { picture: large, own: to, fade: [0, 1, 1] },
  ];
  for (const { picture, own, fade } of pair) {
    up.append(picture);
    const at = (box: DOMRect) => {
      const scale = box.width / own.width;
      return `translateY(${(-own.height / 2) * scale}px) scale(${scale})`;
    };
    moves.push(
      picture.animate([{ transform: at(from) }, { transform: at(to) }], { ...timing, easing: "cubic-bezier(.4,0,.15,1)" }),
      picture.animate(fade.map((opacity, i) => ({ opacity, offset: [0, 0.5, 1][i]! })), { ...timing, easing: "linear" }),
    );
  }
  layer.append(across);
  title.style.visibility = "hidden";
  return { moves, land: () => title.style.removeProperty("visibility") };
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
