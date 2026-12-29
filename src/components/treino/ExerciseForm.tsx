import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Dumbbell, Layers, PersonStanding, Repeat, Wrench } from "lucide-react";
import { toast } from "sonner";
import { currentUserId, db } from "@/lib/db";
import { mannequinOf, mannequinPath, type Mannequin } from "@/lib/mannequins";
import { MUSCLE_GROUPS, findDuplicate, type LibraryExercise } from "@/lib/training";
import { Button } from "@/components/ui/button";
import {
  SheetForm,
  SheetGroup,
  SheetInput,
  SheetName,
  SheetRow,
  SheetSelect,
  SheetText,
} from "@/components/FormSheet";
import { MannequinPlayer, deleteExerciseMedia } from "./ExerciseMedia";
import { MannequinPicker } from "./MannequinPicker";
import { RestField } from "./RestField";

export const selectClass =
  "flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground";

/** Cadastro/edição de um exercício da biblioteca (com o boneco que mostra o movimento). */
export function ExerciseForm({
  initial,
  library,
  onSaved,
  onUseExisting,
  submitLabel = "Salvar",
  initialName = "",
  note,
}: {
  initial?: LibraryExercise;
  library: LibraryExercise[];
  onSaved: (ex: LibraryExercise) => void | Promise<void>;
  onUseExisting?: (ex: LibraryExercise) => void;
  submitLabel?: string;
  initialName?: string;
  note?: string;
}) {
  const qc = useQueryClient();
  const [f, setF] = useState({
    name: initial?.name ?? initialName,
    muscle_group: initial?.muscle_group ?? "",
    equipment: initial?.equipment ?? "",
    description: initial?.description ?? "",
    default_sets: String(initial?.default_sets ?? 3),
    default_reps: initial?.default_reps ?? "10",
    default_rest_sec: String(initial?.default_rest_sec ?? 60),
  });
  const [busy, setBusy] = useState(false);
  const [picking, setPicking] = useState(false);
  // Enquanto ninguém escolhe, o boneco acompanha o nome digitado.
  const [mediaPath, setMediaPath] = useState(initial?.media_path ?? null);
  const mannequin = mannequinOf({ name: f.name, media_path: mediaPath });
  const dup = !initial ? findDuplicate(library, f.name) : undefined;

  function pick(m: Mannequin | null) {
    setMediaPath(mannequinPath(m?.key ?? ""));
    if (m)
      setF((v) => ({
        ...v,
        name: v.name.trim() ? v.name : m.name,
        muscle_group: v.muscle_group || m.group,
        equipment: v.equipment || m.equipment,
      }));
    setPicking(false);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!f.name.trim() || busy) return;
    setBusy(true);
    try {
      const values = {
        name: f.name.trim(),
        muscle_group: f.muscle_group || mannequin?.group || null,
        equipment: f.equipment.trim() || null,
        description: f.description.trim() || null,
        default_sets: Math.max(1, Number(f.default_sets) || 3),
        default_reps: f.default_reps.trim() || "10",
        default_rest_sec: Math.max(0, Number(f.default_rest_sec) || 0),
        media_path: mediaPath,
        media_type:
          mediaPath === (initial?.media_path ?? null) ? (initial?.media_type ?? null) : "video",
      };
      const q = initial
        ? db.from("exercise_library").update(values).eq("id", initial.id)
        : db.from("exercise_library").insert({ ...values, user_id: await currentUserId() });
      const { data, error } = await q.select().single();
      if (error) throw error;
      // trocou o vídeo enviado por um boneco: apaga o arquivo em segundo plano
      if (initial && initial.media_path !== mediaPath) void deleteExerciseMedia(initial.media_path);
      if (initial && initial.name !== values.name) {
        // mantém o nome igual nos treinos que usam este exercício
        await db.from("exercises").update({ name: values.name }).eq("library_id", initial.id);
        void qc.invalidateQueries({ queryKey: ["exercises"] });
      }
      // atualiza a lista na hora, sem esperar nova consulta
      qc.setQueriesData<LibraryExercise[]>({ queryKey: ["exercise_library"] }, (rows) => {
        if (!rows) return rows;
        const saved = data as LibraryExercise;
        return initial ? rows.map((r) => (r.id === saved.id ? saved : r)) : [...rows, saved];
      });
      void qc.invalidateQueries({ queryKey: ["exercise_library"] });
      await onSaved(data as LibraryExercise);
    } catch (err) {
      toast.error(`Não foi possível salvar. ${(err as Error).message || ""}`);
    } finally {
      setBusy(false);
    }
  }

  if (picking)
    return (
      <MannequinPicker current={mannequin?.key} onPick={pick} onBack={() => setPicking(false)} />
    );
  return (
    <SheetForm onSubmit={submit} saving={busy} saveLabel={submitLabel}>
      <button
        type="button"
        className="tr-media tr-media-empty tr-drop"
        onClick={() => setPicking(true)}
      >
        {mannequin ? (
          <>
            <MannequinPlayer key={mannequin.key} mannequin={mannequin} />
            <span className="tr-swap">Trocar boneco</span>
          </>
        ) : (
          <>
            <PersonStanding aria-hidden="true" />
            Escolher boneco
            <small>Ele mostra o movimento do exercício</small>
          </>
        )}
      </button>
      <SheetName
        label="Nome do exercício"
        value={f.name}
        onChange={(e) => setF({ ...f, name: e.target.value })}
        required
      />
      {dup && (
        <SheetGroup className="sheet-padded text-sm">
          <p>
            Já existe <strong>{dup.name}</strong> na sua biblioteca.
          </p>
          {onUseExisting && (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="mt-2"
              onClick={() => onUseExisting(dup)}
            >
              Usar o existente
            </Button>
          )}
        </SheetGroup>
      )}

      <SheetGroup>
        <SheetRow icon={Dumbbell} label="Grupo muscular">
          <SheetSelect
            value={f.muscle_group || mannequin?.group || ""}
            options={[{ value: "", label: "Escolher" }, ...MUSCLE_GROUPS]}
            onChange={(v) => setF({ ...f, muscle_group: v })}
          />
        </SheetRow>
        <SheetInput
          icon={Wrench}
          label="Equipamento"
          placeholder="Halteres"
          value={f.equipment}
          onChange={(e) => setF({ ...f, equipment: e.target.value })}
        />
      </SheetGroup>
      <SheetGroup>
        <SheetInput
          icon={Layers}
          label="Séries"
          inputMode="numeric"
          value={f.default_sets}
          onChange={(e) => setF({ ...f, default_sets: e.target.value.replace(/\D/g, "") })}
        />
        <SheetInput
          icon={Repeat}
          label="Repetições"
          placeholder="8-12"
          value={f.default_reps}
          onChange={(e) => setF({ ...f, default_reps: e.target.value })}
        />
      </SheetGroup>
      <RestField
        value={f.default_rest_sec}
        onChange={(sec) => setF({ ...f, default_rest_sec: sec })}
      />
      <SheetText
        label="Instruções"
        value={f.description}
        onChange={(e) => setF({ ...f, description: e.target.value })}
      />
      {note && <p className="sheet-note">{note}</p>}
    </SheetForm>
  );
}
