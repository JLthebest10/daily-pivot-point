import { useEffect, useState } from "react";
import { CalendarDays, Clock, Ruler, Smile, Tag, Target } from "lucide-react";
import { useSave } from "@/lib/db";
import type { Habit } from "@/lib/habits";
import { toISODate } from "@/lib/format";
import {
  FormSheet,
  SheetDate,
  SheetDays,
  SheetForm,
  SheetGroup,
  SheetInput,
  SheetName,
  SheetRow,
  SheetSegments,
  SheetSelect,
  SheetText,
  SheetTime,
} from "@/components/FormSheet";

export const HABIT_ICONS = ["💧", "🏋️", "📚", "🧘", "🧹", "💻", "🌙", "🍎", "🚶", "✍️"];
export const HABIT_CATEGORIES = ["Saúde", "Treino", "Estudo", "Casa", "Trabalho", "Mente", "Geral"];

const empty = {
  name: "",
  icon: "💧",
  category: "Geral",
  color: "sage",
  days: [0, 1, 2, 3, 4, 5, 6],
  time: "",
  target: 1,
  unit: "",
  note: "",
  schedule_type: "weekly",
  anchor_date: "",
};


export function HabitForm({
  open,
  onOpenChange,
  habit,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  habit?: Habit | null;
}) {
  const save = useSave("habits", habit ? "Hábito atualizado" : "Hábito criado");
  const [form, setForm] = useState({ ...empty });

  useEffect(() => {
    if (!open) return;
    setForm(
      habit
        ? {
            name: habit.name,
            icon: habit.icon,
            category: habit.category,
            color: habit.color,
            days: habit.days,
            time: habit.time ?? "",
            target: Number(habit.target),
            unit: habit.unit ?? "",
            note: habit.note ?? "",
            schedule_type: habit.schedule_type === "interval" ? "interval" : "weekly",
            anchor_date: habit.anchor_date ?? "",
          }
        : { ...empty },
    );
  }, [open, habit]);


  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const interval = form.schedule_type === "interval";
    if (!form.name.trim() || (!interval && form.days.length === 0)) return;
    const icon = form.icon.trim() || "⭐";
    await save.mutateAsync({
      ...(habit ? { id: habit.id } : {}),
      name: form.name.trim(),
      icon,
      category: form.category,
      color: form.color,
      days: interval ? [0, 1, 2, 3, 4, 5, 6] : form.days,
      time: form.time || null,
      target: form.target || 1,
      unit: form.unit || null,
      note: form.note || null,
      schedule_type: interval ? "interval" : "weekly",
      interval_days: 2,
      anchor_date: interval ? form.anchor_date || toISODate() : null,
    });
    onOpenChange(false);
  }


  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={habit ? "Editar hábito" : "Novo hábito"}
    >
      <SheetForm saving={save.isPending} onSubmit={submit}>
        <SheetName
          label="Qual é o hábito?"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
        />
        <SheetGroup>
          <SheetInput
            icon={Smile}
            label="Ícone"
            value={form.icon}
            onChange={(e) => setForm({ ...form, icon: Array.from(e.target.value)[0] ?? "" })}
            placeholder="Emoji"
            maxLength={4}
            autoComplete="off"
          />
          <div className="sheet-picks" role="group" aria-label="Sugestões de ícone">
            {HABIT_ICONS.map((i) => (
              <button
                key={i}
                type="button"
                aria-pressed={form.icon === i}
                onClick={() => setForm({ ...form, icon: i })}
              >
                {i}
              </button>
            ))}
          </div>
        </SheetGroup>
        <SheetGroup>
          <SheetSegments
            label="Frequência"
            value={form.schedule_type}
            options={[
              ["weekly", "Dias da semana"],
              ["interval", "Dia sim, dia não"],
            ]}
            onChange={(schedule_type) => setForm({ ...form, schedule_type })}
          />
          {form.schedule_type === "interval" ? (
            <SheetRow icon={CalendarDays} label="Começar em">
              <SheetDate
                value={form.anchor_date || toISODate()}
                onChange={(e) => setForm({ ...form, anchor_date: e.target.value })}
              />
            </SheetRow>
          ) : (
            <SheetDays value={form.days} onChange={(days) => setForm({ ...form, days })} />
          )}
        </SheetGroup>
        <SheetGroup>
          <SheetRow icon={Clock} label="Horário">
            <SheetTime
              value={form.time}
              onChange={(e) => setForm({ ...form, time: e.target.value })}
            />
          </SheetRow>
          <SheetRow icon={Tag} label="Categoria">
            <SheetSelect
              value={form.category}
              options={HABIT_CATEGORIES}
              onChange={(v) => setForm({ ...form, category: v })}
            />
          </SheetRow>
        </SheetGroup>
        <SheetGroup>
          <SheetInput
            icon={Target}
            label="Meta diária"
            type="number"
            inputMode="decimal"
            min={1}
            step="any"
            value={form.target}
            onChange={(e) => setForm({ ...form, target: Number(e.target.value) })}
          />
          <SheetInput
            icon={Ruler}
            label="Unidade"
            placeholder="litros, páginas…"
            value={form.unit}
            onChange={(e) => setForm({ ...form, unit: e.target.value })}
          />
        </SheetGroup>
        <SheetText
          label="Observação"
          value={form.note}
          onChange={(e) => setForm({ ...form, note: e.target.value })}
        />
      </SheetForm>
    </FormSheet>
  );
}
