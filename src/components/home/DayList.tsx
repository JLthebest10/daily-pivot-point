import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { CalendarDays, Pencil } from "lucide-react";

import { AlarmButton } from "@/components/AlarmButton";
import { SharedTaskIcon } from "@/components/SharedTaskIcon";
import { Surface } from "@/components/Surface";
import type { Task } from "@/lib/planner";
import { cn } from "@/lib/utils";

/** Heights set here because every row is placed by transform, so it can glide to its group. */
const ROW = 62;
const HEADING = 40;

type DayEvent = { id: string; title: string; date: string; start_time: string | null };

/**
 * The day in one card: commitments and open tasks first, finished tasks under "Feitas".
 * Checking a task plays the green check, then the row glides down (styles: `.day-list`).
 */
export function DayList({
  events,
  tasks,
  onToggleTask,
  onEditTask,
  onEditEvent,
}: {
  events: DayEvent[];
  tasks: Task[];
  onToggleTask: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onEditEvent: (id: string) => void;
}) {
  // The last task touched here, and which way: only that row plays the check.
  const [touched, setTouched] = useState<{ id: string; done: boolean } | null>(null);
  const timer = useRef(0);

  const open = tasks.filter((t) => !t.done);
  const finished = tasks.filter((t) => t.done);
  const pending = events.length + open.length;
  const headingTop = pending * ROW;
  const height = (pending + finished.length) * ROW + (finished.length > 0 ? HEADING : 0);

  const toggle = (task: Task) => {
    window.clearTimeout(timer.current);
    setTouched({ id: task.id, done: !task.done });
    timer.current = window.setTimeout(() => setTouched(null), 1000);
    onToggleTask(task);
  };

  return (
    <Surface glass="liquid">
      <ul className="day-list" style={{ height, "--wait": touched?.done ? "0.34s" : "0s" } as CSSProperties}>
        <li
          aria-hidden="true"
          className="day-heading"
          data-first={pending === 0}
          style={{ transform: `translateY(${headingTop}px)`, opacity: finished.length > 0 ? 1 : 0 }}
        >
          Feitas
        </li>
        {events.map((event, i) => (
          <Row key={event.id} top={i * ROW} first={i === 0} title={event.title} time={event.start_time}>
            <Lead>
              <CalendarDays className="size-[18px] text-muted-foreground" aria-label="Compromisso" />
            </Lead>
            <AlarmButton floating date={event.date} time={event.start_time} title={event.title} />
            <EditButton label={`Editar compromisso ${event.title}`} onClick={() => onEditEvent(event.id)} />
          </Row>
        ))}
        {/* Kept in one steady order: a row that changed place in the page would lose its glide. */}
        {tasks.map((task) => {
          const place = task.done ? finished.indexOf(task) : events.length + open.indexOf(task);
          return (
            <Row
              key={task.id}
              top={task.done ? headingTop + HEADING + place * ROW : place * ROW}
              first={place === 0}
              title={task.title}
              time={task.due_time}
              done={task.done}
              playing={touched?.id === task.id ? (touched.done ? "check" : "uncheck") : undefined}
            >
              <Lead>
                <button
                  type="button"
                  aria-label={`${task.done ? "Desmarcar" : "Concluir"} ${task.title}`}
                  aria-pressed={task.done}
                  onClick={() => toggle(task)}
                  className="day-check"
                >
                  <i aria-hidden="true" />
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                </button>
              </Lead>
              {task.shared_with_email && <SharedTaskIcon />}
              {!task.done && <AlarmButton floating date={task.due_date} time={task.due_time} title={task.title} />}
              <EditButton label={`Editar tarefa ${task.title}`} onClick={() => onEditTask(task)} />
            </Row>
          );
        })}
      </ul>
    </Surface>
  );
}

function Row({
  top,
  first,
  title,
  time,
  done = false,
  playing,
  children,
}: {
  top: number;
  first: boolean;
  title: string;
  time: string | null;
  done?: boolean;
  playing?: "check" | "uncheck" | undefined;
  /** The lead (check or icon), then the actions. */
  children: [ReactNode, ...ReactNode[]];
}) {
  const [lead, ...actions] = children;
  return (
    <li
      className="day-row"
      data-first={first}
      data-done={done}
      data-playing={playing}
      style={{ transform: `translateY(${top}px)` }}
    >
      {lead}
      <span className="ml-2 min-w-0 flex-1 text-sm">
        <span className="day-name">
          <span className="block truncate">{title}</span>
        </span>
        {time && <span className="num block text-xs text-muted-foreground">{time.slice(0, 5)}</span>}
      </span>
      {actions.map((action, i) => (
        <span key={i} className="contents">
          {action}
        </span>
      ))}
    </li>
  );
}

function Lead({ children }: { children: ReactNode }) {
  return <span className="flex size-7 shrink-0 items-center justify-center">{children}</span>;
}

function EditButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn(
        "inline-flex size-9 shrink-0 items-center justify-center rounded-full border-0 bg-transparent text-muted-foreground shadow-none backdrop-filter-none transition-[color,transform]",
        "hover:text-foreground active:scale-90 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
      )}
    >
      <Pencil className="size-[18px]" />
    </button>
  );
}
