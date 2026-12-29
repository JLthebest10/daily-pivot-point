import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Check, ChevronRight, Pencil, Plus } from "lucide-react";
import { useList } from "@/lib/db";
import type { WorkoutExercise } from "@/lib/training";
import {
  LEVELS,
  frequencyText,
  nextWorkout,
  planWorkouts,
  targetPerWeek,
  timesThisWeek,
  whenText,
  workoutTag,
} from "@/lib/training-plans";
import { Button } from "@/components/ui/button";
import { EmptyState, LoadingList } from "@/components/ui-kit";
import { Surface } from "@/components/Surface";
import { Frequency } from "@/components/treino/Frequency";
import { PlanSheet, WorkoutSheet } from "@/components/treino/PlanSheets";
import { TrainingHeader } from "@/components/treino/TrainingHeader";
import { usePlans, useSessions, useWorkouts } from "@/components/treino/queries";

export const Route = createFileRoute("/_authenticated/treino/ficha/$id")({
  head: () => ({
    meta: [
      { title: "Ficha — Cerebrum" },
      { name: "description", content: "Os treinos da ficha e a frequência da semana." },
    ],
  }),
  component: PlanPage,
});

function PlanPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const plansQ = usePlans();
  const workoutsQ = useWorkouts();
  const exercises = (useList<WorkoutExercise>("exercises").data ?? []).filter((e) => !e.archived);
  const sessions = useSessions().data ?? [];
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);

  const plans = plansQ.data ?? [];
  const plan = plans.find((p) => p.id === id);
  if (!plan) {
    if (plansQ.isFetching) return <LoadingList />;
    return (
      <>
        <TrainingHeader back={{ to: "/treino" }} title="Ficha" />
        <EmptyState title="Esta ficha não existe mais." />
      </>
    );
  }
  const list = planWorkouts(plan, plans, workoutsQ.data ?? []);
  const next = nextWorkout(plan, list, sessions);
  const isDone = (w: (typeof list)[number]) => timesThisWeek(w, sessions) >= targetPerWeek(w);
  const goal = list.reduce((a, w) => a + targetPerWeek(w), 0);
  const done = list.reduce((a, w) => a + Math.min(targetPerWeek(w), timesThisWeek(w, sessions)), 0);

  return (
    <>
      <TrainingHeader
        back={{ to: "/treino" }}
        title={plan.name}
        subtitle={LEVELS[plan.level]!}
        action={
          <Button
            size="icon"
            className="size-11 rounded-full"
            onClick={() => setEditing(true)}
            aria-label="Editar ficha"
          >
            <Pencil />
          </Button>
        }
      />
      <div className="grid grid-cols-1 gap-3.5">
        {list.length > 0 && (
          <Surface glass="liquid" className="p-4">
            <p className="font-semibold">{frequencyText(plan, list)}</p>
            <p className="text-sm text-muted-foreground">
              {done} de {goal} {done === 1 ? "feito" : "feitos"} nesta semana
            </p>
            <Frequency plan={plan} list={list} sessions={sessions} />
          </Surface>
        )}
        {list.map((w) => {
          const count = exercises.filter((e) => e.workout_id === w.id).length;
          const when = whenText(plan, w, next);
          return (
            <Link key={w.id} to="/treino/$id" params={{ id: w.id }} className="block rounded-xl">
              <Surface glass="liquid" className="flex min-h-19 items-center gap-3.5 px-4 py-3.5">
                <strong className="tr-day">{workoutTag(plan, list, w)}</strong>
                <span className="min-w-0 flex-1">
                  <span className="block break-words text-[17px] font-semibold leading-snug">
                    {w.name}
                  </span>
                  <span className="block text-sm text-muted-foreground">
                    {w.focus ? `${w.focus} · ` : ""}
                    {count} {count === 1 ? "exercício" : "exercícios"}
                    {when && <b className="font-semibold text-foreground"> · {when}</b>}
                  </span>
                </span>
                {isDone(w) ? (
                  <span className="tr-ok">
                    <Check aria-label="Feito nesta semana" />
                  </span>
                ) : (
                  <ChevronRight
                    className="size-5 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                )}
              </Surface>
            </Link>
          );
        })}
        <Button className="h-13 w-full text-[17px]" onClick={() => setAdding(true)}>
          <Plus /> Adicionar treino
        </Button>
      </div>
      <PlanSheet
        open={editing}
        onOpenChange={setEditing}
        plan={plan}
        plans={plans}
        list={list}
        onRemoved={() => void navigate({ to: "/treino", replace: true })}
      />
      <WorkoutSheet
        open={adding}
        onOpenChange={setAdding}
        plan={plan}
        list={list}
        onCreated={(workout) => void navigate({ to: "/treino/$id", params: { id: workout } })}
      />
    </>
  );
}
