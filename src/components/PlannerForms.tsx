import { useState } from "react";
import { db, useSave } from "@/lib/db";
import { toISODate } from "@/lib/format";
import { type Task, type EventRow, isReceivedTask, shouldOpenReminder } from "@/lib/planner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Field, FormModal } from "@/components/ui-kit";
import { AlarmToggle } from "@/components/AlarmToggle";
import { openReminder } from "@/components/AlarmButton";
import { REPEAT_OPTIONS } from "@/lib/recurrence";
import { IMPORTANCE } from "@/lib/importance";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { useProfile } from "@/hooks/use-profile";
const PRIORITIES = [
  { value: "baixa", label: "Baixa" },
  { value: "media", label: "Média" },
  { value: "alta", label: "Alta" },
];

const CATEGORIES = ["Trabalho", "Treino", "Faculdade", "Saúde", "Pessoal", "Geral"];
const REMINDERS = [
  { value: "0", label: "No horário" },
  { value: "5", label: "5 min antes" },
  { value: "15", label: "15 min antes" },
  { value: "30", label: "30 min antes" },
  { value: "60", label: "1 hora antes" },
  { value: "1440", label: "1 dia antes" },
];

export function TaskForm({ task, onClose }: { task?: Task | null; onClose: () => void }) {
  const save = useSave("tasks", "Tarefa salva");
  const qc = useQueryClient();
  const { data: profile } = useProfile();
  const received = isReceivedTask(task, profile?.id);
  const [form, setForm] = useState({
    title: task?.title ?? "",
    due_date: task ? (task.due_date ?? "") : toISODate(),
    due_time: task?.due_time ?? "",
    priority: task?.priority ?? "media",
    category: task?.category ?? "Geral",
    note: task?.note ?? "",
    add_alarm: task?.add_alarm ?? false,
    share_email: task?.shared_with_email ?? "",
  });
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (form.add_alarm && (!form.due_date || !form.due_time)) {
      toast.error("Para adicionar alarme, preencha a data e o horário.");
      return;
    }
    const title = form.title.trim();
    if (!title) {
      toast.error("Preencha o nome.");
      return;
    }
    try {
      const saved = await save.mutateAsync({
        ...(task ? { id: task.id } : {}),
        title,
        add_alarm: form.add_alarm,
        due_date: form.due_date || null,
        due_time: form.due_time || null,
        priority: form.priority,
        category: form.category || "Geral",
        note: form.note || null,
      });
      const shareEmail = form.share_email.trim().toLowerCase();
      if (!received && shareEmail !== (task?.shared_with_email ?? "")) {
        const p_task_id = (saved as { id: string }).id;
        const { error } = shareEmail
          ? await db.rpc("share_task", { p_task_id, p_email: shareEmail })
          : await db.rpc("unshare_task", { p_task_id });
        if (error) toast.error(error.message || "Não foi possível mudar o compartilhamento.");
        // Never says whether the e-mail has an account.
        else if (shareEmail) toast.success(`Se ${shareEmail} tiver conta no Cerebrum, a tarefa vai aparecer lá.`);
        else toast.success("A tarefa não está mais compartilhada.");
        void qc.invalidateQueries({ queryKey: ["tasks"] });
      }
      onClose();
      if (
        shouldOpenReminder(
          form.add_alarm,
          form.due_date,
          form.due_time,
          title,
          task
            ? {
                enabled: task.add_alarm,
                date: task.due_date,
                time: task.due_time,
                title: task.title,
              }
            : undefined,
        )
      )
        openReminder(form.due_date, form.due_time, title);
    } catch {
      /* useSave displays the error; keep the form open for retry. */
    }
  }

  return (
    <FormModal
      open
      onOpenChange={(v) => {
        if (!v && !save.isPending) onClose();
      }}
      title={task ? "Editar tarefa" : "Nova tarefa"}
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nome">
          <Input
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
          />
        </Field>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Data">
            <Input
              type="date"
              value={form.due_date}
              onChange={(e) => setForm({ ...form, due_date: e.target.value })}
            />
          </Field>
          <Field label="Horário (opcional)">
            <Input
              type="time"
              value={form.due_time}
              onChange={(e) => setForm({ ...form, due_time: e.target.value })}
            />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Prioridade">
            <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PRIORITIES.map((p) => (
                  <SelectItem key={p.value} value={p.value}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Categoria">
            <Input
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            />
          </Field>
        </div>
        <AlarmToggle
          checked={form.add_alarm}
          onChange={(v) => setForm({ ...form, add_alarm: v })}
        />
        {received ? (
          <p className="text-sm text-muted-foreground">Outra pessoa compartilhou esta tarefa com você.</p>
        ) : (
          <Field label="Compartilhar com (e-mail no Cerebrum, opcional)">
            <Input
              type="email"
              placeholder="pessoa@email.com"
              value={form.share_email}
              onChange={(e) => setForm({ ...form, share_email: e.target.value })}
            />
          </Field>
        )}
        <Field label="Observação">
          <Textarea
            rows={2}
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
          />
        </Field>
        <Button
          variant="outline"
          type="button"
          className="w-full"
          disabled={save.isPending}
          onClick={onClose}
        >
          Cancelar
        </Button>
        <Button type="submit" className="w-full" disabled={save.isPending}>
          {save.isPending ? "Salvando…" : task ? "Salvar alterações" : "Salvar tarefa"}
        </Button>
      </form>
    </FormModal>
  );
}

export function EventForm({
  event,
  onClose,
  date = toISODate(),
}: {
  event?: EventRow | null;
  onClose: () => void;
  date?: string;
}) {
  const save = useSave("events", "Compromisso salvo");
  const [form, setForm] = useState({
    title: event?.title ?? "",
    date: event?.date ?? date,
    start_time: event ? (event.start_time ?? "") : "09:00",
    duration_min: event?.duration_min ?? 60,
    location: event?.location ?? "",
    description: event?.description ?? "",
    category: event?.category ?? "Geral",
    repeat: event?.repeat ?? "none",
    reminder_min: event ? (event.reminder_min === null ? "" : String(event.reminder_min)) : "15",
    importance: event?.importance ?? "normal",
    add_alarm: event?.add_alarm ?? false,
  });
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (form.add_alarm && (!form.date || !form.start_time)) {
      toast.error("Para adicionar alarme, preencha a data e a hora.");
      return;
    }
    const title = form.title.trim();
    if (!title) {
      toast.error("Preencha o nome.");
      return;
    }
    try {
      const saved = await save.mutateAsync({
        ...(event ? { id: event.id } : {}),
        title,
        add_alarm: form.add_alarm,
        date: form.date,
        start_time: form.start_time || null,
        duration_min: Number(form.duration_min) || 60,
        location: form.location || null,
        description: form.description || null,
        category: form.category,
        color: event?.color ?? "sage",
        repeat: form.repeat,
        importance: form.importance,
        reminder_min: form.reminder_min === "" ? null : Number(form.reminder_min),
      });
      onClose();
      if (
        shouldOpenReminder(
          form.add_alarm,
          form.date,
          form.start_time,
          title,
          event
            ? {
                enabled: event.add_alarm,
                date: event.date,
                time: event.start_time,
                title: event.title,
              }
            : undefined,
        )
      )
        openReminder(form.date, form.start_time, title);
    } catch {
      /* useSave displays the error; keep the form open for retry. */
    }
  }

  return (
    <FormModal
      open
      onOpenChange={(v) => {
        if (!v && !save.isPending) onClose();
      }}
      title={event ? "Editar compromisso" : "Novo compromisso"}
    >
      {event && event.repeat !== "none" && (
        <p className="text-xs text-muted-foreground">
          As alterações valem para todo o compromisso recorrente.
        </p>
      )}
      <form onSubmit={submit} className="space-y-4">
        <Field label="Título">
          <Input
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
          />
        </Field>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Data">
            <Input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              required
            />
          </Field>
          <Field label="Hora">
            <Input
              type="time"
              value={form.start_time}
              onChange={(e) => setForm({ ...form, start_time: e.target.value })}
            />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Duração (min)">
            <Input
              type="number"
              min={5}
              value={form.duration_min}
              onChange={(e) => setForm({ ...form, duration_min: Number(e.target.value) })}
            />
          </Field>
          <Field label="Local">
            <Input
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Categoria">
            <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Repetição">
            <Select value={form.repeat} onValueChange={(v) => setForm({ ...form, repeat: v })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REPEAT_OPTIONS.map((r) => (
                  <SelectItem key={r.value} value={r.value}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
        <Field label="Nível de importância">
          <Select
            value={form.importance}
            onValueChange={(v) => setForm({ ...form, importance: v })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {IMPORTANCE.map((i) => (
                <SelectItem key={i.value} value={i.value}>
                  <span className="flex items-center gap-2">
                    <span className={cn("size-2 rounded-full", i.dot)} />
                    {i.label}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Lembrete">
          <Select
            value={form.reminder_min || "none"}
            onValueChange={(v) => setForm({ ...form, reminder_min: v === "none" ? "" : v })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sem lembrete</SelectItem>
              {REMINDERS.map((r) => (
                <SelectItem key={r.value} value={r.value}>
                  {r.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <AlarmToggle
          checked={form.add_alarm}
          onChange={(v) => setForm({ ...form, add_alarm: v })}
        />
        <Field label="Descrição">
          <Textarea
            rows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </Field>
        <Button
          variant="outline"
          type="button"
          className="w-full"
          disabled={save.isPending}
          onClick={onClose}
        >
          Cancelar
        </Button>
        <Button type="submit" className="w-full" disabled={save.isPending}>
          {save.isPending ? "Salvando…" : event ? "Salvar alterações" : "Salvar compromisso"}
        </Button>
      </form>
    </FormModal>
  );
}
