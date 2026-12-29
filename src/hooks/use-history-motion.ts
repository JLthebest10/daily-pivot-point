import { useEffect, type RefObject } from "react";
import { useRouter } from "@tanstack/react-router";

import { stillCopy } from "@/lib/still-copy";
import { holdGlass } from "@/lib/still-glass";

const EASE = "cubic-bezier(.22,.8,.24,1)";
const FLIGHT_MS = 560;
const FLIGHT_EASE = "cubic-bezier(.45,0,.15,1)";

const HOME = "[data-ring-home]";
const TODAY = "[data-ring-today]";
const VIEW = ":scope > [data-testid]:not([hidden])";

type Leaving = {
  copy: HTMLElement;
  box: DOMRect;
  ring: { copy: HTMLElement; box: DOMRect } | null;
};

const hasHistory = (search: unknown) => (search as { history?: boolean }).history === true;

function pictureOf(ring: HTMLElement) {
  const copy = ring.cloneNode(true) as HTMLElement;
  const { width, height } = ring.getBoundingClientRect();
  Object.assign(copy.style, {
    position: "absolute",
    left: "0",
    top: "0",
    width: `${width}px`,
    height: `${height}px`,
    maxWidth: "none",
  });
  copy.style.transformOrigin = "0 0";
  return copy;
}

/**
 * Today ⇄ productivity history: the big ring flies into today's place in the month, and back.
 * The screen that leaves is a still copy, the ring in flight is a pair of pictures (big and
 * small) that swap on the way, and only transform and opacity move.
 */
export function useHistoryMotion(stage: RefObject<HTMLElement | null>) {
  const router = useRouter();

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let left: Leaving | null = null;
    let undo: (() => void) | null = null;
    // Safari already slides the page on a back swipe: do not animate it twice.
    let browserAnimated = false;

    const stop = () => {
      undo?.();
      undo = null;
    };
    const onPop = (event: PopStateEvent) => {
      browserAnimated =
        (event as PopStateEvent & { hasUAVisualTransition?: boolean }).hasUAVisualTransition ===
        true;
    };
    window.addEventListener("popstate", onPop, true);

    const offLeave = router.subscribe("onBeforeLoad", ({ fromLocation, toLocation }) => {
      left = null;
      const skip = browserAnimated;
      browserAnimated = false;
      if (!fromLocation) return;
      stop();
      const view = stage.current?.querySelector<HTMLElement>(VIEW);
      if (!view || skip || reduced.matches || fromLocation.pathname !== toLocation.pathname) return;
      if (hasHistory(fromLocation.search) === hasHistory(toLocation.search)) return;
      const ring = view.querySelector<HTMLElement>(`${HOME}, ${TODAY}`);
      const copy = stillCopy(view);
      // The ring leaves on its own.
      copy
        .querySelector<HTMLElement>(`${HOME}, ${TODAY}`)
        ?.style.setProperty("visibility", "hidden");
      left = {
        copy,
        box: view.getBoundingClientRect(),
        ring: ring && { copy: pictureOf(ring), box: ring.getBoundingClientRect() },
      };
    });

    // Runs with the new view in place and its scroll restored, still before it is painted.
    const offEnter = router.subscribe("onRendered", () => {
      const leaving = left;
      left = null;
      const box = stage.current;
      const view = box?.querySelector<HTMLElement>(VIEW);
      const main = box?.closest("main");
      if (!leaving || !box || !view || !main) return;

      const layer = document.createElement("div");
      layer.className = "pointer-events-none fixed inset-0 overflow-hidden lg:left-60";
      // Below the header, which is back in place when the old view was scrolled.
      layer.style.top = `${Math.max(0, main.getBoundingClientRect().top)}px`;
      box.append(layer);
      const area = layer.getBoundingClientRect();
      Object.assign(leaving.copy.style, {
        left: `${leaving.box.left - area.left}px`,
        top: `${leaving.box.top - area.top}px`,
        right: "auto",
        width: `${leaving.box.width}px`,
      });
      layer.append(leaving.copy);

      const ring = view.querySelector<HTMLElement>(`${HOME}, ${TODAY}`);
      const to = ring?.getBoundingClientRect();
      const from = leaving.ring?.box;
      const stageBox = box.getBoundingClientRect();
      const flies = ring && to && from && leaving.ring && to.width > 0 && from.bottom > 0;
      const blocks = blocksOf(view);
      const days = Array.from(view.querySelectorAll<HTMLElement>("[data-ring-day]"));
      const dayBoxes = days.map((day) => day.getBoundingClientRect());
      const release = holdGlass([leaving.copy, view]);

      const running: Animation[] = [];
      const run = (el: HTMLElement, frames: Keyframe[], options: KeyframeAnimationOptions) =>
        running.push(el.animate(frames, { fill: "both", easing: EASE, ...options }));

      const opening = view.dataset.testid === "today-history";
      // On the way back the ring crosses the card: let it pass before the texts arrive.
      const wait = opening ? 70 : 190;
      run(leaving.copy, [{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: "ease-out" });
      blocks.forEach((el, i) =>
        run(
          el,
          [
            { transform: "translateY(26px)", opacity: 0 },
            { transform: "none", opacity: 1 },
          ],
          { duration: 460, delay: wait + Math.min(i, 8) * 40 },
        ),
      );

      let flight: HTMLElement | null = null;
      if (flies) {
        const seat = { x: to.left - stageBox.left, y: to.top - stageBox.top };
        const start = { x: from.left - stageBox.left, y: from.top - stageBox.top };
        // Across and down on separate elements with separate curves: the path bends.
        flight = document.createElement("div");
        flight.setAttribute("aria-hidden", "true");
        flight.className = "pointer-events-none absolute left-0 top-0 z-10";
        const fall = document.createElement("div");
        flight.append(fall);
        box.append(flight);
        run(
          flight,
          [{ transform: `translateX(${start.x}px)` }, { transform: `translateX(${seat.x}px)` }],
          {
            duration: FLIGHT_MS,
            easing: opening ? "cubic-bezier(.6,0,.3,1)" : "cubic-bezier(.3,0,.2,1)",
          },
        );
        run(
          fall,
          [{ transform: `translateY(${start.y}px)` }, { transform: `translateY(${seat.y}px)` }],
          {
            duration: FLIGHT_MS,
            easing: opening ? "cubic-bezier(.35,0,.15,1)" : "cubic-bezier(.5,0,.15,1)",
          },
        );
        const pair = [
          {
            picture: leaving.ring!.copy,
            own: from.width,
            fade: opening ? [1, 1, 0, 0] : [1, 0, 0, 0],
          },
          { picture: pictureOf(ring), own: to.width, fade: opening ? [0, 0, 1, 1] : [0, 1, 1, 1] },
        ];
        for (const { picture, own, fade } of pair) {
          fall.append(picture);
          run(
            picture,
            [
              { transform: `scale(${from.width / own})` },
              { transform: `scale(${to.width / own})` },
            ],
            {
              duration: FLIGHT_MS,
              easing: FLIGHT_EASE,
            },
          );
          run(
            picture,
            fade.map((opacity, i) => ({ opacity, offset: [0, 0.38, 0.72, 1][i]! })),
            {
              duration: FLIGHT_MS,
              easing: "linear",
            },
          );
        }
        ring.style.visibility = "hidden";
        // The month opens around today, like a ripple.
        days.forEach((day, i) => {
          const at = dayBoxes[i]!;
          if (at.bottom < 0 || at.top > window.innerHeight || day.contains(ring)) return;
          const far = Math.hypot(at.left - to.left, at.top - to.top);
          run(
            day,
            [
              { transform: "scale(.6)", opacity: 0 },
              { transform: "none", opacity: 1 },
            ],
            { duration: 360, delay: 150 + Math.min(far * 0.55, 240) },
          );
        });
      }

      const finish = () => {
        running.forEach((a) => a.cancel());
        if (ring) ring.style.visibility = "";
        flight?.remove();
        layer.remove();
        release();
      };
      undo = finish;
      Promise.all(running.map((a) => a.finished))
        .then(() => undo === finish && stop())
        .catch(() => {});
    });

    return () => {
      window.removeEventListener("popstate", onPop, true);
      offLeave();
      offEnter();
      stop();
    };
  }, [router, stage]);
}

/** What arrives one after the other: the view's own children, grids of cards opened up, only those on screen. */
function blocksOf(view: HTMLElement): HTMLElement[] {
  const found: HTMLElement[] = [];
  for (const child of view.children) {
    if (!(child instanceof HTMLElement)) continue;
    const { top, bottom, height } = child.getBoundingClientRect();
    if (height > 0 && bottom > 0 && top < window.innerHeight) found.push(child);
  }
  return found;
}
