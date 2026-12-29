import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { formatDecimal } from "@/lib/training";
import { PERIODS, diffText, progress, progressText, type Period } from "@/lib/training-plans";
import { LoadingList } from "@/components/ui-kit";
import { Surface } from "@/components/Surface";
import { ExerciseSheet, type SheetExercise } from "@/components/treino/ExerciseSheet";
import { LoadChart } from "@/components/treino/LoadChart";
import { TrainingHeader } from "@/components/treino/TrainingHeader";
import { useLibrary, useSessions, useSets } from "@/components/treino/queries";

export const Route = createFileRoute("/_authenticated/treino/evolucao")({
  head: () => ({
    meta: [
      { title: "Evolução de carga — Cerebrum" },
      {
        name: "description",
        content: "Quanto a carga de cada exercício mudou, com gráficos e resumo.",
      },
    ],
  }),
  component: ProgressPage,
});

function ProgressPage() {
  const libQ = useLibrary();
  const sessQ = useSessions();
  const setsQ = useSets();
  const [period, setPeriod] = useState<Period>("60");
  const [open, setOpen] = useState<SheetExercise | null>(null);
  const all = useMemo(
    () => progress(libQ.data ?? [], setsQ.data ?? [], sessQ.data ?? [], period),
    [libQ.data, setsQ.data, sessQ.data, period],
  );
  return (
    <>
      <TrainingHeader
        back={{ to: "/treino" }}
        title="Evolução"
        subtitle="Sua carga ao longo do tempo"
      />
      <div className="tr-periods" role="group" aria-label="Período">
        {PERIODS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={period === key}
            onClick={() => setPeriod(key)}
          >
            {label}
          </button>
        ))}
      </div>
      {setsQ.isLoading || sessQ.isLoading || libQ.isLoading ? (
        <LoadingList />
      ) : (
        <div className="grid grid-cols-1 gap-3.5">
          <Surface glass="liquid" className="grid gap-3 p-4 leading-normal">
            {progressText(all, period).map((text) => (
              <p key={text}>{text}</p>
            ))}
          </Surface>
          {all.map((p) => (
            <button
              key={p.exercise.id}
              type="button"
              className="tr-plain block w-full"
              onClick={() => setOpen({ id: "", library_id: p.exercise.id, name: p.exercise.name })}
            >
              <Surface glass="liquid" className="flex min-h-19 items-center gap-2.5 px-4 py-3.5">
                <span className="min-w-0 flex-1">
                  <span className="block break-words text-[17px] font-semibold leading-snug">
                    {p.exercise.name}
                  </span>
                  <span className="num block text-sm text-muted-foreground">
                    {formatDecimal(p.from)} kg → {formatDecimal(p.to)} kg
                  </span>
                </span>
                <span className="w-16 shrink-0 min-[390px]:w-21">
                  <LoadChart mini points={p.points} name={p.exercise.name} />
                </span>
                <b className="num min-w-14 text-right font-semibold">{diffText(p.diff)}</b>
              </Surface>
            </button>
          ))}
        </div>
      )}
      <ExerciseSheet
        exercise={open}
        library={(libQ.data ?? []).find((l) => l.id === open?.library_id)}
        sets={setsQ.data ?? []}
        sessions={sessQ.data ?? []}
        onClose={() => setOpen(null)}
      />
    </>
  );
}
