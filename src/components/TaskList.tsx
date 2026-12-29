import { memo, useCallback, useEffect, useRef, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";

import { AlarmButton } from "@/components/AlarmButton";
import { SharedTaskIcon } from "@/components/SharedTaskIcon";
import { TaskCheck } from "@/components/TaskCheck";
import { Button } from "@/components/ui/button";
import { useGlidingRows } from "@/hooks/use-gliding-rows";
import { fromISODate } from "@/lib/format";
import type { Task } from "@/lib/planner";
import { cn } from "@/lib/utils";

/** Heights set here because every row is placed by `translate`, so it can glide to its group. */
const ROW = 74;
const HEADING = 58;
/** As in the day's list on Hoje, at the quicker pace of `.task-list`. */
const LIFT = 615;

/**
 * All tasks: the open ones, then "Concluídas". A checked task glides down in a green glass
 * capsule, as on Hoje. Rows are placed with `translate`, never `transform`: the wave between
 * modules animates their `transform`.
 */
export function TaskList({
  tasks,
  isReceived,
  onToggle,
  onEdit,
  onRemove,
}: {
  tasks: Task[];
  isReceived: (task: Task) => boolean;
  onToggle: (task: Task) => void;
  onEdit: (task: Task) => void;
  onRemove: (task: Task) => void;
}) {
  const list = useRef<HTMLUListElement>(null);
  const { moving, wait, busy, touch } = useGlidingRows(LIFT);
  // The part of the list around the screen, as of the last touch: only that part glides.
  const [near, setNear] = useState(() => ({ from: 0, to: window.innerHeight }));

  const open = tasks.filter((t) => !t.done);
  const finished = tasks.filter((t) => t.done);
  const headingTop = open.length * ROW;
  const height = tasks.length * ROW + (finished.length > 0 ? HEADING : 0);
  const places = new Map<string, number>();
  open.forEach((t, i) => places.set(t.id, i * ROW));
  finished.forEach((t, i) => places.set(t.id, headingTop + HEADING + i * ROW));

  const latest = useRef({ touch, onToggle, onEdit, onRemove });
  useEffect(() => {
    latest.current = { touch, onToggle, onEdit, onRemove };
  });
  const toggle = useCallback((task: Task) => {
    const top = list.current?.getBoundingClientRect().top ?? 0;
    setNear({ from: -top - ROW * 3, to: window.innerHeight - top + ROW * 2 });
    latest.current.touch(task.id, task.done);
    latest.current.onToggle(task);
  }, []);
  const edit = useCallback((task: Task) => latest.current.onEdit(task), []);
  const drop = useCallback((task: Task) => latest.current.onRemove(task), []);

  return (
    <ul
      ref={list}
      className="day-list task-list -mt-1.5"
      data-moving={busy || undefined}
      data-wait={wait || undefined}
      style={{ height }}
    >
      <li
        className="day-heading"
        aria-hidden={finished.length === 0 || undefined}
        style={{
          translate: `0 ${headingTop}px`,
          // Out of the way while a row passes over it.
          opacity: finished.length === 0 ? 0 : !busy ? 1 : finished.length === 1 ? 0 : 0.14,
        }}
      >
        <h2>Concluídas ({finished.length})</h2>
      </li>
      {/* Kept in one steady order: a row that changed place in the page would lose its glide. */}
      {tasks.map((task) => {
        const top = places.get(task.id) ?? 0;
        return (
          <Row
            key={task.id}
            task={task}
            top={top}
            moving={moving[task.id]}
            still={!moving[task.id] && (top < near.from || top > near.to)}
            received={isReceived(task)}
            onToggle={toggle}
            onEdit={edit}
            onRemove={drop}
          />
        );
      })}
    </ul>
  );
}

/** Memoised: a tap redraws the rows that change, not the whole list. */
const Row = memo(function Row({
  task,
  top,
  moving,
  still,
  received,
  onToggle,
  onEdit,
  onRemove,
}: {
  task: Task;
  top: number;
  moving: "check" | "uncheck" | undefined;
  still: boolean;
  received: boolean;
  onToggle: (task: Task) => void;
  onEdit: (task: Task) => void;
  onRemove: (task: Task) => void;
}) {
  return (
    <li
      className="day-row"
      data-done={task.done}
      data-moving={moving}
      data-still={still || undefined}
      style={{ translate: `0 ${top}px` }}
    >
      <TaskCheck title={task.title} done={task.done} onClick={() => onToggle(task)} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 text-base font-medium leading-snug">
          <span
            aria-hidden="true"
            className={cn(
              "size-1.5 shrink-0 rounded-full",
              task.priority === "alta"
                ? "bg-destructive"
                : task.priority === "media"
                  ? "bg-foreground/50"
                  : "bg-foreground/25",
            )}
          />
          <span className="day-name">
            <span className="block truncate">{task.title}</span>
          </span>
        </div>
        <p className="mt-1 line-clamp-2 pl-3.5 text-[13px] text-muted-foreground">
          {task.due_date ? fromISODate(task.due_date).toLocaleDateString("pt-BR") : "sem data"}
          {task.due_time ? ` · ${task.due_time}` : ""} · {task.category}
        </p>
      </div>
      <div className="flex shrink-0 items-center opacity-45">
        {task.shared_with_email && <SharedTaskIcon />}
        {/* Fades in place when done: taking it out would make the name jump. */}
        <span className="day-alarm" inert={task.done}>
          <AlarmButton floating date={task.due_date} time={task.due_time} title={task.title} />
        </span>
        <Button
          variant="ghost"
          className="plain-control shrink-0 text-muted-foreground hover:text-foreground"
          size="icon"
          aria-label={`Editar tarefa ${task.title}`}
          onClick={() => onEdit(task)}
        >
          <Pencil className="size-4" />
        </Button>
        <Button
          variant="ghost"
          className="plain-control shrink-0 text-muted-foreground hover:text-foreground"
          size="icon"
          aria-label={received ? "Sair da tarefa compartilhada" : "Excluir"}
          onClick={() => onRemove(task)}
        >
          <Trash2 className="size-4 text-muted-foreground" />
        </Button>
      </div>
    </li>
  );
});
