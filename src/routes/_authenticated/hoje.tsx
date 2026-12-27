import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, ChevronRight, Wallet, Pencil, CircleCheckBig, ListTodo } from "lucide-react";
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
  CircularProgress,
  EmptyState,
  LoadingList,
  SectionTitle,
} from "@/components/ui-kit";
import { useProfile } from "@/hooks/use-profile";
import { ProfilePhoto } from "@/components/ProfilePhoto";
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

  const totalGoals = productivityStats.total;
  const completedGoals = productivityStats.done;
  const productivity = productivityStats.value;

  const rows = tx.data ?? [];
  const income = rows.filter((r) => r.type === "income").reduce((a, r) => a + Number(r.amount), 0);
  const expense = rows.filter((r) => r.type !== "income").reduce((a, r) => a + Number(r.amount), 0);

  return (
    <>
      <div className="mb-6 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4" data-testid="today-greeting">
        <div className="min-w-0">
          <h1 className="text-[2.25rem] font-bold leading-tight tracking-tight sm:text-5xl">Olá, {profile?.name || "você"}</h1>
          <div className="mt-2 flex items-center gap-3">
            <p className="text-sm text-muted-foreground sm:text-base">{now.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" })}</p>
            <span aria-hidden="true" className="hidden h-px flex-1 bg-border sm:block" />
          </div>
        </div>
        <ProfilePhoto />
      </div>

      <div className="surface px-4 py-5" data-testid="productivity-card">
        <div className="flex items-center gap-5">
          <Link to="/produtividade" aria-label="Ver produtividade do dia" className="shrink-0 rounded-full focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
            <CircularProgress value={productivity} label="do dia" />
          </Link>
          <div className="min-w-0 flex-1">
            <Link to="/produtividade" className="flex items-center gap-1 text-sm font-semibold">
              Produtividade de hoje <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
            </Link>
            <p className="mt-1 text-xs text-muted-foreground">
              {completedGoals} de {totalGoals || 0} objetivos concluídos
            </p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 border-t border-border pt-4">
          <Link to="/habitos" className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-2 rounded-l-xl border-r border-border py-1 pr-3 transition-colors hover:bg-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:gap-x-3 sm:pr-5">
            <CircleCheckBig className="mt-1 size-7 shrink-0 sm:size-9" strokeWidth={1.5} />
            <div className="min-w-0">
              <span className="text-sm sm:text-base">Hábitos</span>
              <div className="mt-0.5 flex items-center gap-2"><span className="num text-xl font-semibold leading-tight sm:text-2xl">{habitsDone}/{todayHabits.length}</span>{habitsDone > 0 && <span className="size-2 shrink-0 rounded-full bg-success" aria-hidden="true" />}</div>
            </div>
            <ChevronRight className="mt-7 size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
            <div role="progressbar" aria-label="Progresso dos hábitos" aria-valuemin={0} aria-valuemax={todayHabits.length || 1} aria-valuenow={habitsDone} className="col-start-2 col-end-4 mt-3 h-1.5 overflow-hidden rounded-full bg-foreground/15">
              <div className="h-full rounded-full bg-foreground/90 transition-[width] motion-reduce:transition-none" style={{ width: `${todayHabits.length ? habitsDone / todayHabits.length * 100 : 0}%` }} />
            </div>
          </Link>
          <Link to="/tarefas" className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-2 rounded-r-xl py-1 pl-3 transition-colors hover:bg-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:gap-x-3 sm:pl-5">
            <ListTodo className="mt-1 size-7 shrink-0 sm:size-9" strokeWidth={1.5} />
            <div className="min-w-0">
              <span className="text-sm sm:text-base">Tarefas</span>
              <div className="mt-0.5 num text-xl font-semibold leading-tight sm:text-2xl">{doneTasks.length}/{todayTasks.length}</div>
            </div>
            <ChevronRight className="mt-7 size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
            <div role="progressbar" aria-label="Progresso das tarefas" aria-valuemin={0} aria-valuemax={todayTasks.length || 1} aria-valuenow={doneTasks.length} className="col-start-2 col-end-4 mt-3 h-1.5 overflow-hidden rounded-full bg-foreground/15">
              <div className="h-full rounded-full bg-foreground/90 transition-[width] motion-reduce:transition-none" style={{ width: `${todayTasks.length ? doneTasks.length / todayTasks.length * 100 : 0}%` }} />
            </div>
          </Link>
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
