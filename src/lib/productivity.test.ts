import { describe, expect, it } from "vitest";
import type { Completion, Habit } from "./habits";
import {
  calculateDayProductivity,
  isItemExcluded,
  type DailyExclusion,
  type ProductivityTask,
} from "./productivity";

const date = "2026-11-30";
const habit = (id: string): Habit => ({
  id,
  name: id,
  icon: "✓",
  category: "Pessoal",
  color: "green",
  days: [1],
  time: null,
  target: 1,
  unit: null,
  note: null,
  archived: false,
});
const task = (id: string, done: boolean): ProductivityTask => ({ id, due_date: date, done });
const completion = (habitId: string, completionDate = date): Completion => ({
  id: `completion-${habitId}-${completionDate}`,
  habit_id: habitId,
  date: completionDate,
  value: 1,
});
const exclusion = (itemId: string, itemType: "habit" | "task" = "habit"): DailyExclusion => ({
  id: `exclusion-${itemId}`,
  item_id: itemId,
  item_type: itemType,
  date,
});

const input = {
  habits: [habit("habit-1"), habit("habit-2")],
  tasks: [task("task-1", true)],
  completions: [completion("habit-1")],
  date,
};

describe("produtividade com exclusões diárias", () => {
  it("recalcula o círculo removendo um item concluído do total e das conclusões", () => {
    expect(calculateDayProductivity({ ...input, exclusions: [] })).toMatchObject({
      total: 3,
      done: 2,
      value: (2 / 3) * 100,
    });
    expect(
      calculateDayProductivity({ ...input, exclusions: [exclusion("habit-1")] }),
    ).toMatchObject({ total: 2, done: 1, value: 50 });
  });

  it("remover um item pendente pode levar o dia a 100%", () => {
    expect(
      calculateDayProductivity({ ...input, exclusions: [exclusion("habit-2")] }),
    ).toMatchObject({ total: 2, done: 2, value: 100 });
  });

  it("a exclusão de tarefa vale somente para o item e a data escolhidos", () => {
    const exclusions = [exclusion("task-1", "task")];
    expect(isItemExcluded(exclusions, "task", "task-1", date)).toBe(true);
    expect(isItemExcluded(exclusions, "task", "task-1", "2026-12-01")).toBe(false);
    expect(isItemExcluded(exclusions, "habit", "task-1", date)).toBe(false);
    expect(calculateDayProductivity({ ...input, exclusions })).toMatchObject({
      total: 2,
      done: 1,
      value: 50,
    });
  });
});
