import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { HOME_TEXTS, HOME_TEXT_IDS, homeLayoutVariables, normalizeHomeLayout, sameLayout, withPlace } from "./home-layout";

const styles = readFileSync("src/styles.css", "utf8");

describe("home layout", () => {
  it("keeps only the texts that differ from the app's own", () => {
    const bigger = withPlace({}, "date", { size: 20 });
    expect(bigger).toEqual({ date: { size: 20, x: 0, y: -7 } });
    expect(withPlace(bigger, "date", { size: 16 })).toEqual({});
  });

  it("ignores anything it does not know and holds values within limits", () => {
    expect(normalizeHomeLayout(null)).toEqual({});
    expect(normalizeHomeLayout({ other: { size: 20 }, tasks: "x", goals: { size: "20", x: NaN } })).toEqual({});
    expect(normalizeHomeLayout({ tasks: { size: 9999, x: -9999, y: 3.4 } })).toEqual({ tasks: { size: 39, x: -400, y: 3 } });
  });

  it("compares layouts whatever the order", () => {
    const a = withPlace(withPlace({}, "tasks", { size: 18 }), "date", { x: 4 });
    const b = withPlace(withPlace({}, "date", { x: 4 }), "tasks", { size: 18 });
    expect(sameLayout(a, b)).toBe(true);
    expect(sameLayout(a, {})).toBe(false);
  });

  it("turns sizes into scales, so larger screens keep their proportions", () => {
    expect(homeLayoutVariables({ goals: { size: 26, x: 1, y: -2 } })).toEqual({
      "--text-goals": "2",
      "--text-goals-x": "1px",
      "--text-goals-y": "-2px",
    });
  });

  it("has the same values as the stylesheet", () => {
    for (const id of HOME_TEXT_IDS) {
      const { size, y } = HOME_TEXTS[id];
      expect(styles).toContain(`[data-text="${id}"] { --size: ${size}px;`);
      expect(styles).toContain(`var(--text-${id}-y, ${y}px)`);
    }
  });
});
