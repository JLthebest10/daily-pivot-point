import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, ChevronRight, Wallet, Pencil } from "lucide-react";
import { useState } from "react";
import { TaskForm, EventForm } from "@/components/PlannerForms";
import type { Task, EventRow } from "@/lib/planner";
import { Button } from "@/components/ui/button";
import { useList, useSave } from "@/lib/db";
import { addDays, toISODate } from "@/lib/format";
import { expandOccurrences, occursOn } from "@/lib/recurrence";
import { type Completion, type Habit } from "@/lib/habits";
import { calculateDayProductivity, type DailyExclusion } from "@/lib/productivity";
import { HabitCheck, useToggleCompletion } from "@/components/habits/HabitCheck";
import { MiniCalendar } from "@/components/home/MiniCalendar";
import { QuickMoney } from "@/components/home/QuickMoney";
import {
  Bar,
  CircularProgress,
  EmptyState,
  LoadingList,
  PageHeader,
  SectionTitle,
} from "@/components/ui-kit";
import { useProfile } from "@/hooks/use-profile";
import { AlarmButton } from "@/components/AlarmButton";

export const Route = createFileRoute("/_authenticated/hoje")({
  head: () => ({
    meta: [
      { title: "Hoje — Life Hub" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "description", content: "Seu resumo do dia: hábitos, tarefas e compromissos." },
      { property: "og:title", content: "Hoje — Life Hub" },
      { property: "og:description", content: "Seu resumo do dia no Life Hub." },
    ],
  }),
  component: TodayPage,
});

type Tx = { id: string; amount: number; date: string; type?: string };

function TodayPage() {
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [editingEvent, setEditingEvent] = useState<EventRow | null>(null);
  const today = toISODate();
  const { data: profile } = useProfile();
  const now = new Date();

  const habits = useList<Habit>("habits", { eq: { archived: false } });
  const completions = useList<Completion>("habit_completions", { eq: { date: today } });
  const exclusions = useList<DailyExclusion>("daily_item_exclusions", { eq: { date: today } });
  const tasks = useList<Task>("tasks", { order: { column: "created_at" } });
  const events = useList<EventRow>("events", { order: { column: "date" } });

  const monthStart = toISODate(new Date(now.getFullYear(), now.getMonth(), 1));
  const monthEnd = toISODate(new Date(now.getFullYear(), now.getMonth() + 1, 0));
  const tx = useList<Tx>("transactions", { gte: ["date", monthStart], lte: ["date", monthEnd] });

  const toggle = useToggleCompletion();
  const saveTask = useSave("tasks");

  const allTasks = tasks.data ?? [];
  const productivityStats = calculateDayProductivity({
    habits: habits.data ?? [],
    tasks: allTasks,
    completions: completions.data ?? [],
    exclusions: exclusions.data ?? [],
    date: today,
  });
  const todayHabits = productivityStats.scheduledHabits;
  const doneToday = completions.data ?? [];
  const todayTasks = productivityStats.dayTasks;
  const doneTasks = todayTasks.filter((t) => t.done);
  const todayEvents = (events.data ?? [])
    .filter((e) => occursOn(e, today))
    .map((e) => ({ ...e, date: today }));

  const habitsDone = productivityStats.doneHabits;
  const habitRate = todayHabits.length ? (habitsDone / todayHabits.length) * 100 : 0;

  const totalGoals = productivityStats.total;
  const completedGoals = productivityStats.done;
  const productivity = productivityStats.value;

  const rows = tx.data ?? [];
  const income = rows.filter((r) => r.type === "income").reduce((a, r) => a + Number(r.amount), 0);
  const expense = rows.filter((r) => r.type !== "income").reduce((a, r) => a + Number(r.amount), 0);

  return (
    <>
      <PageHeader
        title={`Olá, ${profile?.name || "você"}`}
        subtitle={now.toLocaleDateString("pt-BR", {
          weekday: "long",
          day: "2-digit",
          month: "long",
        })}
      />

      <div className="surface flex items-center gap-5 px-4 py-5">
        <div className="flex shrink-0 flex-col items-center gap-3">
          <Link to="/produtividade" aria-label="Ver produtividade do dia" className="rounded-full focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
            <CircularProgress value={productivity} label="do dia" />
          </Link>
          <div className="flex flex-col gap-1.5 text-[11px]">
            <Link to="/habitos" className="glass-control rounded-full px-3 py-1.5 text-center hover:bg-accent">Hábitos <span className="num font-semibold">{habitsDone}/{todayHabits.length}</span></Link>
            <Link to="/tarefas" className="glass-control rounded-full px-3 py-1.5 text-center hover:bg-accent">Tarefas <span className="num font-semibold">{doneTasks.length}/{todayTasks.length}</span></Link>
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <Link to="/produtividade" className="flex items-center gap-1 text-sm font-semibold">
            Produtividade de hoje <ChevronRight className="size-3.5 text-muted-foreground" />
          </Link>
          <p className="mt-1 text-xs text-muted-foreground">
            {completedGoals} de {totalGoals || 0} objetivos concluídos
          </p>
          <div className="mt-4 space-y-2">
            <div>
              <div className="mb-1 flex justify-between text-[11px] text-muted-foreground">
                <span>Hábitos</span>
                <span className="num">
                  {habitsDone}/{todayHabits.length}
                </span>
              </div>
              <Bar value={habitRate} />
            </div>
            <div>
              <div className="mb-1 flex justify-between text-[11px] text-muted-foreground">
                <span>Tarefas</span>
                <span className="num">
                  {doneTasks.length}/{todayTasks.length}
                </span>
              </div>
              <Bar value={todayTasks.length ? (doneTasks.length / todayTasks.length) * 100 : 0} />
            </div>
          </div>
        </div>
      </div>

      <section className="mt-8">
        <SectionTitle>
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-3.5" /> Seu dia
          </span>
        </SectionTitle>
        {todayEvents.length === 0 && todayTasks.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nada marcado para hoje.</p>
        ) : (
          <ul className="space-y-2">
            {todayEvents.map((e) => (
              <li key={e.id} className="surface flex items-center gap-3 px-4 py-3.5">
                <span className="num w-12 shrink-0 text-xs text-muted-foreground">
                  {e.start_time ?? "—"}
                </span>
                <p className="min-w-0 flex-1 truncate text-sm font-medium">{e.title}</p>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Editar compromisso ${e.title}`}
                  onClick={() =>
                    setEditingEvent((events.data ?? []).find((item) => item.id === e.id) ?? null)
                  }
                >
                  <Pencil className="size-4" />
                </Button>
                <AlarmButton date={e.date} time={e.start_time} title={e.title} />
              </li>
            ))}
            {todayTasks.map((t) => (
              <li key={t.id} className="surface flex items-center gap-3 px-4 py-3.5">
                <HabitCheck
                  checked={t.done}
                  label={t.title}
                  onToggle={() => saveTask.mutate({ id: t.id, done: !t.done })}
                />
                <span
                  className={
                    t.done
                      ? "min-w-0 flex-1 truncate text-sm text-muted-foreground line-through"
                      : "min-w-0 flex-1 truncate text-sm"
                  }
                >
                  {t.title}
                </span>
                {!t.done && <AlarmButton date={t.due_date} time={t.due_time} title={t.title} />}
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Editar tarefa ${t.title}`}
                  onClick={() => setEditingTask(t)}
                >
                  <Pencil className="size-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-8">
        <SectionTitle>Próximas semanas</SectionTitle>
        <MiniCalendar
          events={[
            ...(events.data ?? []).filter((e) => !e.repeat || e.repeat === "none"),
            ...expandOccurrences(
              (events.data ?? []).filter((e) => e.repeat && e.repeat !== "none"),
              today,
              toISODate(addDays(new Date(), 60)),
            ),
          ].map((e) => ({
            id: `${e.id}-${e.date}`,
            title: e.title,
            date: e.date,
            time: e.start_time,
            importance: e.importance,
          }))}

          tasks={allTasks
            .filter((t) => t.due_date && !t.done)
            .map((t) => ({
              id: t.id,
              title: t.title,
              date: t.due_date!,
              time: t.due_time,
            }))}
        />
      </section>

      <section className="mt-8">
        <SectionTitle>
          <span className="inline-flex items-center gap-1.5">
            <Wallet className="size-3.5" /> Entrou / Saiu
          </span>
        </SectionTitle>
        <QuickMoney balance={income - expense} />
      </section>

      <section className="mt-8">
        <SectionTitle>Hábitos de hoje</SectionTitle>
        {habits.isLoading ? (
          <LoadingList rows={2} />
        ) : todayHabits.length === 0 ? (
          <EmptyState
            title="Nenhum hábito para hoje."
            description="Cadastre hábitos para acompanhar sua rotina."
          />
        ) : (
          <ul className="space-y-2">
            {todayHabits.map((h) => {
              const completion = doneToday.find((c) => c.habit_id === h.id);
              return (
                <li key={h.id} className="surface flex items-center gap-3 px-4 py-3.5">
                  <HabitCheck
                    checked={!!completion}
                    label={h.name}
                    onToggle={() =>
                      toggle.mutate({
                        habitId: h.id,
                        date: today,
                        ...(completion ? { completionId: completion.id } : {}),
                        value: h.target,
                      })
                    }
                  />
                  <Link to="/habitos/$id" params={{ id: h.id }} className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{h.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {h.category}
                      {h.time ? ` · ${h.time}` : ""}
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      {editingTask && <TaskForm task={editingTask} onClose={() => setEditingTask(null)} />}
      {editingEvent && <EventForm event={editingEvent} onClose={() => setEditingEvent(null)} />}
    </>
  );
}
