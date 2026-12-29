import { describe, expect, it } from "vitest";
import type { LibraryExercise, Session, SetLog } from "./training";
import {
  exerciseSeconds,
  frequencyText,
  markSecond,
  nextWorkout,
  pastSeconds,
  planWorkouts,
  progress,
  progressText,
  summaryIsDue,
  timesThisWeek,
  workoutLabel,
  type Plan,
  type PlanWorkout,
} from "./training-plans";

const plan = (p: Partial<Plan> = {}): Plan => ({
  id: "p1",
  name: "Hipertrofia",
  level: 1,
  kind: "week",
  active: true,
  created_at: "",
  ...p,
});
const w = (id: string, weekdays: number[], p: Partial<PlanWorkout> = {}): PlanWorkout => ({
  id,
  name: id,
  focus: null,
  weekdays,
  plan_id: "p1",
  order_index: 0,
  archived: false,
  ...p,
});
const session = (id: string, workout_id: string, date: string): Session => ({
  id,
  workout_id,
  date,
  started_at: `${date}T10:00:00Z`,
  finished_at: `${date}T11:00:00Z`,
  duration_min: 60,
  created_at: "",
});
const set = (
  session_id: string,
  library_id: string,
  weight: number,
  p: Partial<SetLog> = {},
): SetLog => ({
  id: Math.random().toString(),
  session_id,
  exercise_id: library_id,
  library_id,
  set_number: 1,
  weight,
  reps: 10,
  done: true,
  date: "",
  created_at: "",
  ...p,
});
const lib = (id: string, name: string) => ({ id, name }) as LibraryExercise;
const tuesday = new Date(2026, 11, 29, 9);

describe("fichas", () => {
  it("resume a frequência", () => {
    expect(
      frequencyText(
        plan(),
        [1, 2, 3, 4, 5].map((d) => w(`t${d}`, [d])),
      ),
    ).toBe("5x por semana · segunda a sexta");
    expect(frequencyText(plan(), [w("a", [1, 4]), w("b", [0])])).toBe(
      "3x por semana · seg, qui e dom",
    );
    expect(frequencyText(plan({ kind: "number" }), [w("a", []), w("b", [])])).toBe(
      "2 treinos, um depois do outro",
    );
  });
  it("ordena pela semana, esconde arquivados e acolhe treinos sem ficha na que está em uso", () => {
    const plans = [plan(), plan({ id: "p2", active: false })];
    const all = [
      w("dom", [0]),
      w("sem", [], { plan_id: null }),
      w("seg", [1]),
      w("fora", [2], { archived: true }),
      w("outra", [3], { plan_id: "p2" }),
    ];
    expect(planWorkouts(plans[0]!, plans, all).map((x) => x.id)).toEqual(["seg", "dom", "sem"]);
    expect(workoutLabel(plans[0]!, all, all[1]!)).toBe("Sem dia definido");
  });
  it("conta a semana de segunda a domingo", () => {
    const s = [session("1", "a", "2026-12-27"), session("2", "a", "2026-12-28")];
    expect(timesThisWeek(w("a", [1]), s, tuesday)).toBe(1);
    expect(timesThisWeek(w("a", [1]), s.slice(0, 1), new Date(2026, 11, 27, 9))).toBe(1);
  });
  it("aponta o treino da vez", () => {
    expect(nextWorkout(plan(), [w("seg", [1]), w("qui", [4])], [], tuesday)?.id).toBe("qui");
    const list = [w("a", []), w("b", [])];
    expect(nextWorkout(plan({ kind: "number" }), list, [session("1", "b", "2026-12-01")])?.id).toBe(
      "a",
    );
    expect(nextWorkout(plan({ kind: "number" }), list, [])?.id).toBe("a");
  });
});

describe("tempo de cada exercício", () => {
  it("soma até a última série e não conta duas vezes exercícios alternados", () => {
    const t = exerciseSeconds([
      { exercise: "supino", sec: 60 },
      { exercise: "supino", sec: 180 },
      { exercise: "remada", sec: 240 },
      { exercise: "supino", sec: 300 },
      { exercise: "remada", sec: 400 },
      { exercise: "rosca", sec: null },
    ]);
    expect(Object.fromEntries(t)).toEqual({ supino: 240, remada: 160 });
  });
  it("série remarcada guarda o instante de antes só se já houve outra depois", () => {
    expect(markSecond(60, [180], 500)).toBe(60);
    expect(markSecond(180, [60], 500)).toBe(500);
    expect(markSecond(null, [60], 500)).toBe(500);
  });
  it("lê o tempo das sessões anteriores", () => {
    const sets = [
      set("1", "a", 10, { done_sec: 100 }),
      set("1", "b", 10, { done_sec: 250 }),
      set("2", "b", 10),
    ];
    expect([...pastSeconds(sets, (s) => s.library_id === "b")]).toEqual([["1", 150]]);
  });
});

describe("evolução", () => {
  const sessions = [session("1", "a", "2026-11-10"), session("2", "a", "2026-12-20")];
  const sets = [
    set("1", "s", 20),
    set("2", "s", 26),
    set("2", "s", 24),
    set("1", "p", 50),
    set("2", "p", 50),
    set("1", "r", 30, { done: false }),
    set("2", "r", 30),
  ];
  const library = [lib("p", "Puxada alta"), lib("s", "Supino inclinado"), lib("r", "Rosca")];
  it("compara a maior carga e escreve o resumo", () => {
    const all = progress(library, sets, sessions, "60", tuesday);
    expect(all.map((p) => [p.exercise.id, p.diff])).toEqual([
      ["s", 6],
      ["p", 0],
    ]);
    expect(progressText(all, "60")).toEqual([
      "Nos últimos 2 meses, você evoluiu bastante na carga de supino inclinado (+6 kg).",
      "A carga ficou igual em puxada alta. Vale tentar um pouco mais de peso.",
    ]);
    expect(progress(library, sets, sessions, "30", tuesday)).toEqual([]);
  });
  it("oferece o resumo a cada dois meses", () => {
    expect(summaryIsDue([session("1", "a", "2026-10-28")], tuesday)).toBe(true);
    expect(summaryIsDue([session("1", "a", "2026-10-10")], tuesday)).toBe(false);
    expect(summaryIsDue([], tuesday)).toBe(false);
  });
});
