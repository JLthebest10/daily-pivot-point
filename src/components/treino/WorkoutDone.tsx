import { useLayoutEffect } from "react";
import { Link } from "@tanstack/react-router";
import { ChartLine, Check } from "lucide-react";
import { formatClock, formatDecimal } from "@/lib/training";
import { diffText } from "@/lib/training-plans";
import { Button } from "@/components/ui/button";
import { Surface } from "@/components/Surface";
import type { FinishedWorkout } from "./use-workout-session";

/** O fim do treino: o tempo de cada exercício e o que mudou nas cargas. */
export function WorkoutDone({
  name,
  result,
  onClose,
}: {
  name: string;
  result: FinishedWorkout;
  onClose: () => void;
}) {
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  const { items, volume, lastVolume } = result;
  const total = Math.round(volume);
  const numbers = [
    [formatClock(result.seconds * 1000), "duração"],
    [String(items.reduce((a, i) => a + i.sets, 0)), "séries"],
    [total.toLocaleString("pt-BR"), "kg no total"],
  ];
  return (
    <div className="grid gap-4">
      <div className="grid justify-items-center gap-1.5 py-6 text-center">
        <span className="tr-ok tr-ok-big">
          <Check aria-hidden="true" />
        </span>
        <h1 className="mt-3 text-[1.75rem] font-bold tracking-tight">Treino concluído</h1>
        <p className="text-muted-foreground">
          {name}
          {result.habit && " · hábito marcado"}
        </p>
      </div>
      <Surface glass="liquid" className="p-4">
        <dl className="tr-numbers">
          {numbers.map(([value, label]) => (
            <div key={label}>
              <dd className="num">{value}</dd>
              <dt>{label}</dt>
            </div>
          ))}
        </dl>
        {lastVolume != null && total > 0 && (
          <p className="mt-3 text-center text-sm text-muted-foreground">
            {total === Math.round(lastVolume)
              ? "O mesmo peso total da última vez."
              : `${total > lastVolume ? "Mais" : "Menos"} que da última vez, quando foram ${Math.round(lastVolume).toLocaleString("pt-BR")} kg.`}
          </p>
        )}
      </Surface>
      {items.length > 0 ? (
        <Surface glass="liquid" className="px-4">
          <ul className="divide-y divide-border">
            {items.map((i) => (
              <li key={i.id} className="flex items-center gap-4 py-3.5">
                <div className="min-w-0 flex-1">
                  <p className="font-medium leading-snug">{i.name}</p>
                  <p className="num mt-0.5 text-sm text-muted-foreground">
                    {i.sets} {i.sets === 1 ? "série" : "séries"} · {formatDecimal(i.kg)} kg
                    {" · "}
                    <span className={i.before != null && i.kg > i.before ? "text-success" : ""}>
                      {i.before == null ? "primeira vez" : diffText(i.kg - i.before)}
                    </span>
                  </p>
                </div>
                {i.seconds != null && (
                  <strong className="num text-lg font-semibold" aria-label="Tempo no exercício">
                    {formatClock(i.seconds * 1000)}
                  </strong>
                )}
              </li>
            ))}
          </ul>
        </Surface>
      ) : (
        <p className="py-4 text-center text-muted-foreground">Nenhuma série marcada desta vez.</p>
      )}
      <Button asChild className="h-13 text-[17px]">
        <Link to="/treino/evolucao">
          <ChartLine /> Ver evolução
        </Link>
      </Button>
      <Button variant="primary" className="h-13 text-[17px]" onClick={onClose}>
        Concluir
      </Button>
    </div>
  );
}
