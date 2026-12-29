import { useState } from "react";
import { ArrowLeft, Layers, Plus, Repeat, Search } from "lucide-react";
import { firstReps, normalizeName, type LibraryExercise } from "@/lib/training";
import {
  FormSheet,
  SheetAction,
  SheetForm,
  SheetGroup,
  SheetInput,
  SheetText,
} from "@/components/FormSheet";
import { ExerciseForm } from "./ExerciseForm";
import { ExerciseMedia, ExerciseThumb } from "./ExerciseMedia";
import { RestField } from "./RestField";

export type Prescription = { sets: number; reps: string; rest: number; note: string };

/** Adicionar ao treino: escolher da biblioteca e dizer séries e repetições, ou criar um exercício novo. */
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
  const [creating, setCreating] = useState(false);
  const [q, setQ] = useState("");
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
      setCreating(false);
      setQ("");
    }
  }

  const wanted = normalizeName(q);
  const found = library.filter((l) =>
    normalizeName(`${l.name} ${l.muscle_group ?? ""}`).includes(wanted),
  );
  return (
    <FormSheet
      open={open}
      onOpenChange={close}
      title={picked ? picked.name : creating ? "Novo exercício" : "Adicionar exercício"}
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
                rest: Number(p.rest) || 0,
                note: p.note.trim(),
              });
              close(false);
            } catch {
              /* o aviso já apareceu; a janela fica aberta */
            } finally {
              setBusy(false);
            }
          }}
        >
          {picked.media_path && (
            <ExerciseMedia
              path={picked.media_path}
              type={picked.media_type}
              name={picked.name}
              className="rounded-[18px]"
            />
          )}
          <SheetGroup>
            <SheetInput
              icon={Layers}
              label="Séries"
              inputMode="numeric"
              value={p.sets}
              onChange={(e) => setP({ ...p, sets: e.target.value.replace(/\D/g, "").slice(0, 2) })}
            />
            <SheetInput
              icon={Repeat}
              label="Repetições"
              placeholder="10 ou 8-12"
              value={p.reps}
              onChange={(e) => setP({ ...p, reps: e.target.value })}
            />
          </SheetGroup>
          <RestField value={p.rest} onChange={(rest) => setP({ ...p, rest })} />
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
      ) : creating ? (
        <ExerciseForm
          library={library}
          initialName={q}
          note="Fica salvo na sua biblioteca. Da próxima vez é só escolher e colocar séries e repetições."
          onUseExisting={choose}
          onSaved={async (lib) => {
            // Já está na biblioteca: se faltar internet agora, ele aparece na lista para tentar de novo.
            await onAdd(lib, {
              sets: lib.default_sets,
              reps: lib.default_reps,
              rest: lib.default_rest_sec,
              note: "",
            }).then(
              () => close(false),
              () => choose(lib),
            );
          }}
        />
      ) : (
        <div className="grid gap-3.5">
          <SheetGroup>
            <SheetAction icon={Plus} onClick={() => setCreating(true)}>
              Criar exercício novo
            </SheetAction>
          </SheetGroup>
          {library.length > 0 && (
            <>
              <SheetGroup>
                <div className="sheet-row tr-search">
                  <Search aria-hidden="true" />
                  <input
                    type="search"
                    aria-label="Buscar na biblioteca"
                    placeholder="Buscar na biblioteca"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                  />
                </div>
              </SheetGroup>
              <p className="sheet-heading">Sua biblioteca</p>
              <SheetGroup>
                {found.length === 0 && (
                  <p className="py-4 text-sm text-muted-foreground">
                    Nenhum com esse nome. Toque em “Criar exercício novo”.
                  </p>
                )}
                <ul className="divide-y divide-border">
                  {found.map((l) => (
                    <li key={l.id}>
                      <button type="button" onClick={() => choose(l)} className="sheet-action py-2">
                        <ExerciseThumb
                          interactive={false}
                          path={l.media_path}
                          type={l.media_type}
                          name={l.name}
                          className="h-13 w-16 rounded-[11px]"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block break-words leading-snug">{l.name}</span>
                          <span className="block text-sm font-normal text-muted-foreground">
                            {[l.muscle_group, l.equipment].filter(Boolean).join(" · ")}
                          </span>
                        </span>
                        <Plus aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </SheetGroup>
            </>
          )}
        </div>
      )}
    </FormSheet>
  );
}
