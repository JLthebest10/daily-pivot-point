import { EventForm, TaskForm } from "@/components/PlannerForms";
import type { EventRow, Task } from "@/lib/planner";
import { createFileRoute } from "@tanstack/react-router";
import { startTransition, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";
import { ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";
import { useList, useRemove } from "@/lib/db";
import {
  MONTHS,
  WEEKDAYS,
  WEEKDAYS_FULL,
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
import { DiveStage, SlidingTabs, useDive } from "@/components/calendar-motion";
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

const VIEWS = [
  ["year", "Ano"],
  ["month", "Mês"],
  ["week", "Semana"],
  ["day", "Dia"],
] as const;
type View = (typeof VIEWS)[number][0];
const depth = (view: View) => VIEWS.findIndex(([key]) => key === view);

function CalendarPage() {
  const { date: searchDate } = Route.useSearch();
  const [cursor, setCursor] = useState(() => (searchDate ? fromISODate(searchDate) : new Date()));
  const [view, setView] = useState<View>(searchDate ? "day" : "month");
  const [selected, setSelected] = useState(searchDate ?? toISODate());

  const { stage, live, leave } = useDive(view);
  /** Switches view with the dive animation, centred on `day`. */
  const show = (next: View, day: string) => {
    if (next === view) return;
    leave(depth(next) > depth(view), day);
    setView(next);
  };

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

  return (
    <>
      <PageHeader
        title="Calendário"
        subtitle={
          view === "year"
            ? String(cursor.getFullYear())
            : view === "week"
              ? weekRange(selected)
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
        <SlidingTabs
          tabs={VIEWS}
          value={view}
          onChange={(v) => {
            if (v !== "day") return show(v, selected);
            // Tocar em "Dia" sempre volta pro dia atual, com o
            // carrossel rebobinando rápido até hoje.
            setSelected(toISODate());
            setCursor(new Date());
            show(v, toISODate());
          }}
        />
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

      <DiveStage stage={stage} live={live}>
      {events.isLoading ? (
        <LoadingList rows={4} />
      ) : view === "year" ? (
        <YearView
          year={cursor.getFullYear()}
          marked={markedDays}
          onPick={(iso) => {
            setSelected(iso);
            setCursor(fromISODate(iso));
            show("day", iso);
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
                  data-day={iso}
                  aria-label={longDate(d)}
                  aria-current={iso === toISODate() ? "date" : undefined}
                  onClick={() => {
                    setSelected(iso);
                    show("day", iso);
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
        <WeekMosaic
          selected={selected}
          itemsFor={byDate}
          tasksFor={tasksByDate}
          onPick={(iso) => {
            setSelected(iso);
            setCursor(fromISODate(iso));
            show("day", iso);
          }}
        />
      ) : (
        <DayCarousel
          selected={selected}
          onSelect={(iso) => {
            setSelected(iso);
            setCursor(fromISODate(iso));
          }}
          itemsFor={byDate}
          tasksFor={tasksByDate}
          onEdit={editEvent}
          onEditTask={setEditingTask}
          onRemove={(id) => remove.mutate(id)}
        />
      )}
      </DiveStage>

      {open && <EventForm event={editing} date={selected} onClose={() => setOpen(false)} />}
      {editingTask && <TaskForm task={editingTask} onClose={() => setEditingTask(null)} />}
    </>
  );
}


/** Monday to Sunday of the week that contains `iso`. */
function weekDays(iso: string) {
  const base = fromISODate(iso);
  const monday = addDays(base, -((base.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => toISODate(addDays(monday, i)));
}

/** "28 de dezembro a 3 de janeiro" */
function weekRange(iso: string) {
  const days = weekDays(iso);
  const [first, last] = [days[0]!, days[6]!].map(fromISODate) as [Date, Date];
  const month = (d: Date) => MONTHS[d.getMonth()]!.toLowerCase();
  const start =
    first.getMonth() === last.getMonth() ? first.getDate() : `${first.getDate()} de ${month(first)}`;
  return `${start} a ${last.getDate()} de ${month(last)}`;
}

/** Semana inteira de relance: um dia em destaque (hoje, ou segunda nas outras
 *  semanas) e os outros seis em cartões, na ordem. Tocar num dia abre a aba Dia. */
function WeekMosaic({
  selected,
  itemsFor,
  tasksFor,
  onPick,
}: {
  selected: string;
  itemsFor: (iso: string) => EventRow[];
  tasksFor: (iso: string) => Task[];
  onPick: (iso: string) => void;
}) {
  const days = weekDays(selected);
  const today = toISODate();
  const featured = days.includes(today) ? today : days[0]!;
  return (
    <div className="grid grid-cols-2 gap-2">
      {[featured, ...days.filter((iso) => iso !== featured)].map((iso) => {
        const d = fromISODate(iso);
        const big = iso === featured;
        const holidays = holidaysOn(iso).map((h) => h.name).join(" · ");
        // Pending first, then by time; anything without a time leads its group.
        const items = [
          ...itemsFor(iso).map((e) => ({ id: e.id, time: e.start_time ?? "", title: e.title, done: false })),
          ...tasksFor(iso).map((t) => ({ id: t.id, time: t.due_time ?? "", title: t.title, done: t.done })),
        ].sort((a, b) => Number(a.done) - Number(b.done) || a.time.localeCompare(b.time));
        const lines = big ? 5 : 3;
        const shown = items.length > lines ? items.slice(0, lines - 1) : items;
        return (
          <div
            key={iso}
            data-day={iso}
            className={cn(
              "relative min-w-0 rounded-xl transition-transform active:scale-[0.98]",
              big && "col-span-2",
              iso === today && "ring-1 ring-foreground/60",
            )}
          >
            <Surface
              glass="liquid"
              className={cn("h-full overflow-hidden px-3 py-2.5", big ? "min-h-[10.25rem]" : "min-h-28")}
            >
              <div className="mb-1 flex items-center gap-1.5">
                <span className={cn("num text-[22px] font-semibold leading-[26px]", holidays && "text-overdue")}>
                  {d.getDate()}
                </span>
                <span className="pt-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {WEEKDAYS[d.getDay()]}
                </span>
                {holidays && (
                  <span className="min-w-0 truncate pt-1 text-[11px] text-overdue" title={holidays}>
                    {holidays}
                  </span>
                )}
                {iso === today && (
                  <span className="ml-auto shrink-0 rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-semibold text-primary-foreground">
                    Hoje
                  </span>
                )}
              </div>
              {items.length === 0 && <p className="text-[13px] text-muted-foreground">Livre</p>}
              {shown.map((it) => (
                <p
                  key={it.id}
                  className={cn(
                    "flex min-w-0 items-baseline leading-[21px]",
                    big ? "gap-1.5 text-sm" : "gap-0.5 text-[13px]",
                    it.done && "text-muted-foreground",
                  )}
                >
                  <span className="num w-[38px] shrink-0 text-xs font-semibold opacity-80">
                    {it.time ? it.time.slice(0, 5) : <span aria-hidden>·</span>}
                  </span>
                  <span className={cn("min-w-0 truncate", it.done && "line-through")}>{it.title}</span>
                </p>
              ))}
              {items.length > lines && (
                <p className="text-[13px] leading-[21px] text-muted-foreground">+{items.length - shown.length}</p>
              )}
            </Surface>
            <button
              type="button"
              onClick={() => onPick(iso)}
              aria-label={`Abrir ${longDate(d)}`}
              className="plain-control absolute inset-0 rounded-xl focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        );
      })}
    </div>
  );
}

const CARD_GAP = 12; // px, the scroller's gap-3
const DAY_CARD_HEIGHT = "h-[max(52dvh,22rem)]";
const CAROUSEL_SPAN = 60; // days rendered each side of the anchor; recenters before running out

function DayCarousel({
  selected,
  onSelect,
  itemsFor,
  tasksFor,
  onEdit,
  onEditTask,
  onRemove,
}: {
  selected: string;
  onSelect: (iso: string) => void;
  itemsFor: (iso: string) => EventRow[];
  tasksFor: (iso: string) => Task[];
  onEdit: (event: EventRow) => void;
  onEditTask: (task: Task) => void;
  onRemove: (id: string) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const cards = useRef(new Map<string, HTMLDivElement>());
  const dots = useRef<HTMLDivElement>(null);
  const [anchor, setAnchor] = useState(selected);
  const [center, setCenter] = useState(selected);
  // Only cards near the centre get content; the rest are light placeholders. It starts
  // with the few on screen, so opening the tab stays smooth, and widens right after.
  const [reach, setReach] = useState(1);
  const [origin, setOrigin] = useState(selected);
  useEffect(() => {
    const timer = window.setTimeout(() => startTransition(() => setReach(15)), 600);
    return () => window.clearTimeout(timer);
  }, []);
  const settleTimer = useRef<number | undefined>(undefined);
  const raf = useRef(0);

  const days = useMemo(
    () =>
      Array.from({ length: CAROUSEL_SPAN * 2 + 1 }, (_, i) =>
        toISODate(addDays(fromISODate(anchor), i - CAROUSEL_SPAN)),
      ),
    [anchor],
  );

  const animating = useRef(false);
  const scrollToDay = useCallback((iso: string, smooth: boolean) => {
    const el = cards.current.get(iso);
    const box = scroller.current;
    if (!el || !box) return;
    const target = el.offsetLeft - (box.clientWidth - el.clientWidth) / 2;
    if (!smooth) {
      box.scrollTo({ left: target, behavior: "auto" });
      return;
    }
    // Rebobina rápido: animação própria curta (o smooth nativo demora
    // demais atravessando muitos dias), sem snap brigando no caminho.
    const start = box.scrollLeft;
    const dist = target - start;
    if (Math.abs(dist) < 2) return;
    const duration = Math.min(650, 260 + Math.abs(dist) / 6);
    const t0 = performance.now();
    animating.current = true;
    box.style.scrollSnapType = "none";
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      box.scrollLeft = start + dist * eased;
      if (t < 1) requestAnimationFrame(step);
      else {
        box.style.scrollSnapType = "";
        animating.current = false;
      }
    };
    requestAnimationFrame(step);
  }, []);

  // Center the selected day on mount and whenever it changes from outside
  // (arrows, month/year pick, ?date=). Scrolling itself updates `center`
  // first, so this only fires for external jumps.
  useLayoutEffect(() => {
    if (selected === center) return;
    if (!days.includes(selected)) {
      setAnchor(selected);
      setCenter(selected);
      return;
    }
    setOrigin(center); // keeps the cards being left filled while it scrolls away
    setCenter(selected);
    scrollToDay(selected, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  useLayoutEffect(() => {
    scrollToDay(center, false);
    paint();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anchor]);

  /**
   * Scale/opacity from distance to center: transform+opacity only, no blur.
   * The week dots follow the same scroll position, so they move with the finger.
   */
  const paint = useCallback(() => {
    const box = scroller.current;
    if (!box) return;
    const mid = box.scrollLeft + box.clientWidth / 2;
    let weekday = 0;
    let nearest = Infinity;
    for (const [iso, el] of cards.current) {
      const offset = (mid - el.offsetLeft - el.clientWidth / 2) / (el.clientWidth + CARD_GAP);
      if (Math.abs(offset) < nearest) {
        nearest = Math.abs(offset);
        weekday = fromISODate(iso).getDay() + offset;
      }
      const d = Math.abs(el.offsetLeft + el.clientWidth / 2 - mid) / el.clientWidth;
      const t = Math.min(d, 1);
      el.style.transform = `scale(${1 - t * 0.06})`;
      el.style.opacity = String(1 - t * 0.45);
    }
    Array.from(dots.current?.children ?? []).forEach((dot, i) => {
      // Circular distance: Saturday hands over to Sunday like any other day.
      const away = Math.abs(((weekday - i + 10.5) % 7) - 3.5);
      const active = Math.max(0, 1 - away);
      const { style } = dot as HTMLElement;
      style.width = `${6 + active * 14}px`;
      style.opacity = String(0.3 + active * 0.7);
    });
  }, []);

  const onScroll = () => {
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(paint);
    window.clearTimeout(settleTimer.current);
    settleTimer.current = window.setTimeout(() => {
      if (animating.current) return;
      const box = scroller.current;
      if (!box) return;
      const mid = box.scrollLeft + box.clientWidth / 2;
      let best: string | null = null;
      let bestDist = Infinity;
      for (const [iso, el] of cards.current) {
        const dist = Math.abs(el.offsetLeft + el.clientWidth / 2 - mid);
        if (dist < bestDist) {
          bestDist = dist;
          best = iso;
        }
      }
      if (!best) return;
      setCenter(best);
      if (best !== selected) onSelect(best);
      const idx = days.indexOf(best);
      if (idx < 14 || idx > days.length - 15) setAnchor(best);
    }, 90);
  };

  const middle = days.indexOf(center);
  const start = days.indexOf(origin);

  return (
    <div className="-mx-4">
      <div
        ref={scroller}
        data-carousel
        onScroll={onScroll}
        className="relative flex snap-x snap-mandatory gap-3 overflow-x-auto px-[9%] pb-2 pt-1"
      >
        {days.map((iso, i) => (
          <div
            key={iso}
            ref={(el) => {
              if (el) cards.current.set(iso, el);
              else cards.current.delete(iso);
            }}
            className={cn("w-[82%] shrink-0 snap-center", Math.abs(i - middle) <= 2 && "will-change-transform")}
          >
            {Math.abs(i - middle) <= reach || Math.abs(i - start) <= 1 ? (
              <DayCard
                date={fromISODate(iso)}
                items={itemsFor(iso)}
                tasks={tasksFor(iso)}
                onEdit={onEdit}
                onEditTask={onEditTask}
                onRemove={onRemove}
              />
            ) : (
              <div className={cn("rounded-xl border border-foreground/10", DAY_CARD_HEIGHT)} />
            )}
          </div>
        ))}
      </div>
      {/* One dot per weekday (Sunday first); size and opacity are set by `paint`. */}
      <div ref={dots} data-testid="day-dots" className="mt-1 flex items-center justify-center gap-1.5" aria-hidden>
        {WEEKDAYS.map((d) => (
          <span key={d} className="h-1.5 w-1.5 rounded-full bg-foreground opacity-30" />
        ))}
      </div>
    </div>
  );
}

function DayCard({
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
  const iso = toISODate(date);
  const isToday = iso === toISODate();
  const holidays = holidaysOn(iso);
  const empty = items.length === 0 && tasks.length === 0;
  return (
    <Surface
      glass="liquid"
      className={cn(
        // Fixed height: a full day scrolls inside, so the dots stay right below the card.
        "flex flex-col p-5",
        DAY_CARD_HEIGHT,
        isToday && "ring-1 ring-foreground/60",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
            {WEEKDAYS_FULL[date.getDay()]}
          </p>
          <p className="num mt-1 text-5xl font-semibold leading-none">{date.getDate()}</p>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {MONTHS[date.getMonth()]} de {date.getFullYear()}
          </p>
        </div>
        {isToday && (
          <span className="rounded-full bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground">
            Hoje
          </span>
        )}
      </div>
      {holidays.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {holidays.map((h) => (
            <span
              key={h.name}
              className="rounded-full bg-overdue/10 px-2 py-0.5 text-[11px] font-medium text-overdue"
            >
              {h.name}
            </span>
          ))}
        </div>
      )}
      {empty ? (
        <p className="mt-8 text-center text-sm text-muted-foreground">Nada agendado.</p>
      ) : (
        <ul className="mt-5 min-h-0 flex-1 space-y-1 overflow-y-auto">
          {items.map((e) => (
            <li key={e.id} className="group flex items-center gap-3 rounded-xl px-2 py-2">
              <span className="num w-12 shrink-0 text-sm font-semibold">{e.start_time ?? "--:--"}</span>
              <button
                type="button"
                onClick={() => onEdit(e)}
                className="plain-control min-w-0 flex-1 text-left"
                aria-label={`Editar compromisso ${e.title}`}
              >
                <span className="block truncate text-sm font-medium">{e.title}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  <span className={importanceOf(e.importance).text}>
                    {importanceOf(e.importance).label}
                  </span>{" "}
                  · {e.category}
                  {e.location ? ` · ${e.location}` : ""} · {e.duration_min}min
                  {e.reminder_min !== null ? ` · lembrete ${e.reminder_min}min antes` : ""}
                </span>
                {e.description && (
                  <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                    {e.description}
                  </span>
                )}
              </button>
              <span className="flex shrink-0 items-center opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
                <AlarmButton date={e.date} time={e.start_time} title={e.title} />
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Excluir"
                  onClick={() => onRemove(e.id)}
                >
                  <Trash2 className="size-4 text-muted-foreground" />
                </Button>
              </span>
            </li>
          ))}
          {tasks.map((t) => (
            <li key={t.id} className="group flex items-center gap-3 rounded-xl px-2 py-2">
              <span className="num w-12 shrink-0 text-sm font-semibold">{t.due_time ?? "--:--"}</span>
              <button
                type="button"
                onClick={() => onEditTask(t)}
                className="plain-control min-w-0 flex-1 text-left"
                aria-label={`Editar tarefa ${t.title}`}
              >
                <span
                  className={cn(
                    "block truncate text-sm font-medium",
                    t.done && "text-muted-foreground line-through",
                  )}
                >
                  {t.title}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  Tarefa · {t.category} · prioridade {t.priority}
                </span>
              </button>
              {!t.done && (
                <span className="flex shrink-0 items-center opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
                  <AlarmButton date={t.due_date} time={t.due_time} title={t.title} />
                </span>
              )}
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
                    data-day={iso}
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
