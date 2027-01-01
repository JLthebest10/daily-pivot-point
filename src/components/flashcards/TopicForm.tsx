import { useState } from "react";
import { BookOpen, CalendarDays, Flag } from "lucide-react";
import { useSave } from "@/lib/db";
import type { Topic } from "@/lib/flashcards";
import {
  SheetDate,
  SheetForm,
  SheetGroup,
  SheetInput,
  SheetName,
  SheetRow,
  SheetSelect,
  SheetText,
} from "@/components/FormSheet";

export const selectCls =
  "flex h-10 w-full rounded-md border border-input bg-background px-3 text-base md:text-sm text-foreground";

export function TopicForm({ initial, onDone }: { initial?: Topic; onDone: () => void }) {
  const save = useSave("flashcard_topics", initial ? "Assunto atualizado" : "Assunto adicionado");
  const [f, setF] = useState({
    name: initial?.name ?? "",
    category: initial?.category ?? "",
    notes: initial?.notes ?? "",
    priority: initial?.priority ?? "",
    deadline: initial?.deadline ?? "",
  });
  return (
    <SheetForm
      saving={save.isPending}
      onSubmit={async (e) => {
        e.preventDefault();
        if (!f.name.trim()) return;
        await save.mutateAsync({
          ...(initial ? { id: initial.id } : {}),
          name: f.name.trim(),
          category: f.category.trim() || null,
          notes: f.notes.trim() || null,
          priority: f.priority || null,
          deadline: f.deadline || null,
        });
        onDone();
      }}
    >
      <SheetName
        label="Nome do assunto"
        value={f.name}
        onChange={(e) => setF({ ...f, name: e.target.value })}
        maxLength={200}
        required
      />
      <SheetGroup>
        <SheetInput
          icon={BookOpen}
          label="Matéria"
          placeholder="Anatomia"
          maxLength={100}
          value={f.category}
          onChange={(e) => setF({ ...f, category: e.target.value })}
        />
        <SheetRow icon={Flag} label="Prioridade">
          <SheetSelect
            value={f.priority}
            options={[
              { value: "", label: "Escolher" },
              { value: "alta", label: "Alta" },
              { value: "media", label: "Média" },
              { value: "baixa", label: "Baixa" },
            ]}
            onChange={(v) => setF({ ...f, priority: v })}
          />
        </SheetRow>
        <SheetRow icon={CalendarDays} label="Prazo">
          <SheetDate
            value={f.deadline}
            onChange={(e) => setF({ ...f, deadline: e.target.value })}
          />
        </SheetRow>
      </SheetGroup>
      <SheetText
        label="Anotações"
        rows={6}
        placeholder="Cole aqui o resumo ou o conteúdo que vai virar cartões."
        value={f.notes}
        onChange={(e) => setF({ ...f, notes: e.target.value })}
      />
    </SheetForm>
  );
}
