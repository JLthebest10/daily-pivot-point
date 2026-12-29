import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ChartLine, ChevronRight, Library, Plus, Trash2 } from "lucide-react";
import { useList } from "@/lib/db";
import type { LibraryExercise, WorkoutExercise } from "@/lib/training";
import {
  LEVELS,
  activePlan,
  frequencyText,
  planWorkouts,
  summaryIsDue,
  type Plan,
} from "@/lib/training-plans";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorNote, LoadingList, PageHeader } from "@/components/ui-kit";
import { Surface } from "@/components/Surface";
import { ExerciseThumb } from "@/components/treino/ExerciseMedia";
import { Frequency } from "@/components/treino/Frequency";
import { PlanSheet, RemovePlan } from "@/components/treino/PlanSheets";
import { useLibrary, usePlans, useSessions, useWorkouts } from "@/components/treino/queries";

export const Route = createFileRoute("/_authenticated/treino/")({
  head: () => ({
    meta: [
      { title: "Treino — Cerebrum" },
      { name: "description", content: "Suas fichas, exercícios e evolução de carga." },
      { property: "og:title", content: "Treino — Cerebrum" },
      { property: "og:description", content: "Suas fichas, exercícios e evolução de carga." },
    ],
  }),
  component: PlansPage,
});

function PlansPage() {
  const navigate = useNavigate();
  const plansQ = usePlans();
  const workoutsQ = useWorkouts();
  const exercisesQ = useList<WorkoutExercise>("exercises");
  const libraryQ = useLibrary();
  const sessions = useSessions().data ?? [];
  const [creating, setCreating] = useState(false);
  const [removing, setRemoving] = useState<Plan>();

  const plans = plansQ.data ?? [];
  const inUse = activePlan(plans)?.id;
  const library = new Map((libraryQ.data ?? []).map((l) => [l.id, l]));
  /** A mídia que representa o treino: a do primeiro exercício que tiver uma, sem repetir as anteriores. */
  const cover = (workoutId: string, used: LibraryExercise[]) =>
    (exercisesQ.data ?? [])
      .filter((e) => e.workout_id === workoutId && !e.archived)
      .sort((a, b) => a.order_index - b.order_index)
      .map((e) => library.get(e.library_id ?? ""))
      .find((l) => l?.media_path && !used.includes(l));

  return (
    <>
      <PageHeader
        title="Treino"
        subtitle="Minhas fichas"
        action={
          <div className="flex gap-2">
            <Button asChild size="icon" className="size-11 rounded-full">
              <Link to="/treino/evolucao" aria-label="Evolução">
                <ChartLine />
              </Link>
            </Button>
            <Button asChild size="icon" className="size-11 rounded-full">
              <Link to="/treino/exercicios" aria-label="Biblioteca de exercícios">
                <Library />
              </Link>
            </Button>
            <Button className="h-11" onClick={() => setCreating(true)}>
              <Plus /> Ficha
            </Button>
          </div>
        }
      />
      <ErrorNote error={plansQ.error ?? workoutsQ.error} />
      {summaryIsDue(sessions) && (
        <Link to="/treino/evolucao" className="mb-3.5 block">
          <Surface glass="liquid" className="flex items-center gap-3 px-4 py-3.5">
            <ChartLine className="size-5 shrink-0" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <b className="block font-semibold">Seu resumo de 2 meses está pronto</b>
              <span className="text-sm text-muted-foreground">Veja quanto suas cargas mudaram</span>
            </span>
            <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
          </Surface>
        </Link>
      )}
      {plansQ.isLoading || workoutsQ.isLoading ? (
        <LoadingList />
      ) : plans.length === 0 ? (
        !plansQ.error && (
          <EmptyState
            title="Nenhuma ficha"
            description="Crie uma ficha. Dentro dela você coloca os treinos e, em cada treino, os exercícios."
            actionLabel="Criar ficha"
            onAction={() => setCreating(true)}
          />
        )
      ) : (
        <ul className="grid grid-cols-1 gap-3.5">
          {plans.map((plan) => {
            const list = planWorkouts(plan, plans, workoutsQ.data ?? []);
            const covers = list
              .reduce<LibraryExercise[]>((a, w) => [...a, cover(w.id, a) ?? []].flat(), [])
              .slice(0, 3);
            return (
              <li key={plan.id}>
                {/* O cartão todo abre a ficha; a lixeira fica por cima. */}
                <Surface glass="liquid" className="relative overflow-hidden">
                  {covers.length > 0 && (
                    <div className="tr-covers">
                      {covers.map((l, i) => (
                        <ExerciseThumb
                          key={i}
                          interactive={false}
                          path={l.media_path}
                          type={l.media_type}
                          name={l.name}
                        />
                      ))}
                    </div>
                  )}
                  <div className="p-4">
                    <div className="flex items-center gap-2.5">
                      <h2 className="min-w-0 break-words text-xl font-semibold leading-tight">
                        <Link
                          to="/treino/ficha/$id"
                          params={{ id: plan.id }}
                          className="outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:outline-2 focus-visible:after:outline-ring"
                        >
                          {plan.name}
                        </Link>
                      </h2>
                      {plan.id === inUse && plans.length > 1 && (
                        <span className="tr-badge">Em uso</span>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="plain-control relative z-10 -my-2.5 -mr-2.5 ml-auto size-11 shrink-0 text-muted-foreground"
                        aria-label={`Excluir ficha ${plan.name}`}
                        onClick={() => setRemoving(plan)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {LEVELS[plan.level]} · {frequencyText(plan, list)}
                    </p>
                    {list.length > 0 && <Frequency plan={plan} list={list} sessions={sessions} />}
                  </div>
                </Surface>
              </li>
            );
          })}
        </ul>
      )}
      <RemovePlan
        plan={removing}
        plans={plans}
        list={removing ? planWorkouts(removing, plans, workoutsQ.data ?? []) : []}
        onClose={() => setRemoving(undefined)}
      />
      <PlanSheet
        open={creating}
        onOpenChange={setCreating}
        plans={plans}
        onCreated={(id) => void navigate({ to: "/treino/ficha/$id", params: { id } })}
      />
    </>
  );
}
