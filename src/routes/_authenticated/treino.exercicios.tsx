import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { db, useList } from "@/lib/db";
import {
  MUSCLE_GROUPS,
  normalizeName,
  type LibraryExercise,
  type WorkoutExercise,
} from "@/lib/training";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, LoadingList } from "@/components/ui-kit";
import { FormSheet } from "@/components/FormSheet";
import { Surface } from "@/components/Surface";
import { ExerciseForm, selectClass } from "@/components/treino/ExerciseForm";
import { ExerciseThumb, deleteExerciseMedia } from "@/components/treino/ExerciseMedia";
import { ExerciseSheet } from "@/components/treino/ExerciseSheet";
import { Confirm } from "@/components/treino/PlanSheets";
import { TrainingHeader } from "@/components/treino/TrainingHeader";
import { useLibrary, useSessions, useSets } from "@/components/treino/queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/treino/exercicios")({
  head: () => ({
    meta: [
      { title: "Biblioteca de exercícios — Cerebrum" },
      { name: "description", content: "Seus exercícios com imagem, vídeo e evolução de carga." },
      { property: "og:title", content: "Biblioteca de exercícios — Cerebrum" },
      {
        property: "og:description",
        content: "Crie, pesquise e reutilize exercícios nos seus treinos.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LibraryPage,
});

function LibraryPage() {
  const qc = useQueryClient();
  const libQ = useLibrary();
  const exQ = useList<WorkoutExercise>("exercises");
  const sessQ = useSessions();
  const setsQ = useSets();
  const [q, setQ] = useState("");
  const [group, setGroup] = useState("");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<LibraryExercise | null>(null);
  const [deleting, setDeleting] = useState<LibraryExercise | null>(null);
  const [open, setOpen] = useState<LibraryExercise | null>(null);

  const library = libQ.data ?? [];
  const usage = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of exQ.data ?? [])
      if (e.library_id && !e.archived) m.set(e.library_id, (m.get(e.library_id) ?? 0) + 1);
    return m;
  }, [exQ.data]);
  const wanted = normalizeName(q);
  const filtered = library.filter(
    (l) => (!group || l.muscle_group === group) && normalizeName(l.name).includes(wanted),
  );
  const groups = MUSCLE_GROUPS.filter((g) => library.some((l) => l.muscle_group === g));

  async function remove(l: LibraryExercise) {
    const { error } = await db.from("exercise_library").delete().eq("id", l.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    await deleteExerciseMedia(l.media_path);
    await qc.invalidateQueries({ queryKey: ["exercise_library"] });
    toast.success("Exercício excluído da biblioteca");
    setDeleting(null);
  }

  return (
    <>
      <TrainingHeader
        back={{ to: "/treino" }}
        title="Biblioteca"
        subtitle={`${library.length} ${library.length === 1 ? "exercício salvo" : "exercícios salvos"}`}
        action={
          <Button className="h-11" onClick={() => setCreating(true)}>
            <Plus /> Novo
          </Button>
        }
      />
      <div className="mb-4 flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar"
            aria-label="Buscar exercício"
            className="h-11 pl-10 text-base"
          />
        </div>
        {groups.length > 1 && (
          <select
            className={cn(selectClass, "h-11 w-36 text-base")}
            value={group}
            onChange={(e) => setGroup(e.target.value)}
            aria-label="Grupo muscular"
          >
            <option value="">Todos</option>
            {groups.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        )}
      </div>

      {libQ.isLoading ? (
        <LoadingList />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={library.length ? "Nenhum exercício encontrado." : "Nenhum exercício ainda."}
          description="Cadastre exercícios com foto ou vídeo e use em qualquer treino."
          actionLabel="Criar exercício"
          onAction={() => setCreating(true)}
        />
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {filtered.map((l) => {
            const used = usage.get(l.id) ?? 0;
            return (
              <li key={l.id}>
                <button
                  type="button"
                  className="tr-plain block h-full w-full"
                  onClick={() => setOpen(l)}
                >
                  <Surface glass="liquid" className="h-full overflow-hidden">
                    <ExerciseThumb
                      interactive={false}
                      path={l.media_path}
                      type={l.media_type}
                      name={l.name}
                      className="tr-square"
                    />
                    <span className="block px-3.5 pb-3.5 pt-3">
                      <span className="block hyphens-auto break-words text-[15px] font-semibold leading-snug">
                        {l.name}
                      </span>
                      <span className="mt-0.5 block text-sm text-muted-foreground">
                        {[
                          l.muscle_group,
                          used ? `em ${used} ${used > 1 ? "treinos" : "treino"}` : "",
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </span>
                  </Surface>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <ExerciseSheet
        exercise={open && { id: "", library_id: open.id, name: open.name }}
        library={open ?? undefined}
        sets={setsQ.data ?? []}
        sessions={sessQ.data ?? []}
        onClose={() => setOpen(null)}
        onEdit={(l) => {
          setOpen(null);
          setEditing(l);
        }}
        onDelete={(l) => {
          setOpen(null);
          setDeleting(l);
        }}
      />
      <FormSheet open={creating} onOpenChange={setCreating} title="Novo exercício">
        {creating && (
          <ExerciseForm
            library={library}
            onSaved={() => {
              toast.success("Exercício salvo na biblioteca");
              setCreating(false);
            }}
            onUseExisting={(ex) => {
              setCreating(false);
              setEditing(ex);
            }}
          />
        )}
      </FormSheet>
      <FormSheet
        open={!!editing}
        onOpenChange={(v) => !v && setEditing(null)}
        title="Editar exercício"
      >
        {editing && (
          <ExerciseForm
            key={editing.id}
            initial={editing}
            library={library}
            onSaved={() => {
              toast.success("Exercício atualizado");
              setEditing(null);
            }}
          />
        )}
      </FormSheet>
      <Confirm
        open={!!deleting}
        onOpenChange={(v) => !v && setDeleting(null)}
        title={`Excluir “${deleting?.name}” da biblioteca?`}
        text="Os treinos que usam este exercício continuam com ele e com as cargas registradas, mas ele perde a imagem ou o vídeo e não poderá mais ser adicionado a novos treinos."
        action="Excluir"
        onConfirm={() => deleting && void remove(deleting)}
      />
    </>
  );
}
