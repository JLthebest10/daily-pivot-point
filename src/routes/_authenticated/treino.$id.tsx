import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Pencil, Play, Plus } from "lucide-react";
import { toast } from "sonner";
import { currentUserId, db, useList } from "@/lib/db";
import { shortDate } from "@/lib/format";
import {
  firstReps,
  formatDecimal,
  repsLabel,
  type LibraryExercise,
  type WorkoutExercise,
} from "@/lib/training";
import { activePlan, planWorkouts, workoutLabel } from "@/lib/training-plans";
import { Button } from "@/components/ui/button";
import { EmptyState, LoadingList, SectionTitle } from "@/components/ui-kit";
import { FormSheet } from "@/components/FormSheet";
import { Surface } from "@/components/Surface";
import { AddExerciseModal, type Prescription } from "@/components/treino/AddExerciseModal";
import { ExerciseForm } from "@/components/treino/ExerciseForm";
import { ExerciseMedia } from "@/components/treino/ExerciseMedia";
import { ExerciseSheet } from "@/components/treino/ExerciseSheet";
import { WorkoutSheet } from "@/components/treino/PlanSheets";
import { PrescriptionSheet } from "@/components/treino/PrescriptionSheet";
import { restText } from "@/components/treino/RestBar";
import { TrainingHeader } from "@/components/treino/TrainingHeader";
import { WorkoutDone } from "@/components/treino/WorkoutDone";
import { WorkoutRun } from "@/components/treino/WorkoutRun";
import {
  useLibrary,
  usePlans,
  useSessions,
  useSets,
  useWorkouts,
} from "@/components/treino/queries";
import { useWorkoutSession, type FinishedWorkout } from "@/components/treino/use-workout-session";

export const Route = createFileRoute("/_authenticated/treino/$id")({
  head: () => ({
    meta: [
      { title: "Treino — Cerebrum" },
      { name: "description", content: "Registre carga e repetições de cada série do seu treino." },
      { property: "og:title", content: "Treino — Cerebrum" },
      { property: "og:description", content: "Execute e registre seu treino no Cerebrum." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: WorkoutPage,
});

function WorkoutPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const plansQ = usePlans();
  const workoutsQ = useWorkouts();
  const exQ = useList<WorkoutExercise>("exercises", {
    eq: { workout_id: id },
    order: { column: "order_index" },
  });
  const libQ = useLibrary();
  const sessQ = useSessions();
  const setsQ = useSets();

  const list = useMemo(() => (exQ.data ?? []).filter((e) => !e.archived), [exQ.data]);
  const library = useMemo(() => new Map((libQ.data ?? []).map((l) => [l.id, l])), [libQ.data]);
  const run = useWorkoutSession(id, list, sessQ, setsQ);

  const [result, setResult] = useState<FinishedWorkout | null>(null);
  const [adding, setAdding] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [editing, setEditing] = useState<WorkoutExercise | null>(null);
  const [editLib, setEditLib] = useState<LibraryExercise | null>(null);
  const [details, setDetails] = useState<WorkoutExercise | null>(null);

  const workout = (workoutsQ.data ?? []).find((w) => w.id === id && !w.archived);
  const plans = plansQ.data ?? [];
  const plan = plans.find((p) => p.id === workout?.plan_id) ?? activePlan(plans);
  if (exQ.isLoading || (!workout && workoutsQ.isFetching) || (!plan && plansQ.isFetching))
    return <LoadingList />;
  if (!workout || !plan)
    return (
      <>
        <TrainingHeader back={{ to: "/treino" }} title="Treino" />
        <EmptyState title="Este treino não existe mais." />
      </>
    );

  const libOf = (ex: WorkoutExercise | null) =>
    ex?.library_id ? library.get(ex.library_id) : undefined;
  const siblings = planWorkouts(plan, plans, workoutsQ.data ?? []);
  const back = () => void navigate({ to: "/treino/ficha/$id", params: { id: plan.id } });

  async function add(lib: LibraryExercise, p: Prescription) {
    const { error } = await db.from("exercises").insert({
      user_id: await currentUserId(),
      workout_id: id,
      library_id: lib.id,
      name: lib.name,
      target_sets: p.sets,
      target_reps: firstReps(p.reps),
      target_reps_text: p.reps,
      rest_sec: p.rest,
      note: p.note || null,
      order_index: list.length ? Math.max(...list.map((e) => e.order_index)) + 1 : 0,
    });
    if (error) {
      toast.error(error.message);
      throw error;
    }
    await qc.invalidateQueries({ queryKey: ["exercises"] });
  }

  const detailsSheet = (
    <ExerciseSheet
      exercise={details}
      library={libOf(details)}
      sets={setsQ.data ?? []}
      sessions={sessQ.data ?? []}
      onClose={() => setDetails(null)}
    />
  );

  if (result) return <WorkoutDone name={workout.name} result={result} onClose={back} />;
  if (run.active && !run.pause.away)
    return (
      <>
        <WorkoutRun
          name={workout.name}
          list={list}
          library={library}
          sessions={sessQ.data ?? []}
          sets={setsQ.data ?? []}
          run={run}
          onFinished={setResult}
          onDetails={setDetails}
        />
        {detailsSheet}
      </>
    );

  const past = (sessQ.data ?? []).filter((s) => s.workout_id === id && s.finished_at).slice(0, 8);
  return (
    <>
      <TrainingHeader
        back={{ to: "/treino/ficha/$id", params: { id: plan.id } }}
        title={workout.name}
        subtitle={`${workoutLabel(plan, siblings, workout)} · ${list.length} ${list.length === 1 ? "exercício" : "exercícios"}`}
        action={
          <Button
            size="icon"
            className="size-11 rounded-full"
            onClick={() => setRenaming(true)}
            aria-label="Editar treino"
          >
            <Pencil />
          </Button>
        }
      />
      <div className="grid grid-cols-1 gap-3.5">
        {list.length > 0 ? (
          <Button
            variant="primary"
            className="h-13 w-full text-[17px]"
            onClick={() => (run.active ? run.comeBack() : void run.start())}
            disabled={run.busy || sessQ.isLoading}
          >
            <Play className="fill-current" /> {run.active ? "Continuar treino" : "Iniciar treino"}
          </Button>
        ) : (
          <p className="py-6 text-center text-muted-foreground">
            Nenhum exercício ainda. Adicione o primeiro.
          </p>
        )}
        <ul className="grid grid-cols-1 gap-3.5">
          {list.map((ex) => {
            const lib = libOf(ex);
            return (
              <li key={ex.id}>
                <Surface glass="liquid" className="overflow-hidden">
                  <ExerciseMedia
                    path={lib?.media_path}
                    type={lib?.media_type}
                    name={ex.name}
                    onAdd={lib && (() => setEditLib(lib))}
                  />
                  <div className="flex items-center gap-3 p-4">
                    <button
                      type="button"
                      className="tr-plain min-w-0 flex-1"
                      onClick={() => setDetails(ex)}
                    >
                      <span className="block break-words text-[17px] font-semibold leading-snug">
                        {ex.name}
                      </span>
                      <span className="num mt-0.5 block text-sm text-muted-foreground">
                        {ex.target_sets} {ex.target_sets === 1 ? "série" : "séries"} ·{" "}
                        {repsLabel(ex)} reps
                        {ex.rest_sec > 0 && ` · ${restText(ex.rest_sec)} de descanso`}
                      </span>
                      {ex.note && (
                        <span className="mt-0.5 block text-sm text-muted-foreground">
                          {ex.note}
                        </span>
                      )}
                    </button>
                    <Button
                      size="icon"
                      className="size-11 rounded-full"
                      onClick={() => setEditing(ex)}
                      aria-label={`Editar ${ex.name}`}
                    >
                      <Pencil />
                    </Button>
                  </div>
                </Surface>
              </li>
            );
          })}
        </ul>
        <Button className="h-13 w-full text-[17px]" onClick={() => setAdding(true)}>
          <Plus /> Adicionar exercício
        </Button>
      </div>

      {past.length > 0 && (
        <div className="mt-8">
          <SectionTitle>Sessões anteriores</SectionTitle>
          <Surface className="px-4">
            <ul className="divide-y divide-border">
              {past.map((s) => {
                const done = (setsQ.data ?? []).filter((x) => x.session_id === s.id && x.done);
                const volume = done.reduce((a, x) => a + Number(x.weight) * x.reps, 0);
                return (
                  <li
                    key={s.id}
                    className="num flex items-center justify-between gap-3 py-3 text-[15px]"
                  >
                    <span>{shortDate(s.date)}</span>
                    <span className="text-right text-sm text-muted-foreground">
                      {done.length} séries · {formatDecimal(Math.round(volume))} kg
                      {s.duration_min ? ` · ${s.duration_min} min` : ""}
                    </span>
                  </li>
                );
              })}
            </ul>
          </Surface>
        </div>
      )}

      <WorkoutSheet
        open={renaming}
        onOpenChange={setRenaming}
        plan={plan}
        list={siblings}
        workout={workout}
        onRemoved={back}
      />
      <AddExerciseModal
        open={adding}
        onOpenChange={setAdding}
        library={libQ.data ?? []}
        onAdd={add}
      />
      <PrescriptionSheet
        exercise={editing}
        list={list}
        onClose={() => setEditing(null)}
        onEditLibrary={
          libOf(editing) &&
          (() => {
            setEditLib(libOf(editing)!);
            setEditing(null);
          })
        }
      />
      <FormSheet
        open={!!editLib}
        onOpenChange={(open) => !open && setEditLib(null)}
        title="Editar exercício"
      >
        {editLib && (
          <ExerciseForm
            key={editLib.id}
            initial={editLib}
            library={libQ.data ?? []}
            onSaved={() => {
              toast.success("Exercício atualizado");
              setEditLib(null);
            }}
          />
        )}
      </FormSheet>
      {detailsSheet}
    </>
  );
}
