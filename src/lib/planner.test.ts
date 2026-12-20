import { describe, expect, it } from "vitest";
import { shouldOpenReminder } from "./planner";

describe("lembretes durante a edição", () => {
  const previous = { enabled: true, date: "2026-12-20", time: "09:00", title: "Consulta" };
  it("não repete o atalho ao salvar sem mudar os dados do lembrete", () => {
    expect(shouldOpenReminder(true, "2026-12-20", "09:00", "Consulta", previous)).toBe(false);
  });
  it("abre o atalho quando a data, a hora ou o título mudam", () => {
    expect(shouldOpenReminder(true, "2026-12-21", "09:00", "Consulta", previous)).toBe(true);
    expect(shouldOpenReminder(true, "2026-12-20", "10:00", "Consulta", previous)).toBe(true);
    expect(shouldOpenReminder(true, "2026-12-20", "09:00", "Dentista", previous)).toBe(true);
  });
  it("respeita a opção desligada e a ativação de um novo lembrete", () => {
    expect(shouldOpenReminder(false, "2026-12-20", "09:00", "Consulta", previous)).toBe(false);
    expect(shouldOpenReminder(true, "2026-12-20", "09:00", "Consulta")).toBe(true);
    expect(
      shouldOpenReminder(true, "2026-12-20", "09:00", "Consulta", { ...previous, enabled: false }),
    ).toBe(true);
  });
});
