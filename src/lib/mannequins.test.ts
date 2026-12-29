import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MANNEQUINS, hasPicture, mannequinByName, mannequinOf, mannequinPath } from "./mannequins";
import { MUSCLE_GROUPS } from "./training";

describe("bonecos", () => {
  it("todo boneco tem vídeo, capa e um grupo que existe", () => {
    for (const { key, group } of MANNEQUINS) {
      expect(existsSync(`public/exercicios/${key}.mp4`), key).toBe(true);
      expect(existsSync(`public/exercicios/${key}.webp`), key).toBe(true);
      expect(MUSCLE_GROUPS).toContain(group);
    }
    expect(new Set(MANNEQUINS.map((m) => m.key)).size).toBe(MANNEQUINS.length);
  });
  it("cada nome do app leva ao próprio boneco", () => {
    for (const m of MANNEQUINS)
      for (const name of [m.name, ...m.aka]) expect(mannequinByName(name)?.key, name).toBe(m.key);
  });
  it.each([
    ["Supino Reto c/ barra", "supino_reto"],
    ["supino com halteres inclinado", "supino_inclinado"],
    ["Tríceps Corda", "triceps_corda"],
    ["Tríceps na polia com corda", "triceps_corda"],
    ["Puxada alta frente", "puxada_frente"],
    ["Puxada na frente", "puxada_frente"],
    ["Puxada alta na polia", "puxada_frente"],
    ["Rosca direta barra W", "rosca_direta"],
    ["Rosca martelo alternada", "rosca_martelo"],
    ["Flexão de pernas", "mesa_flexora"],
    ["Desenvolvimento sentado", "desenvolvimento"],
    ["Peck deck invertido", "crucifixo_inverso"],
    ["Elevação lateral no cabo", "elevacao_lateral"],
  ])("reconhece %s", (name, key) => {
    expect(mannequinByName(name)?.key).toBe(key);
  });
  it.each([
    "",
    "Bicicleta",
    "Supino declinado",
    "Rosca inversa",
    "Agachamento búlgaro",
    "Agachamento sumô",
    "Tríceps francês",
    "Corrida",
    "Panturrilha no leg press",
    "Panturrilha sentado",
    "Crucifixo inclinado",
    "Remada alta",
  ])("não inventa boneco para %s", (name) => expect(mannequinByName(name)).toBeUndefined());
  it("a escolha à mão vale mais que o nome, e a mídia antiga aparece só sem boneco", () => {
    expect(mannequinOf({ name: "Supino", media_path: mannequinPath("prancha") })?.key).toBe(
      "prancha",
    );
    expect(mannequinOf({ name: "Supino", media_path: mannequinPath("") })).toBeUndefined();
    expect(hasPicture({ name: "Supino", media_path: mannequinPath("") })).toBe(false);
    expect(mannequinOf({ name: "Supino", media_path: "u/exercises/a.mp4" })?.key).toBe(
      "supino_reto",
    );
    expect(hasPicture({ name: "Corrida", media_path: "u/exercises/a.mp4" })).toBe(true);
    expect(hasPicture({ name: "Corrida", media_path: null })).toBe(false);
  });
});
