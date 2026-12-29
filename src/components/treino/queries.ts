import { useList } from "@/lib/db";
import type { LibraryExercise, Session, SetLog } from "@/lib/training";
import type { Plan, PlanWorkout } from "@/lib/training-plans";

/* As mesmas consultas em todas as telas do Treino: abrem na hora com o que já foi lido. */
export const usePlans = () => useList<Plan>("training_plans", { order: { column: "created_at" } });
export const useWorkouts = () =>
  useList<PlanWorkout>("workouts", { order: { column: "created_at" } });
export const useLibrary = () =>
  useList<LibraryExercise>("exercise_library", { order: { column: "name" } });
export const useSessions = () =>
  useList<Session>("workout_sessions", {
    order: { column: "created_at", ascending: false },
    all: true,
  });
/** Todas as séries: a evolução de um ano passa das 1000 linhas de uma consulta. */
export const useSets = () =>
  useList<SetLog>("exercise_sets", {
    order: { column: "created_at", ascending: false },
    all: true,
  });
