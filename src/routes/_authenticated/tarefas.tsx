import { TaskForm } from "@/components/PlannerForms";
import { isReceivedTask, type Task } from "@/lib/planner";
import { useProfile } from "@/hooks/use-profile";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Trash2, Pencil } from "lucide-react";
import { db, useList, useRemove, useSave } from "@/lib/db";
import { fromISODate } from "@/lib/format";
import { Button } from "@/components/ui/button";

import { EmptyState, ErrorNote, LoadingList, PageHeader } from "@/components/ui-kit";
import { cn } from "@/lib/utils";
import { AlarmButton } from "@/components/AlarmButton";

export const Route = createFileRoute("/_authenticated/tarefas")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Tarefas — Cerebrum" },
      { name: "description", content: "Suas tarefas com prioridade, prazo e categoria." },
      { property: "og:title", content: "Tarefas — Cerebrum" },
      { property: "og:description", content: "Suas tarefas com prioridade, prazo e categoria." },
    ],
  }),
  component: TasksPage,
});

function TasksPage() {
  const all = useList<Task>("tasks", { order: { column: "created_at", ascending: false } });
  const save = useSave("tasks");
  const remove = useRemove("tasks", "Tarefa excluída");
  const { data: profile } = useProfile();
  const qc = useQueryClient();
  // Only the owner can delete; whoever received the task leaves the sharing instead.
  const leave = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await db.rpc("unshare_task", { p_task_id: id });
      if (error) throw error;
    },
    onSuccess: () => toast.success("Você saiu da tarefa compartilhada."),
    onError: (e: Error) => toast.error(e.message || "Não foi possível sair da tarefa."),
    onSettled: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });
  const removeTask = (task: Task) =>
    isReceivedTask(task, profile?.id) ? leave.mutate(task.id) : remove.mutate(task.id);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const create = () => {
    setEditing(null);
    setOpen(true);
  };
  const edit = (task: Task) => {
    setEditing(task);
    setOpen(true);
  };

  const pending = (all.data ?? []).filter((t) => !t.done);
  const done = (all.data ?? []).filter((t) => t.done);

  return (
    <>
      <PageHeader
        title="Tarefas"
        subtitle={`${pending.length} pendentes`}
        action={
          <Button onClick={create}>
            <Plus className="size-4" /> Nova
          </Button>
        }
      />

      <ErrorNote error={all.error} />
      {all.isLoading ? (
        <LoadingList />
      ) : (all.data ?? []).length === 0 ? (
        <EmptyState
          title="Nenhuma tarefa por aqui."
          description="Adicione sua primeira tarefa para começar."
          actionLabel="Adicionar tarefa"
          onAction={create}
        />
      ) : (
        <div className="space-y-6">
          <ul className="space-y-7 pt-2">
            {pending.map((t) => (
              <TaskRow key={t.id} task={t} received={isReceivedTask(t, profile?.id)} onToggle={save} onRemove={removeTask} onEdit={edit} />
            ))}
          </ul>
          {done.length > 0 && (
            <div>
              <h2 className="mb-3 text-sm font-medium text-muted-foreground">
                Concluídas ({done.length})
              </h2>
              <ul className="space-y-7 pt-2">
                {done.map((t) => (
                  <TaskRow key={t.id} task={t} received={isReceivedTask(t, profile?.id)} onToggle={save} onRemove={removeTask} onEdit={edit} />
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {open && <TaskForm task={editing} onClose={() => setOpen(false)} />}
    </>
  );
}

function TaskRow({
  task,
  received,
  onToggle,
  onRemove,
  onEdit,
}: {
  task: Task;
  onEdit: (task: Task) => void;
  onToggle: ReturnType<typeof useSave>;
  received: boolean;
  onRemove: (task: Task) => void;
}) {
  return (
    <li className="flex items-start gap-3.5 px-1">
      <button
        type="button"
        aria-pressed={task.done}
        aria-label={`Concluir ${task.title}`}
        onClick={() => onToggle.mutate({ id: task.id, done: !task.done })}
        className={cn("mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full border transition-colors", task.done ? "border-success/50 bg-success/15 text-success" : "border-foreground/30 text-transparent hover:border-foreground/60")}
      >
        <span aria-hidden="true">✓</span>
      </button>
      <div className="min-w-0 flex-1">
        <p className={cn("flex items-center gap-2 text-base font-medium leading-snug", task.done && "text-muted-foreground line-through")}>
          <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-full", task.priority === "alta" ? "bg-destructive" : task.priority === "media" ? "bg-foreground/50" : "bg-foreground/25")} />
          <span className="truncate">{task.title}</span>
          {task.shared_with_email && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/25 bg-white/10 px-2 py-0.5 text-[10px] font-medium text-foreground/80">👥 Compartilhada</span>
          )}
        </p>
        <p className="mt-1 pl-3.5 text-[13px] text-muted-foreground">
          {task.due_date ? fromISODate(task.due_date).toLocaleDateString("pt-BR") : "sem data"}
          {task.due_time ? ` · ${task.due_time}` : ""} · {task.category}
        </p>
      </div>
      <div className="flex shrink-0 items-center opacity-45">
        <Button
          variant="ghost"
          className="plain-control shrink-0 text-muted-foreground hover:text-foreground"
          size="icon"
          aria-label={`Editar tarefa ${task.title}`}
          onClick={() => onEdit(task)}
        >
          <Pencil className="size-4" />
        </Button>
        {!task.done && <AlarmButton floating date={task.due_date} time={task.due_time} title={task.title} />}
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
}
