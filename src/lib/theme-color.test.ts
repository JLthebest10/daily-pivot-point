import { describe, expect, it } from "vitest";
import { backgroundPalette } from "./theme-color";

describe("liquid glass adaptável", () => {
  it("preserva o fundo preto e usa texto claro e vidro translúcido", () => {
    const palette = backgroundPalette("#000000");
    expect(palette["--background"]).toBe("#000000");
    expect(palette["--foreground"]).toBe("oklch(0.96 0 0)");
    expect(palette["--card"]).toBe("oklch(1 0 0 / 6%)");
  });
  it("preserva o fundo amarelo e usa texto escuro e vidro translúcido", () => {
    const palette = backgroundPalette("#ffff00");
    expect(palette["--background"]).toBe("#ffff00");
    expect(palette["--foreground"]).toBe("oklch(0.22 0 0)");
    expect(palette["--card"]).toBe("oklch(1 0 0 / 54%)");
  });
  it("mantém os controles monocromáticos em fundos de ambas as luminosidades", () => {
    expect(backgroundPalette("#ffffff")["--primary"]).toBe("oklch(0.28 0 0)");
    expect(backgroundPalette("#000000")["--primary"]).toBe("oklch(0.9 0 0)");
  });
});