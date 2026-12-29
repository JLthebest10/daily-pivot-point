import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Check, Minus, Pause, Play, Plus, Timer, X } from "lucide-react";
import {
  belongsTo,
  elapsedMs,
  exerciseHistory,
  formatClock,
  formatDecimal,
  repsLabel,
  sanitizeDecimalInput,
  type LibraryExercise,
  type Session,
  type SetLog,
  type WorkoutExercise,
} from "@/lib/training";
import { pastSeconds } from "@/lib/training-plans";
import { Button } from "@/components/ui/button";
import { Surface } from "@/components/Surface";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { hasPicture } from "@/lib/mannequins";
import { tapHaptic } from "@/lib/tap-haptic";
import { ExerciseMedia } from "./ExerciseMedia";
import { Confirm } from "./PlanSheets";
import { RestBar, type RestHandle } from "./RestBar";
import type { FinishedWorkout, PauseState, WorkoutRunState } from "./use-workout-session";

/** Só o relógio se redesenha a cada segundo, não os cartões. */
function Clock({ startedAt, pause }: { startedAt: string; pause: PauseState }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    setNow(Date.now());
    if (pause.pausedAt) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [pause]);
  return (
    <strong
      className={cn("num text-[26px] font-semibold", pause.pausedAt && "opacity-50")}
      role="timer"
    >
      {formatClock(elapsedMs(startedAt, pause.pausedMs, pause.pausedAt, now))}
    </strong>
  );
}

/** O treino acontecendo: a tela toda é dele, com a mídia, as séries e o descanso. */
export function WorkoutRun({
  name,
  list,
  library,
  sessions,
  sets,
  run,
  onFinished,
  onDetails,
}: {
  name: string;
  list: WorkoutExercise[];
  library: Map<string, LibraryExercise>;
  sessions: Session[];
  sets: SetLog[];
  run: WorkoutRunState;
  onFinished: (result: FinishedWorkout) => void;
  onDetails: (ex: WorkoutExercise) => void;
}) {
  const { active, draft, pause } = run;
  const rest = useRef<RestHandle>(null);
  const [ask, setAsk] = useState<"finish" | "leave" | "discard" | null>(null);

  useLayoutEffect(() => {
    document.documentElement.dataset.training = "";
    window.scrollTo(0, 0);
    return () => {
      delete document.documentElement.dataset.training;
    };
  }, []);

  const past = useMemo(
    () =>
      new Map(
        list.map((ex) => {
          const history = exerciseHistory(sets, sessions, ex, active?.id);
          const seconds = pastSeconds(sets, (s) => belongsTo(s, ex));
          return [
            ex.id,
            { sets: history[0]?.sets, seconds: seconds.get(history[0]?.session_id ?? "") },
          ];
        }),
      ),
    [list, sets, sessions, active?.id],
  );
  if (!active?.started_at) return null;

  const all = list.flatMap((e) => draft[e.id] ?? []);
  const done = all.filter((r) => r.done).length;
  const finish = () => void run.finish().then((result) => result && onFinished(result));

  return (
    <div className="tr-run">
      <div className="tr-run-head">
        <Button
          size="icon"
          className="size-11 rounded-full"
          onClick={() => setAsk("leave")}
          aria-label="Sair do treino"
        >
          <X />
        </Button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[17px] font-semibold leading-snug">{name}</h1>
          <p className="num text-sm text-muted-foreground">
            {done} de {all.length} séries
          </p>
        </div>
        <Clock startedAt={active.started_at} pause={pause} />
        <Button
          size="icon"
          className="size-11 rounded-full"
          onClick={run.togglePause}
          aria-label={pause.pausedAt ? "Continuar treino" : "Pausar treino"}
        >
          {pause.pausedAt ? <Play /> : <Pause />}
        </Button>
      </div>

      <ul className="grid grid-cols-1 gap-3.5">
        {list.map((ex) => {
          const lib = ex.library_id ? library.get(ex.library_id) : undefined;
          const pictured = lib ?? { name: ex.name, media_path: null, media_type: null };
          const rows = draft[ex.id] ?? [];
          const before = past.get(ex.id);
          const complete = rows.length > 0 && rows.every((r) => r.done);
          const seconds = run.seconds.get(ex.id);
          return (
            <li key={ex.id}>
              <Surface glass="liquid" className="overflow-hidden">
                <ExerciseMedia
                  exercise={pictured}
                  className={hasPicture(pictured) ? "" : "tr-media-low"}
                />
                <div className="p-4">
                  <button
                    type="button"
                    className="tr-plain flex w-full items-center gap-3"
                    onClick={() => onDetails(ex)}
                  >
                    <span className="min-w-0 flex-1 text-[17px] font-semibold leading-snug">
                      {ex.name}
                    </span>
                    {complete ? (
                      <span className="tr-ok">
                        <Check aria-label="Completo" />
                      </span>
                    ) : (
                      <span className="num text-sm text-muted-foreground">
                        {ex.target_sets} × {repsLabel(ex)}
                      </span>
                    )}
                  </button>
                  {ex.note && <p className="mt-1 text-sm text-muted-foreground">{ex.note}</p>}

                  <div className="tr-sets num">
                    <span>Série</span>
                    <span>Última vez</span>
                    <span>kg</span>
                    <span>Reps</span>
                    <span aria-hidden="true" />
                    {rows.map((r, i) => {
                      const last = before?.sets?.[i];
                      return (
                        <div key={i} className="contents">
                          <b>{i + 1}</b>
                          <small>
                            {last
                              ? `${formatDecimal(last.weight)} kg × ${last.reps}`
                              : "sem registro"}
                          </small>
                          <input
                            inputMode="decimal"
                            aria-label={`Peso da série ${i + 1}, em quilos`}
                            value={r.weight}
                            placeholder="0"
                            onFocus={(e) => {
                              run.focusWeight(ex, i);
                              e.currentTarget.select();
                            }}
                            onChange={(e) =>
                              run.setWeight(ex, i, sanitizeDecimalInput(e.target.value))
                            }
                          />
                          <input
                            inputMode="numeric"
                            aria-label={`Repetições da série ${i + 1}`}
                            value={r.reps}
                            placeholder="0"
                            onFocus={(e) => e.currentTarget.select()}
                            onChange={(e) =>
                              run.updateRow(ex, i, {
                                reps: e.target.value.replace(/\D/g, "").slice(0, 3),
                              })
                            }
                          />
                          <button
                            ref={tapHaptic}
                            type="button"
                            aria-label={`Série ${i + 1} feita`}
                            aria-pressed={r.done}
                            onClick={() => {
                              const change = run.toggleRow(ex, i);
                              if (!change?.done) return;
                              if (change.workoutDone) rest.current?.stop();
                              else rest.current?.start(ex.rest_sec);
                            }}
                          >
                            <Check aria-hidden="true" />
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {complete && seconds != null && (
                    <div className="tr-took" role="status">
                      <Timer aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <p>Tempo neste exercício</p>
                        {before?.seconds != null && (
                          <p className="num text-sm text-muted-foreground">
                            Última vez: {formatClock(before.seconds * 1000)}
                          </p>
                        )}
                      </div>
                      <strong className="num">{formatClock(seconds * 1000)}</strong>
                    </div>
                  )}

                  <div className="-mb-1.5 mt-2 flex gap-1">
                    <Button
                      variant="ghost"
                      className="h-10 text-muted-foreground"
                      onClick={() => run.addRow(ex)}
                    >
                      <Plus /> Série
                    </Button>
                    <Button
                      variant="ghost"
                      className="h-10 text-muted-foreground"
                      onClick={() => run.removeRow(ex)}
                      disabled={rows.length <= 1}
                    >
                      <Minus /> Série
                    </Button>
                  </div>
                </div>
              </Surface>
            </li>
          );
        })}
      </ul>
      <Button
        variant="primary"
        className="mt-4 h-13 w-full text-[17px]"
        disabled={run.busy || !run.ready}
        onClick={() => (done < all.length ? setAsk("finish") : finish())}
      >
        Finalizar treino
      </Button>
      <RestBar ref={rest} />

      <Confirm
        open={ask === "finish"}
        onOpenChange={(open) => !open && setAsk(null)}
        title="Finalizar treino?"
        text={
          done === 0
            ? "Nenhuma série foi marcada. Só as séries marcadas entram no histórico."
            : `${all.length - done === 1 ? "Falta 1 série" : `Faltam ${all.length - done} séries`}. Só as marcadas entram no histórico.`
        }
        action="Finalizar"
        onConfirm={finish}
      />
      <AlertDialog
        open={ask === "leave"}
        // "Descartar" abre a próxima pergunta antes de esta fechar.
        onOpenChange={(open) => !open && setAsk((a) => (a === "leave" ? null : a))}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Sair do treino?</AlertDialogTitle>
            <AlertDialogDescription>
              Ele fica pausado, com tudo o que você já marcou, e continua de onde parou.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Ficar no treino</AlertDialogCancel>
            <AlertDialogAction onClick={() => setAsk("discard")}>Descartar</AlertDialogAction>
            <AlertDialogAction
              onClick={() => {
                rest.current?.stop();
                run.leave();
              }}
            >
              Pausar e sair
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Confirm
        open={ask === "discard"}
        onOpenChange={(open) => !open && setAsk(null)}
        title="Descartar este treino?"
        text="As séries marcadas hoje serão apagadas. Os treinos anteriores não mudam."
        action="Descartar"
        onConfirm={() => void run.discard()}
      />
    </div>
  );
}
