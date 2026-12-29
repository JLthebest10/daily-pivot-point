import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { CalendarDays, ChevronRight, Wallet, CircleCheckBig, ListTodo } from "lucide-react";
import { useRef, useState } from "react";
import { z } from "zod";
import { ProductivityHistory } from "@/components/home/ProductivityHistory";
import { TaskForm, EventForm } from "@/components/PlannerForms";
import type { Task, EventRow } from "@/lib/planner";
import { useQueryClient } from "@tanstack/react-query";
import { prefetchList, useList, useSave } from "@/lib/db";
import { addDays, toISODate } from "@/lib/format";
import { expandOccurrences, occursOn } from "@/lib/recurrence";
import { type Completion, type Habit } from "@/lib/habits";
import { calculateDayProductivity, type DailyExclusion } from "@/lib/productivity";
import { useToggleCompletion } from "@/components/habits/HabitCheck";
import { ModuleShortcut } from "@/components/home/ModuleShortcut";
import { QuickCheckSheet } from "@/components/home/QuickCheckSheet";
import { HomeTextEditor } from "@/components/home/HomeTextEditor";
import { DayList } from "@/components/home/DayList";
import { useHistoryMotion } from "@/hooks/use-history-motion";
import { MiniCalendar } from "@/components/home/MiniCalendar";
import { QuickMoney } from "@/components/home/QuickMoney";
import {
  CircularProgress,
  SectionTitle,
} from "@/components/ui-kit";
import { useProfile } from "@/hooks/use-profile";
import { ProfilePhoto } from "@/components/ProfilePhoto";

import { Surface } from "@/components/Surface";
export const Route = createFileRoute("/_authenticated/hoje")({
  validateSearch: z.object({ history: z.boolean().optional(), textos: z.boolean().optional() }),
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

/** On an empty day, something to size the tasks by. */
const EXAMPLE = [{ id: "example", title: "Exemplo de tarefa", date: "", start_time: "15:00" }];

type Tx = { id: string; amount: number; date: string; type?: string };

function TodayPage() {
  const { history = false, textos: editingTexts = false } = Route.useSearch();
  const navigate = useNavigate();
  const stage = useRef<HTMLDivElement>(null);
  useHistoryMotion(stage);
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
  const queryClient = useQueryClient();
  /** The same lists the Hábitos module asks for, so it opens already filled. */
  function prepareHabits() {
    prefetchList(queryClient, "habits", { order: { column: "created_at" } });
    prefetchList(queryClient, "habit_completions", { gte: ["date", toISODate(addDays(new Date(), -60))] });
  }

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
      <div ref={stage} className="relative">
      <div hidden={!history} data-testid="today-history">
        <Link to="/hoje" className="mb-5 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ChevronRight className="size-4 rotate-180" /> Voltar para Hoje
        </Link>
        <ProductivityHistory />
      </div>
      <div hidden={history} data-testid="today-summary">
      <div className="mb-6 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4" data-testid="today-greeting">
        <div className="min-w-0">
          <h1 data-text="greeting" className="w-fit max-w-full font-bold tracking-tight">Olá, {profile?.name || "você"}</h1>
          <div className="mt-2 flex items-center gap-3">
            <p data-text="date" className="text-muted-foreground">{now.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" })}</p>
            <span aria-hidden="true" className="hidden h-px flex-1 bg-border sm:block" />
          </div>
        </div>
        <ProfilePhoto />
      </div>

      <Surface glass="liquid" className="px-4 py-5" data-testid="productivity-card">
        <div className="flex items-center gap-4 min-[26rem]:gap-5">
          <Link to="/hoje" search={{ history: true }} aria-label="Ver produtividade do dia" className="shrink-0 rounded-full focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
            <span data-ring-home className="block"><CircularProgress value={productivity} label="do dia" prominent /></span>
          </Link>
          <div className="min-w-0 flex-1">
            <Link to="/hoje" search={{ history: true }} data-text="productivity" className="w-fit flex items-center gap-1 font-semibold">
              Produtividade de hoje <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
            </Link>
            <p data-text="goals" className="w-fit mt-1 text-muted-foreground">
              {completedGoals} de {totalGoals || 0} objetivos concluídos
            </p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 border-t border-border pt-4">
          <ModuleShortcut to="/habitos" module="Hábitos" holdable={!editingTexts} onTap={() => setQuickPanel("habits")} onPrepare={prepareHabits} className="module-shortcut-first grid border-0 bg-transparent text-left shadow-none backdrop-filter-none min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-2 rounded-2xl -my-1 -ml-2 py-2 pl-2 pr-3 hover:bg-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:gap-x-3 sm:pr-5">
            <CircleCheckBig className="mt-1 size-7 shrink-0 sm:size-9" strokeWidth={1.5} />
            <span className="block min-w-0">
              <span data-text="labels" className="block w-fit">Hábitos</span>
              <span className="mt-0.5 flex items-center gap-2"><span data-text="counts" className="num productivity-count">{habitsDone}/{todayHabits.length}</span>{habitsDone > 0 && <span className="size-2 shrink-0 rounded-full bg-success" aria-hidden="true" />}</span>
            </span>
            <ChevronRight className="mt-7 size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
            <span role="progressbar" aria-label="Progresso dos hábitos" aria-valuemin={0} aria-valuemax={todayHabits.length || 1} aria-valuenow={habitsDone} className="block col-start-2 col-end-4 mt-3 h-1.5 overflow-hidden rounded-full bg-foreground/15">
              <span className="block h-full rounded-full bg-foreground/90 transition-[width] motion-reduce:transition-none" style={{ width: `${todayHabits.length ? habitsDone / todayHabits.length * 100 : 0}%` }} />
            </span>
          </ModuleShortcut>
          <ModuleShortcut to="/tarefas" module="Tarefas" holdable={!editingTexts} onTap={() => setQuickPanel("tasks")} className="grid border-0 bg-transparent text-left shadow-none backdrop-filter-none min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-2 rounded-2xl -my-1 -mr-2 py-2 pr-2 pl-3 hover:bg-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:gap-x-3 sm:pl-5">
            <ListTodo className="mt-1 size-7 shrink-0 sm:size-9" strokeWidth={1.5} />
            <span className="block min-w-0">
              <span data-text="labels" className="block w-fit">Tarefas</span>
              <span data-text="counts" className="mt-0.5 block w-fit num productivity-count">{doneTasks.length}/{todayTasks.length}</span>
            </span>
            <ChevronRight className="mt-7 size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
            <span role="progressbar" aria-label="Progresso das tarefas" aria-valuemin={0} aria-valuemax={todayTasks.length || 1} aria-valuenow={doneTasks.length} className="block col-start-2 col-end-4 mt-3 h-1.5 overflow-hidden rounded-full bg-foreground/15">
              <span className="block h-full rounded-full bg-foreground/90 transition-[width] motion-reduce:transition-none" style={{ width: `${todayTasks.length ? doneTasks.length / todayTasks.length * 100 : 0}%` }} />
            </span>
          </ModuleShortcut>
        </div>
      </Surface>

      <section className="mt-8">
        <SectionTitle>
          <span data-text="sections" className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-3.5" /> Seu dia
          </span>
        </SectionTitle>
        {todayEvents.length === 0 && todayTasks.length === 0 && !editingTexts ? (
          <p className="text-sm text-muted-foreground">Nada marcado para hoje.</p>
        ) : (
          <DayList
            events={todayEvents.length + todayTasks.length > 0 ? todayEvents : EXAMPLE}
            tasks={todayTasks}
            onToggleTask={(t) => saveTask.mutate({ id: t.id, done: !t.done })}
            onEditTask={setEditingTask}
            onEditEvent={(id) => setEditingEvent((events.data ?? []).find((item) => item.id === id) ?? null)}
          />
        )}
      </section>

      <section className="mt-8">
        <SectionTitle><span data-text="sections" className="inline-block">Próximas semanas</span></SectionTitle>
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
          <span data-text="sections" className="inline-flex items-center gap-1.5">
            <Wallet className="size-3.5" /> Entrou / Saiu
          </span>
        </SectionTitle>
        <QuickMoney balance={income - expense} />
      </section>

      </div>
      </div>

      {editingTexts && !history && profile && (
        <HomeTextEditor stage={stage} onClose={() => void navigate({ to: "/hoje", search: {}, replace: true })} />
      )}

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
