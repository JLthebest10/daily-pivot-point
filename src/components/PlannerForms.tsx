import { useState } from "react";
import {
  AlarmClock,
  Bell,
  CalendarDays,
  Clock,
  Flag,
  Hourglass,
  MapPin,
  Repeat,
  Star,
  Tag,
  UserPlus,
} from "lucide-react";
import { db, useSave } from "@/lib/db";
import { toISODate } from "@/lib/format";
import { type Task, type EventRow, isReceivedTask, shouldOpenReminder } from "@/lib/planner";
import {
  FormSheet,
  SheetForm,
  SheetDate,
  SheetGroup,
  SheetNote,
  SheetRow,
  SheetSelect,
  SheetSwitch,
  SheetTime,
  useSheet,
} from "@/components/FormSheet";
import { openReminder } from "@/components/AlarmButton";
import { REPEAT_OPTIONS } from "@/lib/recurrence";
import { IMPORTANCE } from "@/lib/importance";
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
  { value: "", label: "Sem lembrete" },
  { value: "0", label: "No horário" },
  { value: "5", label: "5 min antes" },
  { value: "15", label: "15 min antes" },
  { value: "30", label: "30 min antes" },
  { value: "60", label: "1 hora antes" },
  { value: "1440", label: "1 dia antes" },
];

const OTHER = "\0other";

/** The usual categories, the one already in use, and room to write another. */
function CategoryRow({
  value,
  onChange,
  free,
}: {
  value: string;
  onChange: (v: string) => void;
  free?: boolean;
}) {
  const [writing, setWriting] = useState(false);
  const names = value && !CATEGORIES.includes(value) ? [...CATEGORIES, value] : CATEGORIES;
  return (
    <SheetRow icon={Tag} label="Categoria">
      {writing ? (
        <input
          autoFocus
          value={value}
          placeholder="Nome da categoria"
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <SheetSelect
          value={value}
          options={[
            ...names.map((name) => ({ value: name, label: name })),
            ...(free ? [{ value: OTHER, label: "Outra…" }] : []),
          ]}
          onChange={(v) => {
            if (v === OTHER) setWriting(true);
            onChange(v === OTHER ? "" : v);
          }}
        />
      )}
    </SheetRow>
  );
}

export function TaskForm({ task, onClose }: { task?: Task | null; onClose: () => void }) {
  const save = useSave("tasks", "Tarefa salva");
  const { open, onOpenChange } = useSheet(onClose);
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
        else if (shareEmail)
          toast.success(`Se ${shareEmail} tiver conta no Cerebrum, a tarefa vai aparecer lá.`);
        else toast.success("A tarefa não está mais compartilhada.");
        void qc.invalidateQueries({ queryKey: ["tasks"] });
      }
      onOpenChange(false);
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
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={task ? "Editar tarefa" : "Nova tarefa"}
    >
      <SheetForm onSubmit={submit} saving={save.isPending}>
        <SheetGroup>
          <input
            className="sheet-name"
            aria-label="Nome"
            placeholder="O que você precisa fazer?"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
          />
        </SheetGroup>
        <SheetGroup>
          <SheetRow icon={CalendarDays} label="Data">
            <SheetDate
              value={form.due_date}
              onChange={(e) => setForm({ ...form, due_date: e.target.value })}
            />
          </SheetRow>
          <SheetRow icon={Clock} label="Horário">
            <SheetTime
              value={form.due_time}
              onChange={(e) => setForm({ ...form, due_time: e.target.value })}
            />
          </SheetRow>
          <SheetRow icon={AlarmClock} label="Alarme no iPhone">
            <SheetSwitch
              checked={form.add_alarm}
              onChange={(v) => setForm({ ...form, add_alarm: v })}
            />
          </SheetRow>
        </SheetGroup>
        <SheetGroup>
          <SheetRow icon={Flag} label="Prioridade">
            <SheetSelect
              value={form.priority}
              options={PRIORITIES}
              onChange={(v) => setForm({ ...form, priority: v })}
            />
          </SheetRow>
          <CategoryRow
            free
            value={form.category}
            onChange={(v) => setForm({ ...form, category: v })}
          />
        </SheetGroup>
        {received ? (
          <SheetNote>Outra pessoa compartilhou esta tarefa com você.</SheetNote>
        ) : (
          <SheetGroup>
            <SheetRow icon={UserPlus} label="Compartilhar">
              <input
                type="email"
                placeholder="e-mail da pessoa"
                value={form.share_email}
                onChange={(e) => setForm({ ...form, share_email: e.target.value })}
              />
            </SheetRow>
          </SheetGroup>
        )}
        <SheetGroup>
          <textarea
            rows={2}
            aria-label="Observação"
            placeholder="Observação"
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
          />
        </SheetGroup>
      </SheetForm>
    </FormSheet>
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
  const { open, onOpenChange } = useSheet(onClose);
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
      onOpenChange(false);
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
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={event ? "Editar compromisso" : "Novo compromisso"}
    >
      <SheetForm onSubmit={submit} saving={save.isPending}>
        {event && event.repeat !== "none" && (
          <SheetNote>As alterações valem para todo o compromisso recorrente.</SheetNote>
        )}
        <SheetGroup>
          <input
            className="sheet-name"
            aria-label="Título"
            placeholder="Qual é o compromisso?"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
          />
        </SheetGroup>
        <SheetGroup>
          <SheetRow icon={CalendarDays} label="Data">
            <SheetDate
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              required
            />
          </SheetRow>
          <SheetRow icon={Clock} label="Horário">
            <SheetTime
              value={form.start_time}
              onChange={(e) => setForm({ ...form, start_time: e.target.value })}
            />
          </SheetRow>
          <SheetRow icon={AlarmClock} label="Alarme no iPhone">
            <SheetSwitch
              checked={form.add_alarm}
              onChange={(v) => setForm({ ...form, add_alarm: v })}
            />
          </SheetRow>
          <SheetRow icon={Hourglass} label="Duração (min)">
            <input
              type="number"
              inputMode="numeric"
              min={5}
              value={form.duration_min}
              onChange={(e) => setForm({ ...form, duration_min: Number(e.target.value) })}
            />
          </SheetRow>
        </SheetGroup>
        <SheetGroup>
          <SheetRow icon={Repeat} label="Repetição">
            <SheetSelect
              value={form.repeat}
              options={REPEAT_OPTIONS}
              onChange={(v) => setForm({ ...form, repeat: v })}
            />
          </SheetRow>
          <SheetRow icon={Bell} label="Lembrete">
            <SheetSelect
              value={form.reminder_min}
              options={REMINDERS}
              onChange={(v) => setForm({ ...form, reminder_min: v })}
            />
          </SheetRow>
          <SheetRow icon={Star} label="Importância">
            <SheetSelect
              value={form.importance}
              options={IMPORTANCE}
              onChange={(v) => setForm({ ...form, importance: v })}
            />
          </SheetRow>
          <CategoryRow value={form.category} onChange={(v) => setForm({ ...form, category: v })} />
        </SheetGroup>
        <SheetGroup>
          <SheetRow icon={MapPin} label="Local">
            <input
              placeholder="Opcional"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </SheetRow>
        </SheetGroup>
        <SheetGroup>
          <textarea
            rows={2}
            aria-label="Descrição"
            placeholder="Descrição"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </SheetGroup>
      </SheetForm>
    </FormSheet>
  );
}
