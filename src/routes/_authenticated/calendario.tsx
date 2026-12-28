import { EventForm, TaskForm } from "@/components/PlannerForms";
import type { EventRow, Task } from "@/lib/planner";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { ChevronLeft, ChevronRight, Plus, Trash2, Pencil } from "lucide-react";
import { useList, useRemove } from "@/lib/db";
import {
  MONTHS,
  WEEKDAYS,
  addDays,
  fromISODate,
  longDate,
  startOfWeek,
  toISODate,
} from "@/lib/format";
import { occursOn } from "@/lib/recurrence";
import { Button } from "@/components/ui/button";

import { EmptyState, LoadingList, PageHeader } from "@/components/ui-kit";
import { cn } from "@/lib/utils";
import { IMPORTANCE, importanceOf } from "@/lib/importance";
import { holidaysOn } from "@/lib/holidays";
import { AlarmButton } from "@/components/AlarmButton";

import { Surface } from "@/components/Surface";
export const Route = createFileRoute("/_authenticated/calendario")({
  validateSearch: z.object({
    date: z.string().optional(),
  }),
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Calendário — Cerebrum" },
      { name: "description", content: "Seus compromissos por mês, semana e dia com lembretes." },
      { property: "og:title", content: "Calendário — Cerebrum" },
      {
        property: "og:description",
        content: "Seus compromissos por mês, semana e dia com lembretes.",
      },
    ],
  }),
  component: CalendarPage,
});

type View = "year" | "month" | "week" | "day";

function CalendarPage() {
  const { date: searchDate } = Route.useSearch();
  const [cursor, setCursor] = useState(() => (searchDate ? fromISODate(searchDate) : new Date()));
  const [view, setView] = useState<View>(searchDate ? "day" : "month");
  const [selected, setSelected] = useState(searchDate ?? toISODate());

  // When the ?date= search param changes (e.g. clicking a day in the Mini
  // Calendar on /hoje), jump to that exact day instead of just the month.
  useEffect(() => {
    if (!searchDate) return;
    setSelected(searchDate);
    setCursor(fromISODate(searchDate));
    setView("day");
  }, [searchDate]);
  const [open, setOpen] = useState(false);
  const events = useList<EventRow>("events", { order: { column: "date" } });
  const tasks = useList<Task>("tasks", { order: { column: "due_date" } });
  const remove = useRemove("events", "Compromisso excluído");

  const [editing, setEditing] = useState<EventRow | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const editEvent = (item: EventRow) => {
    const original = (events.data ?? []).find((event) => event.id === item.id);
    if (!original) return;
    setEditing(original);
    setOpen(true);
  };

  const byDate = (iso: string) =>
    (events.data ?? [])
      .filter((e) => occursOn(e, iso))
      .map((e) => ({ ...e, date: iso }))
      .sort((a, b) => (a.start_time ?? "").localeCompare(b.start_time ?? ""));

  const tasksByDate = (iso: string) =>
    (tasks.data ?? [])
      .filter((t) => t.due_date === iso)
      .sort((a, b) => (a.due_time ?? "").localeCompare(b.due_time ?? ""));

  const markedDays = new Map<string, string>();
  {
    const rangeStart = new Date(cursor.getFullYear(), 0, 1);
    const rangeEnd = new Date(cursor.getFullYear(), 11, 31);
    for (const ev of events.data ?? []) {
      const level = importanceOf(ev.importance);
      for (let d = new Date(rangeStart); d <= rangeEnd; d = addDays(d, 1)) {
        const iso = toISODate(d);
        if (!occursOn(ev, iso)) continue;
        const prev = markedDays.get(iso);
        if (!prev || level.rank > (IMPORTANCE.find((i) => i.text === prev)?.rank ?? 0)) {
          markedDays.set(iso, level.text);
        }
        if (ev.repeat === "none" || !ev.repeat) break;
      }
    }
  }
  for (const t of tasks.data ?? []) {
    if (t.due_date && !markedDays.has(t.due_date)) markedDays.set(t.due_date, "text-foreground");
  }

  const monthStart = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const gridStart = startOfWeek(monthStart);
  const gridDays = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const weekDays = Array.from({ length: 7 }, (_, i) =>
    addDays(startOfWeek(fromISODate(selected)), i),
  );

  return (
    <>
      <PageHeader
        title="Calendário"
        subtitle={
          view === "year"
            ? String(cursor.getFullYear())
            : `${MONTHS[cursor.getMonth()]} de ${cursor.getFullYear()}`
        }
        action={
          <Button
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
          >
            <Plus className="size-4" /> Evento
          </Button>
        }
      />

      <div className="mb-4 flex items-center justify-between">
        <div className="flex gap-1.5">
          {(
            [
              ["year", "Ano"],
              ["month", "Mês"],
              ["week", "Semana"],
              ["day", "Dia"],
            ] as const
          ).map(([v, label]) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-xs",
                view === v
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-muted-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Anterior"
            onClick={() => {
              if (view === "year")
                setCursor(new Date(cursor.getFullYear() - 1, cursor.getMonth(), 1));
              else if (view === "month")
                setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1));
              else
                setSelected(toISODate(addDays(fromISODate(selected), view === "week" ? -7 : -1)));
            }}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Próximo"
            onClick={() => {
              if (view === "year")
                setCursor(new Date(cursor.getFullYear() + 1, cursor.getMonth(), 1));
              else if (view === "month")
                setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1));
              else setSelected(toISODate(addDays(fromISODate(selected), view === "week" ? 7 : 1)));
            }}
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>

      {events.isLoading ? (
        <LoadingList rows={4} />
      ) : view === "year" ? (
        <YearView
          year={cursor.getFullYear()}
          marked={markedDays}
          onPick={(iso) => {
            setSelected(iso);
            setCursor(fromISODate(iso));
            setView("day");
          }}
        />
      ) : view === "month" ? (
        <Surface glass="liquid" className="p-3">
          <div className="grid grid-cols-7 text-center text-[11px] text-muted-foreground">
            {WEEKDAYS.map((d) => (
              <span key={d} className="py-1">
                {d}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {gridDays.map((d) => {
              const iso = toISODate(d);
              const items = byDate(iso);
              const muted = d.getMonth() !== cursor.getMonth();
              return (
                <button
                  key={iso}
                  aria-label={longDate(d)}
                  aria-current={iso === toISODate() ? "date" : undefined}
                  onClick={() => {
                    setSelected(iso);
                    setView("day");
                  }}
                  className={cn(
                    "plain-control group flex aspect-square flex-col items-center justify-start py-1.5 text-xs transition-opacity hover:opacity-70 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                    muted && "text-muted-foreground/50",
                    iso === toISODate() && "font-semibold text-foreground",
                  )}
                >
                  <span
                    className={cn("num inline-flex size-7 items-center justify-center rounded-full", iso === toISODate() && "ring-1 ring-foreground/70", holidaysOn(iso).length > 0 && "text-overdue")}
                    title={holidaysOn(iso)
                      .map((h) => h.name)
                      .join(" · ")}
                  >
                    {d.getDate()}
                  </span>
                  <span className="mt-1 flex gap-0.5">
                    {items.slice(0, 3).map((ev) => (
                      <span
                        key={ev.id}
                        className={cn("size-1.5 rounded-full", importanceOf(ev.importance).dot)}
                      />
                    ))}
                    {tasksByDate(iso).length > 0 && (
                      <span className="size-1.5 rounded-full bg-foreground/40" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </Surface>
      ) : view === "week" ? (
        <div className="space-y-3">
          {weekDays.map((d) => (
            <DayBlock
              key={toISODate(d)}
              date={d}
              items={byDate(toISODate(d))}
              tasks={tasksByDate(toISODate(d))}
              onEdit={editEvent}
              onEditTask={setEditingTask}
              onRemove={(id) => remove.mutate(id)}
            />
          ))}
        </div>
      ) : (
        <DayBlock
          date={fromISODate(selected)}
          items={byDate(selected)}
          tasks={tasksByDate(selected)}
          onEdit={editEvent}
          onEditTask={setEditingTask}
          onRemove={(id) => remove.mutate(id)}
        />
      )}

      {open && <EventForm event={editing} date={selected} onClose={() => setOpen(false)} />}
      {editingTask && <TaskForm task={editingTask} onClose={() => setEditingTask(null)} />}
    </>
  );
}

function DayBlock({
  date,
  items,
  tasks,
  onRemove,
  onEdit,
  onEditTask,
}: {
  date: Date;
  items: EventRow[];
  tasks: Task[];
  onRemove: (id: string) => void;
  onEdit: (event: EventRow) => void;
  onEditTask: (task: Task) => void;
}) {
  return (
    <Surface glass="liquid" className="p-4">
      <h2 className="text-sm font-medium capitalize">{longDate(date)}</h2>
      {holidaysOn(toISODate(date)).length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {holidaysOn(toISODate(date)).map((h) => (
            <span
              key={h.name}
              className="rounded-full bg-overdue/10 px-2 py-0.5 text-[11px] font-medium text-overdue"
            >
              {h.name}
            </span>
          ))}
        </div>
      )}
      {items.length === 0 && tasks.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">Nada agendado.</p>
      ) : items.length === 0 ? null : (
        <ul className="mt-3 space-y-2">
          {items.map((e) => (
            <li
              key={e.id}
              className={cn(
                "flex items-start gap-3 border-l-2 pl-3",
                importanceOf(e.importance).border,
              )}
            >
              <div className="min-w-0 flex-1">
                <p className="num text-sm font-medium">
                  {e.start_time ?? "--:--"} — {e.title}
                </p>
                <p className="text-xs text-muted-foreground">
                  <span className={importanceOf(e.importance).text}>
                    {importanceOf(e.importance).label}
                  </span>{" "}
                  · {e.category}
                  {e.location ? ` · ${e.location}` : ""} · {e.duration_min}min
                  {e.reminder_min !== null ? ` · lembrete ${e.reminder_min}min antes` : ""}
                </p>
                {e.description && (
                  <p className="mt-1 text-xs text-muted-foreground">{e.description}</p>
                )}
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Editar compromisso ${e.title}`}
                onClick={() => onEdit(e)}
              >
                <Pencil className="size-4" />
              </Button>
              <AlarmButton date={e.date} time={e.start_time} title={e.title} />
              <Button
                variant="ghost"
                size="icon"
                aria-label="Excluir"
                onClick={() => onRemove(e.id)}
              >
                <Trash2 className="size-4 text-muted-foreground" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {tasks.length > 0 && (
        <ul className="mt-3 space-y-2">
          {tasks.map((t) => (
            <li
              key={t.id}
              className="flex items-start gap-3 border-l-2 border-muted-foreground/40 pl-3"
            >
              <div className="min-w-0 flex-1">
                <p
                  className={cn(
                    "num text-sm font-medium",
                    t.done && "text-muted-foreground line-through",
                  )}
                >
                  {t.due_time ?? "--:--"} — {t.title}
                </p>
                <p className="text-xs text-muted-foreground">
                  Tarefa · {t.category} · prioridade {t.priority}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Editar tarefa ${t.title}`}
                onClick={() => onEditTask(t)}
              >
                <Pencil className="size-4" />
              </Button>
              {!t.done && <AlarmButton date={t.due_date} time={t.due_time} title={t.title} />}
            </li>
          ))}
        </ul>
      )}
    </Surface>
  );
}

export { EmptyState };

function YearView({
  year,
  marked,
  onPick,
}: {
  year: number;
  marked: Map<string, string>;
  onPick: (iso: string) => void;
}) {
  const today = toISODate();
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3">
      {MONTHS.map((label, m) => {
        const first = new Date(year, m, 1);
        const total = new Date(year, m + 1, 0).getDate();
        const cells: (number | null)[] = [
          ...Array.from({ length: first.getDay() }, () => null),
          ...Array.from({ length: total }, (_, i) => i + 1),
        ];
        const isCurrentMonth = new Date().getFullYear() === year && new Date().getMonth() === m;
        return (
          <div key={label} className="[content-visibility:auto] [contain-intrinsic-size:auto_220px]">
            <p
              className={cn(
                "mb-1.5 text-sm font-semibold",
                isCurrentMonth ? "text-primary" : "text-foreground",
              )}
            >
              {label}
            </p>
            <div className="grid grid-cols-7 gap-y-0.5 text-center text-[10px] text-muted-foreground">
              {WEEKDAYS.map((w, i) => (
                <span key={i}>{w[0]}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-y-0.5 text-center">
              {cells.map((day, i) => {
                if (day === null) return <span key={`e${i}`} />;
                const iso = toISODate(new Date(year, m, day));
                const tone = marked.get(iso);
                const holiday = holidaysOn(iso).length > 0;
                return (
                  <button
                    key={iso}
                    onClick={() => onPick(iso)}
                    title={holidaysOn(iso)
                      .map((h) => h.name)
                      .join(" · ")}
                    className={cn(
                      "plain-control num mx-auto flex size-5 items-center justify-center rounded-full text-[11px]",
                      iso === today
                        ? "bg-primary font-semibold text-primary-foreground"
                        : holiday
                          ? "font-semibold text-overdue"
                          : tone
                            ? `font-semibold ${tone}`
                            : "text-foreground",
                    )}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
