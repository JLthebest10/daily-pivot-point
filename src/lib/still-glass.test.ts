import { expect, it } from "vitest";

import { splitLayers } from "./still-glass";

it("splits background layers only at top-level commas", () => {
  expect(splitLayers('linear-gradient(rgb(0, 0, 0), color-mix(in srgb, red 5%, blue)), url("data:image/png;base64,a(b,c")')).toEqual([
    "linear-gradient(rgb(0, 0, 0), color-mix(in srgb, red 5%, blue))",
    'url("data:image/png;base64,a(b,c")',
  ]);
  expect(splitLayers("auto")).toEqual(["auto"]);
});
