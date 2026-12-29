import { TaskList } from "@/components/TaskList";
import { TaskForm } from "@/components/PlannerForms";
import { isReceivedTask, type Task } from "@/lib/planner";
import { useProfile } from "@/hooks/use-profile";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus } from "lucide-react";
import { db, useList, useRemove, useSave } from "@/lib/db";
import { Button } from "@/components/ui/button";

import { EmptyState, ErrorNote, LoadingList, PageHeader } from "@/components/ui-kit";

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
        <TaskList
          tasks={all.data ?? []}
          isReceived={(t) => isReceivedTask(t, profile?.id)}
          onToggle={(t) => save.mutate({ id: t.id, done: !t.done })}
          onEdit={edit}
          onRemove={removeTask}
        />
      )}

      {open && <TaskForm task={editing} onClose={() => setOpen(false)} />}
    </>
  );
}
