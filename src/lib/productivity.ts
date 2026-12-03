import { fromISODate } from "@/lib/format";
import { isScheduled, type Completion, type Habit } from "@/lib/habits";

export type DailyItemType = "habit" | "task";

export type DailyExclusion = {
  id: string;
  item_type: DailyItemType;
  item_id: string;
  date: string;
};

export type ProductivityTask = {
  id: string;
  due_date: string | null;
  done: boolean;
};

export function isItemExcluded(
  exclusions: DailyExclusion[],
  itemType: DailyItemType,
  itemId: string,
  date: string,
) {
  return exclusions.some(
    (exclusion) =>
      exclusion.item_type === itemType && exclusion.item_id === itemId && exclusion.date === date,
  );
}

export function calculateDayProductivity<TTask extends ProductivityTask>({
  habits,
  tasks,
  completions,
  exclusions,
  date,
}: {
  habits: Habit[];
  tasks: TTask[];
  completions: Completion[];
  exclusions: DailyExclusion[];
  date: string;
}) {
  const day = fromISODate(date);
  const scheduled = habits.filter(
    (habit) => isScheduled(habit, day) && !isItemExcluded(exclusions, "habit", habit.id, date),
  );
  const dayTasks = tasks.filter(
    (task) => task.due_date === date && !isItemExcluded(exclusions, "task", task.id, date),
  );
  const doneHabits = scheduled.filter((habit) =>
    completions.some((completion) => completion.habit_id === habit.id && completion.date === date),
  ).length;
  const doneTasks = dayTasks.filter((task) => task.done).length;
  const total = scheduled.length + dayTasks.length;
  const done = doneHabits + doneTasks;

  return {
    scheduledHabits: scheduled,
    dayTasks,
    total,
    done,
    doneHabits,
    doneTasks,
    value: total ? (done / total) * 100 : 0,
  };
}
