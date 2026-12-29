import { useState } from "react";
import { ArrowLeft, Dumbbell, Layers, Repeat, Search, Timer } from "lucide-react";
import { MUSCLE_GROUPS, firstReps, type LibraryExercise } from "@/lib/training";
import {
  FormSheet,
  SheetAction,
  SheetForm,
  SheetGroup,
  SheetInput,
  SheetRow,
  SheetSegments,
  SheetSelect,
  SheetText,
} from "@/components/FormSheet";
import { ExerciseForm } from "./ExerciseForm";
import { ExerciseThumb } from "./ExerciseMedia";

export type Prescription = { sets: number; reps: string; rest: number; note: string };

/** "+ Exercício": criar novo ou escolher da biblioteca, depois ajustar a prescrição deste treino. */
export function AddExerciseModal({
  open,
  onOpenChange,
  library,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  library: LibraryExercise[];
  onAdd: (lib: LibraryExercise, p: Prescription) => Promise<void>;
}) {
  const [chosen, setMode] = useState<"library" | "new" | null>(null);
  const mode = chosen ?? (library.length ? "library" : "new");
  const [q, setQ] = useState("");
  const [group, setGroup] = useState("");
  const [picked, setPicked] = useState<LibraryExercise | null>(null);
  const [p, setP] = useState({ sets: "3", reps: "10", rest: "60", note: "" });
  const [busy, setBusy] = useState(false);

  function choose(lib: LibraryExercise) {
    setPicked(lib);
    setP({
      sets: String(lib.default_sets),
      reps: lib.default_reps,
      rest: String(lib.default_rest_sec),
      note: "",
    });
  }

  function close(v: boolean) {
    onOpenChange(v);
    if (!v) {
      setPicked(null);
      setMode(null);
      setGroup("");
      setQ("");
    }
  }

  const filtered = library.filter(
    (l) =>
      (!group || l.muscle_group === group) &&
      l.name.toLowerCase().includes(q.trim().toLowerCase()),
  );

  return (
    <FormSheet
      open={open}
      onOpenChange={close}
      title={picked ? picked.name : "Adicionar exercício"}
    >
      {picked ? (
        <SheetForm
          saving={busy}
          saveLabel="Adicionar"

          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              await onAdd(picked, {
                sets: Math.max(1, Number(p.sets) || 3),
                reps: p.reps.trim() || String(firstReps(p.reps)),
                rest: Math.max(0, Number(p.rest) || 0),
                note: p.note.trim(),
              });
              close(false);
            } finally {
              setBusy(false);
            }
          }}
        >
          <SheetGroup className="flex items-center gap-3 sheet-padded">
            <ExerciseThumb path={picked.media_path} type={picked.media_type} name={picked.name} />
            <p className="text-sm text-muted-foreground">
              Só para este treino. A mídia e as informações da biblioteca são reaproveitadas.
            </p>
          </SheetGroup>
          <SheetGroup>
            <SheetInput
              icon={Layers}
              label="Séries"
              inputMode="numeric"
              value={p.sets}
              onChange={(e) => setP({ ...p, sets: e.target.value.replace(/\D/g, "") })}
            />
            <SheetInput
              icon={Repeat}
              label="Repetições"
              value={p.reps}
              onChange={(e) => setP({ ...p, reps: e.target.value })}
            />
            <SheetInput
              icon={Timer}
              label="Descanso (s)"
              inputMode="numeric"
              value={p.rest}
              onChange={(e) => setP({ ...p, rest: e.target.value.replace(/\D/g, "") })}
            />
          </SheetGroup>
          <SheetText
            label="Observação neste treino"
            value={p.note}
            onChange={(e) => setP({ ...p, note: e.target.value })}
          />
          <SheetGroup>
            <SheetAction icon={ArrowLeft} onClick={() => setPicked(null)}>
              Escolher outro exercício
            </SheetAction>
          </SheetGroup>
        </SheetForm>
      ) : (
        <div className="grid gap-3.5">
          <SheetGroup>
            <SheetSegments
              label="Origem"
              value={mode}
              options={[
                ["library", "Da biblioteca"],
                ["new", "Criar novo"],
              ]}
              onChange={setMode}
            />
          </SheetGroup>
          {mode === "new" ? (
            <ExerciseForm
              library={library}
              submitLabel="Continuar"
              onSaved={choose}
              onUseExisting={choose}
            />
          ) : (
            <>
              <SheetGroup>
                <SheetInput
                  icon={Search}
                  label="Pesquisar"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Nome"
                />
                <SheetRow icon={Dumbbell} label="Grupo muscular">
                  <SheetSelect
                    value={group}
                    options={[{ value: "", label: "Todos" }, ...MUSCLE_GROUPS]}
                    onChange={setGroup}
                  />
                </SheetRow>
              </SheetGroup>
              {filtered.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  Nada encontrado.{" "}
                  <button className="text-primary underline" onClick={() => setMode("new")}>
                    Criar novo
                  </button>
                </p>
              ) : (
                <SheetGroup>
                  <ul className="divide-y divide-border">
                    {filtered.map((l) => (
                      <li key={l.id}>
                        <button
                          type="button"
                          onClick={() => choose(l)}
                          className="sheet-action py-2"
                        >
                          <span>
                            <ExerciseThumb
                              interactive={false}
                              path={l.media_path}
                              type={l.media_type}
                              name={l.name}
                              className="size-12"
                            />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate">{l.name}</span>
                            <span className="block text-xs text-muted-foreground">
                              {[l.muscle_group, l.equipment, `${l.default_sets}×${l.default_reps}`]
                                .filter(Boolean)
                                .join(" · ")}
                            </span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </SheetGroup>
              )}
            </>
          )}
        </div>
      )}
    </FormSheet>
  );
}
