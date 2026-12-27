import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { isOptimisticId, useList, useRemove, useSave } from "@/lib/db";
import { addDays, fromISODate, longDate, toISODate } from "@/lib/format";
import { isScheduled, type Completion, type Habit } from "@/lib/habits";
import {
  calculateDayProductivity,
  isItemExcluded,
  type DailyExclusion,
  type DailyItemType,
} from "@/lib/productivity";
import { HabitCheck, useToggleCompletion } from "@/components/habits/HabitCheck";
import { LongPressCard } from "@/components/habits/LongPressCard";
import { CircularProgress, EmptyState, ErrorNote, PageHeader, SectionTitle } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

import { Surface } from "@/components/Surface";
export const Route = createFileRoute("/_authenticated/retroativo")({
  head: () => ({
    meta: [
      { title: "Marcar retroativo — Life Hub" },
      {
        name: "description",
        content: "Marque hábitos e tarefas de dias anteriores e atualize sua produtividade.",
      },
      { property: "og:title", content: "Marcar retroativo — Life Hub" },
      {
        property: "og:description",
        content: "Ajuste hábitos e tarefas de dias passados no Life Hub.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RetroPage,
});

type Task = { id: string; title: string; due_date: string | null; done: boolean; due_time: string | null };
type PendingItem = { id: string; type: DailyItemType; label: string };

function RetroPage() {
  const today = toISODate();
  const [date, setDate] = useState(() => toISODate(addDays(new Date(), -1)));
  const [active, setActive] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingItem | null>(null);
  const day = fromISODate(date);

  const habits = useList<Habit>("habits", { eq: { archived: false } });
  const completions = useList<Completion>("habit_completions", { eq: { date } });
  const tasks = useList<Task>("tasks", { eq: { due_date: date } });
  const exclusions = useList<DailyExclusion>("daily_item_exclusions", { eq: { date } });

  const toggleHabit = useToggleCompletion();
  const saveTask = useSave("tasks");
  const excludeItem = useSave("daily_item_exclusions", "Item removido deste dia");
  const restoreItem = useRemove("daily_item_exclusions", "Item restaurado neste dia");

  const allScheduled = useMemo(
    () => (habits.data ?? []).filter((habit) => isScheduled(habit, fromISODate(date))),
    [habits.data, date],
  );
  const allDayTasks = tasks.data ?? [];
  const dayExclusions = exclusions.data ?? [];
  const scheduled = allScheduled.filter(
    (habit) => !isItemExcluded(dayExclusions, "habit", habit.id, date),
  );
  const dayTasks = allDayTasks.filter(
    (task) => !isItemExcluded(dayExclusions, "task", task.id, date),
  );
  const stats = calculateDayProductivity({
    habits: habits.data ?? [],
    tasks: allDayTasks,
    completions: completions.data ?? [],
    exclusions: dayExclusions,
    date,
  });

  const removedHabits = allScheduled.flatMap((habit) => {
    const exclusion = dayExclusions.find(
      (item) => item.item_type === "habit" && item.item_id === habit.id,
    );
    return exclusion
      ? [{ key: `habit-${habit.id}`, label: habit.name, icon: habit.icon, exclusionId: exclusion.id }]
      : [];
  });
  const removedTasks = allDayTasks.flatMap((task) => {
    const exclusion = dayExclusions.find(
      (item) => item.item_type === "task" && item.item_id === task.id,
    );
    return exclusion
      ? [{ key: `task-${task.id}`, label: task.title, icon: "✓", exclusionId: exclusion.id }]
      : [];
  });
  const removedItems = [...removedHabits, ...removedTasks];

  function changeDate(next: string) {
    setDate(next);
    setActive(null);
    setPending(null);
  }

  function shift(amount: number) {
    const next = toISODate(addDays(day, amount));
    if (next > today) return;
    changeDate(next);
  }

  function confirmExclusion() {
    if (!pending) return;
    excludeItem.mutate({ item_type: pending.type, item_id: pending.id, date });
    setPending(null);
    setActive(null);
  }

  return (
    <>
      <PageHeader
        title="Marcar retroativo"
        subtitle="Complete o que ficou para trás. Toque e segure um item para removê-lo deste dia."
      />

      <Surface glass="liquid" className="flex items-center justify-between gap-3 px-4 py-4">
        <Button size="icon" variant="ghost" onClick={() => shift(-1)} aria-label="Dia anterior">
          <ChevronLeft className="size-4" />
        </Button>
        <div className="flex-1 text-center">
          <p className="text-sm font-medium capitalize">{longDate(day)}</p>
          <Input
            type="date"
            max={today}
            value={date}
            onChange={(event) => event.target.value && changeDate(event.target.value)}
            className="mt-2"
          />
        </div>
        <Button
          size="icon"
          variant="ghost"
          onClick={() => shift(1)}
          disabled={date >= today}
          aria-label="Próximo dia"
        >
          <ChevronRight className="size-4" />
        </Button>
      </Surface>

      <Surface glass="liquid" className="mt-4 flex items-center gap-4 px-4 py-4">
        <CircularProgress value={stats.value} />
        <div>
          <p className="text-sm font-medium">Produtividade do dia</p>
          <p className="text-sm text-muted-foreground">
            {stats.done} de {stats.total} objetivos concluídos
          </p>
        </div>
      </Surface>

      <ErrorNote error={habits.error ?? tasks.error ?? completions.error ?? exclusions.error} />

      <section className="mt-6">
        <SectionTitle>Hábitos</SectionTitle>
        {scheduled.length === 0 ? (
          <EmptyState title="Nenhum hábito agendado nesse dia." />
        ) : (
          <ul className="space-y-3">
            {scheduled.map((habit) => {
              const completion = (completions.data ?? []).find((item) => item.habit_id === habit.id);
              return (
                <LongPressCard
                  key={habit.id}
                  label={habit.name}
                  active={active === `habit-${habit.id}`}
                  onActivate={() => setActive(`habit-${habit.id}`)}
                  onDelete={() =>
                    setPending({ id: habit.id, type: "habit", label: habit.name })
                  }
                >
                  <span className="text-lg">{habit.icon}</span>
                  <span
                    className={cn(
                      "min-w-0 flex-1 text-sm",
                      completion && "text-muted-foreground line-through",
                    )}
                  >
                    {habit.name}
                  </span>
                  <HabitCheck
                    checked={!!completion}
                    label={habit.name}
                    onToggle={() =>
                      toggleHabit.mutate(
                        completion
                          ? { habitId: habit.id, date, completionId: completion.id, value: habit.target }
                          : { habitId: habit.id, date, value: habit.target },
                      )
                    }
                  />
                </LongPressCard>
              );
            })}
          </ul>
        )}
      </section>

      <section className="mt-6">
        <SectionTitle>Tarefas</SectionTitle>
        {dayTasks.length === 0 ? (
          <EmptyState title="Nenhuma tarefa nesse dia." />
        ) : (
          <ul className="space-y-3">
            {dayTasks.map((task) => (
              <LongPressCard
                key={task.id}
                label={task.title}
                active={active === `task-${task.id}`}
                onActivate={() => setActive(`task-${task.id}`)}
                onDelete={() => setPending({ id: task.id, type: "task", label: task.title })}
              >
                <span
                  className={cn(
                    "min-w-0 flex-1 text-sm",
                    task.done && "text-muted-foreground line-through",
                  )}
                >
                  {task.title}
                </span>
                <HabitCheck
                  checked={task.done}
                  label={task.title}
                  onToggle={() => saveTask.mutate({ id: task.id, done: !task.done })}
                />
              </LongPressCard>
            ))}
          </ul>
        )}
      </section>

      {removedItems.length > 0 && (
        <section className="mt-6">
          <SectionTitle>Removidos deste dia</SectionTitle>
          <ul className="space-y-2">
            {removedItems.map((item) => (
              <li
                key={item.key}
                
              ><Surface className="flex items-center gap-3 px-4 py-3 text-muted-foreground">
                <span aria-hidden="true">{item.icon}</span>
                <span className="min-w-0 flex-1 truncate text-sm">{item.label}</span>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={
                    excludeItem.isPending || restoreItem.isPending || isOptimisticId(item.exclusionId)
                  }
                  onClick={() => restoreItem.mutate(item.exclusionId)}
                >
                  <RotateCcw className="size-3.5" /> Restaurar
                </Button>
              </Surface></li>
            ))}
          </ul>
        </section>
      )}

      <AlertDialog
        open={!!pending}
        onOpenChange={(open) => {
          if (!open) setPending(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover “{pending?.label}” deste dia?</AlertDialogTitle>
            <AlertDialogDescription>
              O item deixará de contar na produtividade de {longDate(day)}. O cadastro, as marcações
              e os outros dias serão preservados. Você poderá restaurá-lo depois.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={confirmExclusion}
            >
              Remover deste dia
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
