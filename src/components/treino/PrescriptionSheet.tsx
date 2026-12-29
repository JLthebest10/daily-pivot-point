import { useState } from "react";
import { ArrowDown, ArrowUp, Layers, Pencil, Repeat, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { db } from "@/lib/db";
import { firstReps, repsLabel, type WorkoutExercise } from "@/lib/training";
import {
  FormSheet,
  SheetAction,
  SheetForm,
  SheetGroup,
  SheetInput,
  SheetText,
} from "@/components/FormSheet";
import { RestField } from "./RestField";

type Props = {
  exercise: WorkoutExercise | null;
  /** Os exercícios do treino, na ordem. */
  list: WorkoutExercise[];
  onClose: () => void;
  onEditLibrary?: (() => void) | undefined;
};

/** Séries, repetições e descanso de um exercício neste treino. */
export function PrescriptionSheet(props: Props) {
  const { exercise, onClose } = props;
  return (
    <FormSheet
      open={!!exercise}
      onOpenChange={(open) => !open && onClose()}
      title={exercise?.name ?? ""}
    >
      {exercise && <Form key={exercise.id} {...props} exercise={exercise} />}
    </FormSheet>
  );
}

function Form({ exercise, list, onClose, onEditLibrary }: Props & { exercise: WorkoutExercise }) {
  const qc = useQueryClient();
  const [sets, setSets] = useState(String(exercise.target_sets));
  const [reps, setReps] = useState(repsLabel(exercise));
  const [rest, setRest] = useState(String(exercise.rest_sec));
  const [note, setNote] = useState(exercise.note ?? "");
  const [busy, setBusy] = useState(false);
  const at = list.findIndex((e) => e.id === exercise.id);

  async function act(jobs: () => PromiseLike<{ error: Error | null }>[], message?: string) {
    if (busy) return;
    setBusy(true);
    try {
      for (const { error } of await Promise.all(jobs())) if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["exercises"] });
      if (message) toast.success(message);
      onClose();
    } catch (e) {
      toast.error(`Não foi possível salvar. ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  }
  const update = (id: string, values: Record<string, unknown>) =>
    db.from("exercises").update(values).eq("id", id);
  const move = (by: -1 | 1) =>
    act(() => {
      const order = [...list];
      [order[at], order[at + by]] = [order[at + by]!, order[at]!];
      return order.flatMap((e, i) =>
        e.order_index === i ? [] : [update(e.id, { order_index: i })],
      );
    });

  return (
    <SheetForm
      saving={busy}
      onSubmit={(e) => {
        e.preventDefault();
        void act(() => [
          update(exercise.id, {
            target_sets: Math.max(1, Number(sets) || 1),
            target_reps: firstReps(reps),
            target_reps_text: reps.trim() || null,
            rest_sec: Number(rest) || 0,
            note: note.trim() || null,
          }),
        ]);
      }}
    >
      <SheetGroup>
        <SheetInput
          icon={Layers}
          label="Séries"
          inputMode="numeric"
          value={sets}
          onChange={(e) => setSets(e.target.value.replace(/\D/g, "").slice(0, 2))}
        />
        <SheetInput
          icon={Repeat}
          label="Repetições"
          placeholder="10 ou 8-12"
          value={reps}
          onChange={(e) => setReps(e.target.value)}
        />
      </SheetGroup>
      <RestField value={rest} onChange={setRest} />
      <SheetText label="Observação" value={note} onChange={(e) => setNote(e.target.value)} />
      <SheetGroup>
        {at > 0 && (
          <SheetAction icon={ArrowUp} onClick={() => void move(-1)}>
            Mover para cima
          </SheetAction>
        )}
        {at < list.length - 1 && (
          <SheetAction icon={ArrowDown} onClick={() => void move(1)}>
            Mover para baixo
          </SheetAction>
        )}
        {onEditLibrary && (
          <SheetAction icon={Pencil} onClick={onEditLibrary}>
            Editar nome, mídia e informações
          </SheetAction>
        )}
        <SheetAction
          icon={Trash2}
          danger
          onClick={() =>
            void act(
              () => [update(exercise.id, { archived: true })],
              "Fora do treino. Continua na biblioteca.",
            )
          }
        >
          Tirar do treino
        </SheetAction>
      </SheetGroup>
    </SheetForm>
  );
}
