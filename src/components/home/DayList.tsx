import { useEffect, useRef, useState, type ReactNode } from "react";
import { CalendarDays, Pencil } from "lucide-react";

import { AlarmButton } from "@/components/AlarmButton";
import { SharedTaskIcon } from "@/components/SharedTaskIcon";
import { Surface } from "@/components/Surface";
import type { Task } from "@/lib/planner";
import { cn } from "@/lib/utils";

/** Heights set here because every row is placed by transform, so it can glide to its group. */
const ROW = 62;
const HEADING = 40;
/** How long a touched row stays lifted (ms): until it has passed the others and is settling in. */
const LIFT = 820;

type DayEvent = { id: string; title: string; date: string; start_time: string | null };

/**
 * The day in one card: commitments and open tasks first, finished tasks under "Feitas".
 * A checked task lifts into a green glass capsule and glides to "Feitas" while the other rows
 * step back (styles: `.day-list`). It is all transitions, so quick taps blend, never restart.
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
  // The tasks on the move, and which way each one goes.
  const [moving, setMoving] = useState<Record<string, "check" | "uncheck">>({});
  // The check is seen before the row leaves; a second quick tap must not hold the first row back.
  const [wait, setWait] = useState(false);
  const timers = useRef(new Map<string, number>());
  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((timer) => window.clearTimeout(timer));
  }, []);
  const busy = Object.keys(moving).length > 0;

  const open = tasks.filter((t) => !t.done);
  const finished = tasks.filter((t) => t.done);
  const pending = events.length + open.length;
  const headingTop = pending * ROW;
  const height = (pending + finished.length) * ROW + (finished.length > 0 ? HEADING : 0);

  const toggle = (task: Task) => {
    window.clearTimeout(timers.current.get(task.id));
    setWait(!task.done && !busy);
    setMoving((now) => ({ ...now, [task.id]: task.done ? "uncheck" : "check" }));
    timers.current.set(
      task.id,
      window.setTimeout(() => {
        timers.current.delete(task.id);
        setMoving(({ [task.id]: _, ...rest }) => rest);
      }, LIFT),
    );
    onToggleTask(task);
  };

  return (
    <Surface glass="liquid">
      <ul
        className="day-list"
        data-moving={busy || undefined}
        data-wait={wait || undefined}
        style={{ height }}
      >
        <li
          aria-hidden="true"
          className="day-heading"
          data-first={pending === 0}
          style={{
            transform: `translateY(${headingTop}px)`,
            // Out of the way while a row passes over it.
            opacity: finished.length === 0 ? 0 : !busy ? 1 : finished.length === 1 ? 0 : 0.14,
          }}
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
              moving={moving[task.id]}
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
              {/* Fades in place when done: taking it out would make the name jump. */}
              <span className="day-alarm" inert={task.done}>
                <AlarmButton floating date={task.due_date} time={task.due_time} title={task.title} />
              </span>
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
  moving,
  children,
}: {
  top: number;
  first: boolean;
  title: string;
  time: string | null;
  done?: boolean;
  moving?: "check" | "uncheck" | undefined;
  /** The lead (check or icon), then the actions. */
  children: [ReactNode, ...ReactNode[]];
}) {
  const [lead, ...actions] = children;
  return (
    <li
      className="day-row"
      data-first={first}
      data-done={done}
      data-moving={moving}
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
