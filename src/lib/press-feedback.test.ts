import { describe, expect, it } from "vitest";

import { pressedScale } from "./press-feedback";

describe("pressedScale", () => {
  it("shrinks small and wide controls by about the same few pixels", () => {
    expect(pressedScale(40)).toBe(0.9);
    expect(pressedScale(100)).toBeCloseTo(0.93);
    expect(pressedScale(350)).toBeCloseTo(0.98);
    expect(pressedScale(2000)).toBe(0.985);
    expect(pressedScale(0)).toBe(0.9);
  });
});
