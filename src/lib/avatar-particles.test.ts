import { describe, expect, it } from "vitest";

import { AVATAR_LIMITS, DEFAULT_AVATAR, cropOf, normalizeAvatar, tonesOf } from "./avatar-particles";

describe("normalizeAvatar", () => {
  it("means nothing chosen yet when there is no known style", () => {
    for (const value of [null, undefined, "solta", {}, { style: "outro", size: 90 }]) expect(normalizeAvatar(value)).toBeNull();
  });
  it("keeps valid choices and repairs the rest", () => {
    const saved = { ...DEFAULT_AVATAR, style: "poeira", size: 900, zoom: 0, amount: 20, dot: "x", light: NaN };
    expect(normalizeAvatar(saved)).toEqual({ ...DEFAULT_AVATAR, style: "poeira", size: AVATAR_LIMITS.size[1], zoom: 1, amount: 20 });
  });
});

describe("cropOf", () => {
  it("never leaves the photo", () => {
    for (const [x, y] of [[0, 0], [1, 1], [0.5, 0]] as const) {
      const [left, top, side] = cropOf({ x, y, zoom: 2 }, 400, 900);
      expect(side).toBe(200);
      expect(left).toBeGreaterThanOrEqual(0);
      expect(top).toBeGreaterThanOrEqual(0);
      expect(left + side).toBeLessThanOrEqual(400);
      expect(top + side).toBeLessThanOrEqual(900);
    }
  });
});

describe("tonesOf", () => {
  it("stays within range even for a photo of a single colour", () => {
    for (const shade of [0, 128, 255]) {
      const { tone, spare, grey } = tonesOf(new Uint8ClampedArray(224 * 224 * 4).fill(shade));
      for (const values of [tone, spare, grey])
        expect(values.every((v) => v >= 0 && v <= 1)).toBe(true);
    }
  });
});
