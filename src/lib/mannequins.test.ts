import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  MANNEQUINS,
  hasPicture,
  mannequinByName,
  mannequinOf,
  mannequinPath,
  splitLibrary,
} from "./mannequins";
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
    ["Pulldown", "pulldown"],
    ["Pull down na polia", "pulldown"],
    ["Puxada alta na polia", "puxada_frente"],
    ["Rosca direta barra W", "rosca_direta"],
    ["Rosca martelo", "rosca_martelo"],
    ["Rosca martelo alternada", "rosca_martelo_alternada"],
    ["Rosca inversa", "rosca_inversa"],
    ["Bíceps no banco inclinado", "rosca_inclinada"],
    ["Scott na máquina", "scott_maquina"],
    ["Rosca Scott", "rosca_scott"],
    ["Supino vertical", "supino_vertical"],
    ["Supino inclinado com halteres", "supino_inclinado"],
    ["Tríceps testa na polia", "triceps_testa_polia"],
    ["Tríceps testa", "triceps_testa"],
    ["Tríceps francês na polia baixa com corda", "triceps_frances_corda"],
    ["T-bar", "remada_t"],
    ["Banco sóleo", "panturrilha_sentado"],
    ["Panturrilha no Smith com step", "panturrilha_smith"],
    ["Panturrilha em pé", "panturrilha"],
    ["Agachamento no Smith", "agachamento_smith"],
    ["Agachamento livre", "agachamento"],
    ["Hack", "hack"],
    ["Desenvolvimento na máquina", "desenvolvimento_maquina"],
    ["Búlgaro", "bulgaro"],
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
    "Agachamento sumô",
    "Tríceps francês",
    "Corrida",
    "Panturrilha no leg press",
    "Crucifixo inclinado",
    "Remada alta",
    "Pulldown unilateral",
    "Bíceps Inverso na polia",
    "bíceps no cross",
    "Remada baixa - Unilateral",
    "Supino inclinado na máquina",
    "Panturrilha no hack",
    "Bíceps martelo com corda",
    "Puxada alta - Unilateral",
  ])("não inventa boneco para %s", (name) => expect(mannequinByName(name)).toBeUndefined());
  it("os do app ficam sempre todos na lista; os da pessoa, à parte", () => {
    const lib = [
      "Bíceps na polia",
      "Remada Curvada",
      "Puxada na frente",
      "Supino",
      "Supino reto",
    ].map((name) => ({ name, media_path: null }));
    lib.push({ name: "Meu supino", media_path: mannequinPath("supino_reto") as never });
    const { ready, own } = splitLibrary(lib);
    expect(ready.map((r) => r.mannequin)).toEqual(MANNEQUINS);
    const saved = (key: string) => ready.find((r) => r.mannequin.key === key)!.saved?.name;
    expect(saved("remada_curvada")).toBe("Remada Curvada");
    expect(saved("puxada_frente")).toBe("Puxada na frente");
    expect(saved("supino_reto")).toBe("Supino reto");
    expect(saved("prancha")).toBeUndefined();
    expect(own.map((l) => l.name)).toEqual(["Bíceps na polia", "Supino", "Meu supino"]);
  });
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
