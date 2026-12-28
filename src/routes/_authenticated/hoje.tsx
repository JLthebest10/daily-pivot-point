import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, ChevronRight, Wallet, Pencil, CircleCheckBig, ListTodo } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { ProductivityHistory } from "@/components/home/ProductivityHistory";
import { TaskForm, EventForm } from "@/components/PlannerForms";
import type { Task, EventRow } from "@/lib/planner";
import { useList, useSave } from "@/lib/db";
import { addDays, toISODate } from "@/lib/format";
import { expandOccurrences, occursOn } from "@/lib/recurrence";
import { type Completion, type Habit } from "@/lib/habits";
import { calculateDayProductivity, type DailyExclusion } from "@/lib/productivity";
import { HabitCheck, useToggleCompletion } from "@/components/habits/HabitCheck";
import { QuickCheckSheet } from "@/components/home/QuickCheckSheet";
import { MiniCalendar } from "@/components/home/MiniCalendar";
import { QuickMoney } from "@/components/home/QuickMoney";
import {
  CircularProgress,
  SectionTitle,
} from "@/components/ui-kit";
import { useProfile } from "@/hooks/use-profile";
import { ProfilePhoto } from "@/components/ProfilePhoto";
import { AlarmButton } from "@/components/AlarmButton";

import { Surface } from "@/components/Surface";
export const Route = createFileRoute("/_authenticated/hoje")({
  validateSearch: z.object({ history: z.boolean().optional() }),
  head: () => ({
    meta: [
      { title: "Hoje — Cerebrum" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "description", content: "Seu resumo do dia: hábitos, tarefas e compromissos." },
      { property: "og:title", content: "Hoje — Cerebrum" },
      { property: "og:description", content: "Seu resumo do dia no Cerebrum." },
    ],
  }),
  component: TodayPage,
});

type Tx = { id: string; amount: number; date: string; type?: string };

function TodayPage() {
  const { history = false } = Route.useSearch();
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [editingEvent, setEditingEvent] = useState<EventRow | null>(null);
  const [quickPanel, setQuickPanel] = useState<"habits" | "tasks" | null>(null);
  const toggleHabit = useToggleCompletion();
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
      <div hidden={!history} data-testid="today-history">
        <Link to="/hoje" className="mb-5 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ChevronRight className="size-4 rotate-180" /> Voltar para Hoje
        </Link>
        <ProductivityHistory />
      </div>
      <div hidden={history} data-testid="today-summary">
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

      <Surface glass="liquid" className="px-4 py-5" data-testid="productivity-card">
        <div className="flex items-center gap-5">
          <Link to="/hoje" search={{ history: true }} aria-label="Ver produtividade do dia" className="shrink-0 rounded-full focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
            <CircularProgress value={productivity} label="do dia" prominent />
          </Link>
          <div className="min-w-0 flex-1">
            <Link to="/hoje" search={{ history: true }} className="flex items-center gap-1 text-sm font-semibold">
              Produtividade de hoje <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
            </Link>
            <p className="mt-1 text-xs text-muted-foreground">
              {completedGoals} de {totalGoals || 0} objetivos concluídos
            </p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 border-t border-border pt-4">
          <button type="button" aria-haspopup="dialog" onClick={() => setQuickPanel("habits")} className="grid border-0 border-r bg-transparent text-left shadow-none backdrop-filter-none min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-2 rounded-none rounded-l-xl border-border py-1 pr-3 transition-colors hover:bg-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:gap-x-3 sm:pr-5">
            <CircleCheckBig className="mt-1 size-7 shrink-0 sm:size-9" strokeWidth={1.5} />
            <span className="block min-w-0">
              <span className="block text-sm sm:text-base">Hábitos</span>
              <span className="mt-0.5 flex items-center gap-2"><span className="num text-xl font-semibold leading-tight sm:text-2xl">{habitsDone}/{todayHabits.length}</span>{habitsDone > 0 && <span className="size-2 shrink-0 rounded-full bg-success" aria-hidden="true" />}</span>
            </span>
            <ChevronRight className="mt-7 size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
            <span role="progressbar" aria-label="Progresso dos hábitos" aria-valuemin={0} aria-valuemax={todayHabits.length || 1} aria-valuenow={habitsDone} className="block col-start-2 col-end-4 mt-3 h-1.5 overflow-hidden rounded-full bg-foreground/15">
              <span className="block h-full rounded-full bg-foreground/90 transition-[width] motion-reduce:transition-none" style={{ width: `${todayHabits.length ? habitsDone / todayHabits.length * 100 : 0}%` }} />
            </span>
          </button>
          <button type="button" aria-haspopup="dialog" onClick={() => setQuickPanel("tasks")} className="grid border-0 bg-transparent text-left shadow-none backdrop-filter-none min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-2 rounded-none rounded-r-xl py-1 pl-3 transition-colors hover:bg-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:gap-x-3 sm:pl-5">
            <ListTodo className="mt-1 size-7 shrink-0 sm:size-9" strokeWidth={1.5} />
            <span className="block min-w-0">
              <span className="block text-sm sm:text-base">Tarefas</span>
              <span className="mt-0.5 block num text-xl font-semibold leading-tight sm:text-2xl">{doneTasks.length}/{todayTasks.length}</span>
            </span>
            <ChevronRight className="mt-7 size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
            <span role="progressbar" aria-label="Progresso das tarefas" aria-valuemin={0} aria-valuemax={todayTasks.length || 1} aria-valuenow={doneTasks.length} className="block col-start-2 col-end-4 mt-3 h-1.5 overflow-hidden rounded-full bg-foreground/15">
              <span className="block h-full rounded-full bg-foreground/90 transition-[width] motion-reduce:transition-none" style={{ width: `${todayTasks.length ? doneTasks.length / todayTasks.length * 100 : 0}%` }} />
            </span>
          </button>
        </div>
      </Surface>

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
              <li key={e.id} ><Surface glass="liquid" className="flex items-center gap-1 py-3.5 pl-4 pr-2">
                <span className="num w-12 shrink-0 text-xs text-muted-foreground">
                  {e.start_time ?? "—"}
                </span>
                <p className="ml-2 min-w-0 flex-1 truncate text-sm font-medium">{e.title}</p>
                <button
                  type="button"
                  aria-label={`Editar compromisso ${e.title}`}
                  className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border-0 bg-transparent text-muted-foreground shadow-none backdrop-filter-none transition-[color,transform] hover:text-foreground active:scale-90 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={() =>
                    setEditingEvent((events.data ?? []).find((item) => item.id === e.id) ?? null)
                  }
                >
                  <Pencil className="size-[18px]" />
                </button>
                <AlarmButton floating date={e.date} time={e.start_time} title={e.title} />
              </Surface></li>
            ))}
            {todayTasks.map((t) => (
              <li key={t.id} ><Surface glass="liquid" className="flex items-center gap-1 py-3.5 pl-4 pr-2">
                <HabitCheck
                  checked={t.done}
                  label={t.title}
                  onToggle={() => saveTask.mutate({ id: t.id, done: !t.done })}
                />
                <span
                  className={
                    t.done
                      ? "ml-2 min-w-0 flex-1 truncate text-sm text-muted-foreground line-through"
                      : "ml-2 min-w-0 flex-1 truncate text-sm"
                  }
                >
                  {t.title}
                  {(t.shared_with_user_id || t.shared_with_email) && (
                    <span className="ml-2 inline-flex items-center gap-1 rounded-full border border-white/25 bg-white/10 px-2 py-0.5 align-middle text-[10px] font-medium text-foreground/80">👥 Compartilhada</span>
                  )}
                </span>
                {!t.done && <AlarmButton floating date={t.due_date} time={t.due_time} title={t.title} />}
                <button
                  type="button"
                  aria-label={`Editar tarefa ${t.title}`}
                  className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border-0 bg-transparent text-muted-foreground shadow-none backdrop-filter-none transition-[color,transform] hover:text-foreground active:scale-90 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={() => setEditingTask(t)}
                >
                  <Pencil className="size-[18px]" />
                </button>
              </Surface></li>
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

      </div>

      <QuickCheckSheet
        open={quickPanel === "habits"}
        onOpenChange={(open) => setQuickPanel(open ? "habits" : null)}
        title="Hábitos de hoje"
        productivity={productivity}
        emptyText="Nenhum hábito programado para hoje."
        items={todayHabits.map((h) => ({
          id: h.id,
          name: h.name,
          checked: (completions.data ?? []).some((c) => c.habit_id === h.id),
        }))}
        onToggle={(id) => {
          const habit = todayHabits.find((h) => h.id === id);
          if (!habit) return;
          const completion = (completions.data ?? []).find((c) => c.habit_id === id);
          toggleHabit.mutate({
            habitId: id,
            date: today,
            ...(completion ? { completionId: completion.id } : {}),
            value: habit.target,
          });
        }}
      />
      <QuickCheckSheet
        open={quickPanel === "tasks"}
        onOpenChange={(open) => setQuickPanel(open ? "tasks" : null)}
        title="Tarefas de hoje"
        productivity={productivity}
        emptyText="Nenhuma tarefa para hoje."
        items={todayTasks.map((t) => ({ id: t.id, name: t.title, checked: t.done }))}
        onToggle={(id) => {
          const task = todayTasks.find((t) => t.id === id);
          if (task) saveTask.mutate({ id, done: !task.done });
        }}
      />

      {editingTask && <TaskForm task={editingTask} onClose={() => setEditingTask(null)} />}
      {editingEvent && <EventForm event={editingEvent} onClose={() => setEditingEvent(null)} />}
    </>
  );
}
