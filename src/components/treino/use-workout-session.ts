import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { toast } from "sonner";
import { currentUserId, db, useList } from "@/lib/db";
import { toISODate } from "@/lib/format";
import {
  buildDraft,
  elapsedMs,
  exerciseHistory,
  parseDecimal,
  type DraftRow,
  type Session,
  type SetLog,
  type WorkoutExercise,
} from "@/lib/training";
import { exerciseSeconds, markSecond } from "@/lib/training-plans";

type HabitRow = { id: string; name: string; category: string; archived: boolean; target: number };
export type PauseState = { pausedMs: number; pausedAt: number | null; away?: boolean };
export type FinishedWorkout = {
  seconds: number;
  volume: number;
  lastVolume: number | null;
  habit: boolean;
  items: {
    id: string;
    name: string;
    sets: number;
    kg: number;
    before: number | null;
    seconds: number | null;
    volume: number;
  }[];
};

const NO_PAUSE: PauseState = { pausedMs: 0, pausedAt: null };
const pauseKey = (sid: string) => `treino-pause-${sid}`;
function readPause(sid: string): PauseState {
  try {
    return (
      (JSON.parse(localStorage.getItem(pauseKey(sid)) ?? "null") as PauseState | null) ?? NO_PAUSE
    );
  } catch {
    return NO_PAUSE;
  }
}

/** A sessão em andamento de um treino: séries salvas enquanto se digita, pausas, início e fim. */
export function useWorkoutSession(
  workoutId: string,
  list: WorkoutExercise[],
  sessQ: UseQueryResult<Session[]>,
  setsQ: UseQueryResult<SetLog[]>,
) {
  const qc = useQueryClient();
  const habits = useList<HabitRow>("habits", { eq: { archived: false } });
  const active = (sessQ.data ?? []).find(
    (s) => s.workout_id === workoutId && s.started_at && !s.finished_at,
  );

  /* ---------- rascunho da sessão (séries) ---------- */
  const [draft, setDraft] = useState<Record<string, DraftRow[]>>({});
  const draftRef = useRef<Record<string, DraftRow[]>>({});
  const draftSession = useRef<string | null>(null);
  const queues = useRef<Record<string, Promise<void>>>({});
  const timers = useRef<Record<string, number>>({});
  /** Séries seguintes com o mesmo peso da que está sendo digitada: mudam junto. */
  const linked = useRef<number[]>([]);
  const listKey = list.map((e) => e.id).join();

  /** Sessão cujas séries já foram lidas do servidor (ou que acabou de começar, ainda sem nenhuma). */
  const [fresh, setFresh] = useState<string>();
  useEffect(() => {
    if (!active || fresh === active.id) return;
    let alive = true;
    const ready = () => alive && setFresh(active.id);
    // Sem internet, vale a cópia do aparelho.
    if (navigator.onLine) void setsQ.refetch().finally(ready);
    else ready();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?.id, fresh]);

  useEffect(() => {
    if (!active) {
      if (draftSession.current) {
        draftSession.current = null;
        draftRef.current = {};
        setDraft({});
      }
      return;
    }
    // A cópia do aparelho pode ser de antes das últimas séries: montar por ela gravaria em dobro.
    if (!setsQ.data || !sessQ.data || fresh !== active.id) return;
    if (draftSession.current !== active.id) {
      draftSession.current = active.id;
      draftRef.current = {};
    }
    const next = { ...draftRef.current };
    let changed = false;
    for (const ex of list) {
      if (next[ex.id]) continue;
      const current = setsQ.data.filter(
        (s) => s.session_id === active.id && s.exercise_id === ex.id,
      );
      const prev = exerciseHistory(setsQ.data, sessQ.data, ex, active.id)[0]?.sets;
      next[ex.id] = buildDraft(ex.target_sets, ex.target_reps, current, prev);
      changed = true;
    }
    if (changed) {
      draftRef.current = next;
      setDraft(next);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?.id, setsQ.data, fresh, sessQ.data, listKey]);

  function commit(exId: string, rows: DraftRow[]) {
    draftRef.current = { ...draftRef.current, [exId]: rows };
    setDraft(draftRef.current);
  }

  /** Séries que não chegaram ao servidor: vão de novo quando a internet volta e antes de finalizar. */
  const unsaved = useRef(new Set<string>());

  function enqueue(exId: string, job: () => Promise<void>, key?: string) {
    const next = (queues.current[exId] ?? Promise.resolve())
      .catch(() => undefined)
      .then(job)
      .then(() => {
        if (key) unsaved.current.delete(key);
      })
      .catch((e: Error) => {
        if (key) unsaved.current.add(key);
        toast.error(
          key
            ? "Sem conexão. Pode continuar: salvo assim que ela voltar."
            : `Não foi possível salvar: ${e.message}`,
          { id: "treino-salvar" },
        );
      });
    queues.current[exId] = next;
    return next;
  }

  function saveRow(ex: WorkoutExercise, idx: number) {
    const session = active;
    if (!session) return Promise.resolve();
    return enqueue(
      ex.id,
      async () => {
        const row = draftRef.current[ex.id]?.[idx];
        if (!row) return;
        const values = {
          weight: parseDecimal(row.weight) ?? 0,
          reps: Number.parseInt(row.reps, 10) || 0,
          done: row.done,
          done_sec: row.done ? (row.sec ?? null) : null,
        };
        if (row.id) {
          const { error } = await db.from("exercise_sets").update(values).eq("id", row.id);
          if (error) throw error;
          return;
        }
        const { data, error } = await db
          .from("exercise_sets")
          .insert({
            ...values,
            user_id: await currentUserId(),
            session_id: session.id,
            exercise_id: ex.id,
            library_id: ex.library_id,
            set_number: idx + 1,
            date: session.date,
          })
          .select("id")
          .single();
        if (error) throw error;
        const rows = [...(draftRef.current[ex.id] ?? [])];
        if (rows[idx]) {
          rows[idx] = { ...rows[idx]!, id: data.id as string };
          commit(ex.id, rows);
        }
      },
      `${ex.id}:${idx}`,
    );
  }

  function scheduleSave(ex: WorkoutExercise, idx: number, delay = 600) {
    const key = `${ex.id}:${idx}`;
    window.clearTimeout(timers.current[key]);
    timers.current[key] = window.setTimeout(() => {
      delete timers.current[key];
      void saveRow(ex, idx);
    }, delay);
  }

  async function flushAll() {
    const pending = new Set([...Object.keys(timers.current), ...unsaved.current]);
    for (const key of pending) {
      window.clearTimeout(timers.current[key]);
      delete timers.current[key];
      const [exId, idx] = key.split(":");
      const ex = list.find((e) => e.id === exId);
      if (ex) void saveRow(ex, Number(idx));
    }
    await Promise.all(Object.values(queues.current));
  }

  // salva imediatamente se o app for para segundo plano / aba fechada
  const flushRef = useRef(flushAll);
  flushRef.current = flushAll;
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") void flushRef.current();
    };
    const onPageHide = () => void flushRef.current();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("online", onPageHide);
    // O sinal da academia oscila sem o aparelho ficar "offline": tenta de novo de tempos em tempos.
    const retry = window.setInterval(() => unsaved.current.size && void flushRef.current(), 15_000);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("online", onPageHide);
      window.clearInterval(retry);
      void flushRef.current();
    };
  }, []);

  function updateRow(
    ex: WorkoutExercise,
    idx: number,
    patch: Partial<DraftRow>,
    immediate = false,
  ) {
    const rows = [...(draftRef.current[ex.id] ?? [])];
    if (!rows[idx]) return;
    rows[idx] = { ...rows[idx]!, ...patch };
    commit(ex.id, rows);
    scheduleSave(ex, idx, immediate ? 0 : 600);
  }

  function focusWeight(ex: WorkoutExercise, idx: number) {
    const rows = draftRef.current[ex.id] ?? [];
    linked.current = rows.flatMap((r, i) =>
      i > idx && !r.done && r.weight === rows[idx]?.weight ? [i] : [],
    );
  }

  function setWeight(ex: WorkoutExercise, idx: number, weight: string) {
    for (const i of [idx, ...linked.current]) updateRow(ex, i, { weight });
  }

  /** Marca ou desmarca a série; devolve o que aconteceu com o exercício e com o treino. */
  function toggleRow(ex: WorkoutExercise, idx: number) {
    const row = draftRef.current[ex.id]?.[idx];
    if (!row || !active?.started_at) return null;
    const done = !row.done;
    const others = Object.entries(draftRef.current).flatMap(([id, rows]) =>
      rows.filter((r, i) => r.done && !(id === ex.id && i === idx)).map((r) => r.sec),
    );
    const now = Math.round(
      elapsedMs(active.started_at, pause.pausedMs, pause.pausedAt, Date.now()) / 1000,
    );
    updateRow(ex, idx, done ? { done, sec: markSecond(row.sec, others, now) } : { done }, true);
    const left = list.some((e) => (draftRef.current[e.id] ?? []).some((r) => !r.done));
    return { done, workoutDone: !left };
  }

  function addRow(ex: WorkoutExercise) {
    const rows = [...(draftRef.current[ex.id] ?? [])];
    const last = rows[rows.length - 1];
    rows.push({
      weight: last?.weight ?? "",
      reps: last?.reps ?? String(ex.target_reps),
      done: false,
    });
    commit(ex.id, rows);
    scheduleSave(ex, rows.length - 1, 0);
  }

  function removeRow(ex: WorkoutExercise) {
    const rows = [...(draftRef.current[ex.id] ?? [])];
    if (rows.length <= 1) return;
    const idx = rows.length - 1;
    window.clearTimeout(timers.current[`${ex.id}:${idx}`]);
    delete timers.current[`${ex.id}:${idx}`];
    commit(ex.id, rows.slice(0, -1));
    void enqueue(ex.id, async () => {
      // id pode ter chegado depois de um insert pendente
      const { error } = await db
        .from("exercise_sets")
        .delete()
        .eq("session_id", active!.id)
        .eq("exercise_id", ex.id)
        .eq("set_number", idx + 1);
      if (error) throw error;
    });
  }

  /* ---------- cronômetro / pausa ---------- */
  const [pause, setPauseState] = useState<PauseState>(NO_PAUSE);
  // Antes de pintar: quem saiu do treino não vê a tela dele piscar.
  useLayoutEffect(() => {
    if (active) setPauseState(readPause(active.id));
  }, [active?.id]);

  function setPause(next: PauseState) {
    if (!active) return;
    localStorage.setItem(pauseKey(active.id), JSON.stringify(next));
    setPauseState(next);
  }
  const resumed = (): PauseState => ({
    pausedMs: pause.pausedMs + (pause.pausedAt ? Date.now() - pause.pausedAt : 0),
    pausedAt: null,
  });
  const togglePause = () =>
    setPause(pause.pausedAt ? resumed() : { ...pause, pausedAt: Date.now() });
  /** Sai da tela do treino sem perder nada: ele fica pausado até a volta. */
  const leave = () => setPause({ ...pause, pausedAt: pause.pausedAt ?? Date.now(), away: true });
  const comeBack = () => setPause(resumed());

  const seconds = useMemo(
    () =>
      exerciseSeconds(
        Object.entries(draft).flatMap(([exercise, rows]) =>
          rows.filter((r) => r.done).map((r) => ({ exercise, sec: r.sec })),
        ),
      ),
    [draft],
  );

  /* ---------- iniciar / finalizar ---------- */
  const [busy, setBusy] = useState(false);

  async function start() {
    setBusy(true);
    try {
      const today = toISODate();
      const { data, error } = await db
        .from("workout_sessions")
        .insert({
          user_id: await currentUserId(),
          workout_id: workoutId,
          date: today,
          started_at: new Date().toISOString(),
        })
        .select("id")
        .single();
      if (error) throw error;
      setFresh(data.id as string);
      await qc.invalidateQueries({ queryKey: ["workout_sessions"] });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function markWorkoutHabit(user_id: string, date: string) {
    const candidates = (habits.data ?? []).filter(
      (h) =>
        h.category?.toLowerCase() === "treino" || /trein|academ|muscul|exerc/i.test(h.name ?? ""),
    );
    for (const h of candidates) {
      const { data: existing } = await db
        .from("habit_completions")
        .select("id")
        .eq("habit_id", h.id)
        .eq("date", date)
        .maybeSingle();
      if (existing) continue;
      await db
        .from("habit_completions")
        .insert({ habit_id: h.id, date, value: h.target ?? 1, user_id });
    }
    return candidates.length;
  }

  function summary(elapsed: number) {
    const sets = setsQ.data ?? [];
    const last = (sessQ.data ?? [])
      .filter((s) => s.workout_id === workoutId && s.finished_at)
      .reduce<Session | undefined>(
        (a, s) => (!a || s.finished_at! > a.finished_at! ? s : a),
        undefined,
      );
    const lastSets = sets.filter((s) => s.session_id === last?.id && s.done);
    const items = list.flatMap((ex) => {
      const done = (draftRef.current[ex.id] ?? []).filter((r) => r.done);
      if (!done.length) return [];
      const kg = done.map((r) => parseDecimal(r.weight) ?? 0);
      const before = exerciseHistory(sets, sessQ.data ?? [], ex, active?.id)[0]?.sets.map((s) =>
        Number(s.weight),
      );
      return [
        {
          id: ex.id,
          name: ex.name,
          sets: done.length,
          kg: Math.max(...kg),
          before: before ? Math.max(...before) : null,
          seconds: seconds.get(ex.id) ?? null,
          volume: done.reduce((a, r, i) => a + kg[i]! * (Number.parseInt(r.reps, 10) || 0), 0),
        },
      ];
    });
    return {
      seconds: Math.round(elapsed / 1000),
      items,
      volume: items.reduce((a, i) => a + i.volume, 0),
      lastVolume: lastSets.length
        ? lastSets.reduce((a, s) => a + Number(s.weight) * s.reps, 0)
        : null,
    };
  }

  async function finish(): Promise<FinishedWorkout | null> {
    if (!active?.started_at) return null;
    setBusy(true);
    try {
      const elapsed = elapsedMs(active.started_at, pause.pausedMs, pause.pausedAt, Date.now());
      await flushAll();
      if (unsaved.current.size)
        throw new Error("Sem conexão para salvar o treino. Tente finalizar de novo em instantes.");
      const user_id = await currentUserId();
      const duration = Math.max(1, Math.round(elapsed / 60000));
      const { error } = await db
        .from("workout_sessions")
        .update({ finished_at: new Date().toISOString(), duration_min: duration })
        .eq("id", active.id);
      if (error) throw error;
      localStorage.removeItem(pauseKey(active.id));
      const finished = summary(elapsed);
      const marked = await markWorkoutHabit(user_id, active.date);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["workout_sessions"] }),
        qc.invalidateQueries({ queryKey: ["exercise_sets"] }),
        qc.invalidateQueries({ queryKey: ["habit_completions"] }),
      ]);
      return { ...finished, habit: marked > 0 };
    } catch (e) {
      toast.error((e as Error).message);
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function discard() {
    if (!active) return;
    setBusy(true);
    try {
      Object.values(timers.current).forEach((t) => window.clearTimeout(t));
      timers.current = {};
      await Promise.all(Object.values(queues.current));
      const { error } = await db.from("workout_sessions").delete().eq("id", active.id);
      if (error) throw error;
      unsaved.current.clear();
      localStorage.removeItem(pauseKey(active.id));
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["workout_sessions"] }),
        qc.invalidateQueries({ queryKey: ["exercise_sets"] }),
      ]);
      toast.success("Treino descartado");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return {
    active,
    draft,
    seconds,
    pause,
    busy,
    ready: list.every((e) => draft[e.id]),
    updateRow,
    focusWeight,
    setWeight,
    toggleRow,
    addRow,
    removeRow,
    togglePause,
    leave,
    comeBack,
    start,
    finish,
    discard,
  };
}
export type WorkoutRunState = ReturnType<typeof useWorkoutSession>;
