/** Regras puras das fichas, da frequência, do tempo por exercício e da evolução de carga. */
import { addDays, fromISODate, startOfWeek, toISODate } from "@/lib/format";
import { formatDecimal, type LibraryExercise, type Session, type SetLog } from "@/lib/training";

export const LEVELS = ["Iniciante", "Intermediário", "Avançado"] as const;
export const DAY_NAMES = [
  "Domingo",
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
] as const;
export const DAY_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"] as const;
/** A semana do treino começa na segunda. */
export const WEEK = [1, 2, 3, 4, 5, 6, 0] as const;

export type Plan = {
  id: string;
  name: string;
  level: number;
  kind: "week" | "number";
  active: boolean;
  created_at: string;
};
export type PlanWorkout = {
  id: string;
  name: string;
  focus: string | null;
  weekdays: number[];
  plan_id: string | null;
  order_index: number;
  archived: boolean;
};

const mondayFirst = (day: number) => (day + 6) % 7;
export const sortDays = (days: number[]) =>
  [...days].sort((a, b) => mondayFirst(a) - mondayFirst(b));

/** "a, b e c" */
export function joinNames(names: string[]) {
  return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} e ${names.at(-1)}`;
}

export const activePlan = (plans: Plan[]) => plans.find((p) => p.active) ?? plans[0];

/** Os treinos da ficha, na ordem em que são feitos. Um treino sem ficha aparece na que está em uso. */
export function planWorkouts(plan: Plan, plans: Plan[], workouts: PlanWorkout[]) {
  const home = activePlan(plans)?.id;
  const first = (w: PlanWorkout) =>
    w.weekdays.length ? Math.min(...w.weekdays.map(mondayFirst)) : 7;
  return workouts
    .filter((w) => !w.archived && (w.plan_id ?? home) === plan.id)
    .sort(
      (a, b) => (plan.kind === "week" ? first(a) - first(b) : 0) || a.order_index - b.order_index,
    );
}

/** Posição do treino em uma ficha numérica (1, 2, 3…). */
export const workoutNumber = (list: PlanWorkout[], w: PlanWorkout) =>
  list.findIndex((x) => x.id === w.id) + 1;

export function workoutTag(plan: Plan, list: PlanWorkout[], w: PlanWorkout) {
  if (plan.kind === "number") return String(workoutNumber(list, w));
  return (
    sortDays(w.weekdays)
      .map((d) => DAY_SHORT[d])
      .join(" ") || "Livre"
  );
}

export function workoutLabel(plan: Plan, list: PlanWorkout[], w: PlanWorkout) {
  if (plan.kind === "number") return `Treino ${workoutNumber(list, w)}`;
  return joinNames(sortDays(w.weekdays).map((d) => DAY_NAMES[d]!)) || "Sem dia definido";
}

export function frequencyText(plan: Plan, list: PlanWorkout[]) {
  if (!list.length) return "Nenhum treino ainda";
  if (plan.kind === "number")
    return list.length === 1 ? "1 treino" : `${list.length} treinos, um depois do outro`;
  const days = sortDays([...new Set(list.flatMap((w) => w.weekdays))]);
  if (!days.length) return "Sem dias definidos";
  const inRow =
    days.length > 2 && mondayFirst(days.at(-1)!) - mondayFirst(days[0]!) === days.length - 1;
  const which = inRow
    ? `${DAY_NAMES[days[0]!]!.toLowerCase()} a ${DAY_NAMES[days.at(-1)!]!.toLowerCase()}`
    : joinNames(days.map((d) => DAY_SHORT[d]!.toLowerCase()));
  return `${days.length}x por semana · ${which}`;
}

/** Quantas vezes o treino foi feito nesta semana (de segunda a domingo). */
export function timesThisWeek(w: PlanWorkout, sessions: Session[], today = new Date()) {
  const from = toISODate(addDays(startOfWeek(today), today.getDay() === 0 ? -6 : 1));
  return sessions.filter((s) => s.workout_id === w.id && s.finished_at && s.date >= from).length;
}
export const targetPerWeek = (w: PlanWorkout) => Math.max(1, w.weekdays.length);

/** O treino da vez: o de hoje, o próximo dia ou o seguinte da sequência. */
export function nextWorkout(
  plan: Plan,
  list: PlanWorkout[],
  sessions: Session[],
  today = new Date(),
) {
  if (plan.kind === "week") {
    for (let i = 0; i < 7; i++) {
      const w = list.find((x) => x.weekdays.includes((today.getDay() + i) % 7));
      if (w) return w;
    }
    return list[0];
  }
  const last = sessions
    .filter((s) => s.finished_at && list.some((w) => w.id === s.workout_id))
    .reduce<Session | undefined>(
      (a, s) => (!a || s.finished_at! > a.finished_at! ? s : a),
      undefined,
    );
  return last ? list[(list.findIndex((w) => w.id === last.workout_id) + 1) % list.length] : list[0];
}

export function whenText(
  plan: Plan,
  w: PlanWorkout,
  next: PlanWorkout | undefined,
  today = new Date(),
) {
  if (plan.kind === "number") return next?.id === w.id ? "Próximo" : "";
  if (w.weekdays.includes(today.getDay())) return "Hoje";
  return w.weekdays.includes((today.getDay() + 1) % 7) ? "Amanhã" : "";
}

/* ---------- tempo de cada exercício ---------- */

export type Mark = { exercise: string; sec: number | null | undefined };

/**
 * Cada série concluída soma ao seu exercício o tempo desde a série anterior, qualquer que seja o
 * exercício: descanso e troca de aparelho entram, e exercícios alternados não contam duas vezes.
 */
export function exerciseSeconds(marks: Mark[]): Map<string, number> {
  const out = new Map<string, number>();
  let before = 0;
  for (const m of marks.filter((x) => x.sec != null).sort((a, b) => a.sec! - b.sec!)) {
    out.set(m.exercise, (out.get(m.exercise) ?? 0) + m.sec! - before);
    before = m.sec!;
  }
  return out;
}

/** Instante de uma série marcada de novo: o de antes, se já houve outra depois dela. */
export function markSecond(
  old: number | null | undefined,
  others: (number | null | undefined)[],
  now: number,
) {
  return old != null && others.some((s) => s != null && s > old) ? old : now;
}

/** Tempo do exercício em cada sessão, pelo id da sessão. */
export function pastSeconds(sets: SetLog[], isOne: (s: SetLog) => boolean) {
  const bySession = new Map<string, Mark[]>();
  for (const s of sets) {
    if (!s.done || s.done_sec == null) continue;
    const marks = bySession.get(s.session_id) ?? [];
    marks.push({ exercise: isOne(s) ? "this" : "other", sec: s.done_sec });
    bySession.set(s.session_id, marks);
  }
  const out = new Map<string, number>();
  for (const [id, marks] of bySession) {
    const sec = exerciseSeconds(marks).get("this");
    if (sec != null) out.set(id, sec);
  }
  return out;
}

/* ---------- evolução ---------- */

export const PERIODS = [
  ["30", "30 dias"],
  ["60", "2 meses"],
  ["all", "Tudo"],
] as const;
export type Period = (typeof PERIODS)[number][0];

export type LoadPoint = { session_id: string; date: string; kg: number; sets: SetLog[] };
export type Progress = {
  exercise: LibraryExercise;
  points: LoadPoint[];
  from: number;
  to: number;
  diff: number;
  pct: number;
};

/** Maior carga de cada sessão, por exercício da biblioteca; os que mais subiram primeiro. */
export function progress(
  library: LibraryExercise[],
  sets: SetLog[],
  sessions: Session[],
  period: Period,
  today = new Date(),
): Progress[] {
  const from = period === "all" ? "" : toISODate(addDays(today, -Number(period)));
  const finished = new Map(
    sessions.filter((s) => s.finished_at && s.date >= from).map((s) => [s.id, s]),
  );
  const byExercise = new Map<string, Map<string, LoadPoint>>();
  for (const s of sets) {
    const session = finished.get(s.session_id);
    if (!s.done || !s.library_id || !session || !(Number(s.weight) > 0)) continue;
    const points = byExercise.get(s.library_id) ?? new Map<string, LoadPoint>();
    const p = points.get(s.session_id) ?? {
      session_id: s.session_id,
      date: session.date,
      kg: 0,
      sets: [],
    };
    p.kg = Math.max(p.kg, Number(s.weight));
    p.sets.push(s);
    points.set(s.session_id, p);
    byExercise.set(s.library_id, points);
  }
  return library
    .flatMap((exercise) => {
      const at = (p: LoadPoint) => p.date + (finished.get(p.session_id)?.finished_at ?? "");
      const points = [...(byExercise.get(exercise.id)?.values() ?? [])].sort((a, b) =>
        at(a).localeCompare(at(b)),
      );
      if (points.length < 2) return [];
      const a = points[0]!.kg;
      const b = points.at(-1)!.kg;
      return [{ exercise, points, from: a, to: b, diff: b - a, pct: ((b - a) / a) * 100 }];
    })
    .sort((x, y) => y.pct - x.pct);
}

export function diffText(kg: number) {
  const n = formatDecimal(Math.round(Math.abs(kg) * 100) / 100);
  return kg > 0 ? `+${n} kg` : kg < 0 ? `−${n} kg` : "igual";
}

export function progressText(all: Progress[], period: Period): string[] {
  if (!all.length)
    return [
      "Ainda não há treinos suficientes para comparar. Depois de duas sessões do mesmo exercício, o resumo aparece aqui.",
    ];
  const when =
    period === "30"
      ? "Nos últimos 30 dias"
      : period === "60"
        ? "Nos últimos 2 meses"
        : "Desde o começo";
  const name = (p: Progress) => p.exercise.name.toLowerCase();
  const lot = all.filter((p) => p.pct >= 20);
  const some = all.filter((p) => p.pct > 0 && p.pct < 20);
  const same = all.filter((p) => p.diff === 0);
  const less = all.filter((p) => p.diff < 0);
  const out: string[] = [];
  if (lot.length)
    out.push(
      `${when}, você evoluiu bastante na carga de ${joinNames(lot.slice(0, 3).map((p) => `${name(p)} (${diffText(p.diff)})`))}.`,
    );
  if (some.length)
    out.push(
      `${lot.length ? "Também subiu" : `${when}, você subiu`}, aos poucos, em ${joinNames(some.slice(0, 3).map(name))}.`,
    );
  if (same.length)
    out.push(
      `A carga ficou igual em ${joinNames(same.slice(0, 4).map(name))}. Vale tentar um pouco mais de peso.`,
    );
  if (less.length) out.push(`A carga caiu em ${joinNames(less.slice(0, 4).map(name))}.`);
  return out;
}

/** A cada dois meses de treino, o resumo é oferecido por uma semana. */
export function summaryIsDue(sessions: Session[], today = new Date()) {
  const first = sessions
    .filter((s) => s.finished_at)
    .map((s) => s.date)
    .sort()[0];
  if (!first) return false;
  const days = Math.round(
    (fromISODate(toISODate(today)).getTime() - fromISODate(first).getTime()) / 86_400_000,
  );
  return days >= 60 && days % 60 < 7;
}
