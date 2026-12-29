import { useMemo } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { shortDate } from "@/lib/format";
import {
  belongsTo,
  exerciseHistory,
  formatClock,
  formatDecimal,
  type LibraryExercise,
  type Session,
  type SetLog,
} from "@/lib/training";
import { pastSeconds, type LoadPoint } from "@/lib/training-plans";
import { FormSheet, SheetAction, SheetGroup, SheetNote } from "@/components/FormSheet";
import { ExerciseMedia } from "./ExerciseMedia";
import { LoadChart } from "./LoadChart";

export type SheetExercise = { id: string; library_id: string | null; name: string };

/** Tudo de um exercício: a mídia, as instruções, o gráfico e o que foi feito em cada sessão. */
export function ExerciseSheet({
  exercise,
  library,
  sets,
  sessions,
  onClose,
  onEdit,
  onDelete,
}: {
  exercise: SheetExercise | null;
  library: LibraryExercise | undefined;
  sets: SetLog[];
  sessions: Session[];
  onClose: () => void;
  onEdit?: ((lib: LibraryExercise) => void) | undefined;
  onDelete?: ((lib: LibraryExercise) => void) | undefined;
}) {
  return (
    <FormSheet
      open={!!exercise}
      onOpenChange={(open) => !open && onClose()}
      title={exercise?.name ?? ""}
      closeLabel="Fechar"
    >
      {exercise && <Details {...{ exercise, library, sets, sessions, onEdit, onDelete }} />}
    </FormSheet>
  );
}

function Details({
  exercise,
  library,
  sets,
  sessions,
  onEdit,
  onDelete,
}: Pick<
  Parameters<typeof ExerciseSheet>[0],
  "library" | "sets" | "sessions" | "onEdit" | "onDelete"
> & {
  exercise: SheetExercise;
}) {
  const history = useMemo(
    () => exerciseHistory(sets, sessions, exercise),
    [sets, sessions, exercise],
  );
  const seconds = useMemo(() => pastSeconds(sets, (s) => belongsTo(s, exercise)), [sets, exercise]);
  const points: LoadPoint[] = history
    .map((h) => ({ ...h, kg: Math.max(...h.sets.map((s) => Number(s.weight))) }))
    .filter((p) => p.kg > 0)
    .reverse();
  return (
    <div className="grid gap-3.5">
      {library?.media_path && (
        <ExerciseMedia
          path={library.media_path}
          type={library.media_type}
          name={exercise.name}
          className="rounded-[18px]"
        />
      )}
      {library?.description && <SheetNote>{library.description}</SheetNote>}
      {points.length > 1 && (
        <SheetGroup className="sheet-padded">
          <LoadChart points={points} name={exercise.name} />
        </SheetGroup>
      )}
      <p className="sheet-heading">Sessões anteriores</p>
      <SheetGroup>
        {history.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">Nenhuma carga registrada ainda.</p>
        ) : (
          <ul className="divide-y divide-border">
            {history.slice(0, 30).map((h) => (
              <li key={h.session_id} className="flex gap-4 py-3 text-[15px] leading-snug">
                <span className="num shrink-0 text-muted-foreground">
                  {shortDate(h.date)}
                  {seconds.has(h.session_id) && (
                    <span className="block text-sm">
                      {formatClock(seconds.get(h.session_id)! * 1000)}
                    </span>
                  )}
                </span>
                <span className="num flex flex-1 flex-wrap justify-end gap-x-3 gap-y-0.5 font-medium">
                  {h.sets.map((s) => (
                    <span key={s.id}>
                      {formatDecimal(s.weight)} kg × {s.reps}
                    </span>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        )}
      </SheetGroup>
      {library && onEdit && (
        <SheetGroup>
          <SheetAction icon={Pencil} onClick={() => onEdit(library)}>
            Editar nome, mídia e informações
          </SheetAction>
          {onDelete && (
            <SheetAction icon={Trash2} danger onClick={() => onDelete(library)}>
              Excluir da biblioteca
            </SheetAction>
          )}
        </SheetGroup>
      )}
    </div>
  );
}
