import { describe, expect, it } from "vitest";
import { backgroundFilter, backgroundOverlay, normalizeBackground, ORIGINAL_BACKGROUND } from "./background";

describe("personal backgrounds", () => {
  it("keeps the original thin grid as the default preset", () => {
    expect(normalizeBackground(null)).toEqual(ORIGINAL_BACKGROUND);
    expect(normalizeBackground({ kind: "image" })).toEqual(ORIGINAL_BACKGROUND);
  });
  it("bounds brightness, luminosity and background opacity independently", () => {
    expect(normalizeBackground({ brightness: 240, luminosity: -140, opacity: -1 })).toMatchObject({ brightness: 200, luminosity: -100, opacity: 0 });
    expect(normalizeBackground({ brightness: NaN, luminosity: 200, opacity: 110 })).toMatchObject({ brightness: 100, luminosity: 100, opacity: 100 });
  });
  it("changes brightness without changing background opacity", () => {
    expect(backgroundFilter({ ...ORIGINAL_BACKGROUND, brightness: 150, opacity: 30 })).toBe("brightness(1.5)");
  });
  it("darkens negative luminosity and lightens positive luminosity", () => {
    expect(backgroundOverlay({ ...ORIGINAL_BACKGROUND, luminosity: -40 })).toEqual({ color: "black", alpha: 0.4 });
    expect(backgroundOverlay({ ...ORIGINAL_BACKGROUND, luminosity: 25 })).toEqual({ color: "white", alpha: 0.25 });
    expect(backgroundOverlay(ORIGINAL_BACKGROUND).alpha).toBe(0);
  });
});
