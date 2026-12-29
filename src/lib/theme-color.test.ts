import { describe, expect, it } from "vitest";
import { backgroundPalette, glassOpacityVariables, normalizeGlassOpacity } from "./theme-color";

describe("liquid glass adaptável", () => {
  it("preserva o fundo preto e usa texto claro e vidro translúcido", () => {
    const palette = backgroundPalette("#000000");
    expect(palette["--background"]).toBe("#000000");
    expect(palette["--foreground"]).toBe("oklch(0.96 0 0)");
    expect(palette["--card"]).toBe("var(--glass-tint)");
  });
  it("preserva o fundo amarelo e usa texto escuro e vidro translúcido", () => {
    const palette = backgroundPalette("#ffff00");
    expect(palette["--background"]).toBe("#ffff00");
    expect(palette["--foreground"]).toBe("oklch(0.22 0 0)");
    expect(palette["--card"]).toBe("var(--glass-tint)");
  });
  it("mantém os controles monocromáticos em fundos de ambas as luminosidades", () => {
    expect(backgroundPalette("#ffffff")["--primary"]).toBe("oklch(0.28 0 0)");
    expect(backgroundPalette("#000000")["--primary"]).toBe("oklch(0.9 0 0)");
  });
});

describe("opacidade do vidro escolhida pelo usuário", () => {
  it("permite tornar o vidro totalmente transparente sem alterar a opacidade do conteúdo", () => {
    expect(glassOpacityVariables(0)["--glass-opacity"]).toBe("0");
    expect(glassOpacityVariables(0)).not.toHaveProperty("opacity");
  });
  it("converte a porcentagem da barra para a transparência da superfície", () => {
    expect(glassOpacityVariables(35)["--glass-opacity"]).toBe("0.35");
    expect(glassOpacityVariables(100)["--glass-opacity"]).toBe("1");
  });
  it("limita o valor ao intervalo da barra e mantém um padrão mais transparente", () => {
    expect(normalizeGlassOpacity(-1)).toBe(0);
    expect(normalizeGlassOpacity(101)).toBe(100);
    expect(normalizeGlassOpacity(undefined)).toBe(12);
  });
});
