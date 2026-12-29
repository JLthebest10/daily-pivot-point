import { ToolError, type ToolContext } from "@lovable.dev/mcp-js";
import { z } from "zod";
import type { Tables } from "../../integrations/supabase/types";
import { isRealDate } from "./dates";
import { supabaseForUser, type UserDb } from "./supabase";

export const dateArg = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use o formato AAAA-MM-DD, por exemplo 2026-12-31.")
  .refine(isRealDate, "Essa data não existe no calendário.");
export const timeArg = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use o formato HH:MM (24h), por exemplo 14:30.");
export const monthArg = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use o formato AAAA-MM, por exemplo 2026-12.");
export const idArg = z.uuid("O id deve ser o UUID devolvido por uma ferramenta de listagem ou criação.");
export const priorityArg = z.enum(["baixa", "media", "média", "alta"]);
export const txTypeArg = z.enum(["gasto", "recebimento"]);

/** Verified caller and a database client that only sees that caller's rows. */
export function caller(ctx: ToolContext): { db: UserDb; userId: string } {
  const userId = ctx.getUserId();
  if (!ctx.isAuthenticated() || !userId) {
    throw new ToolError("Não autenticado: conecte-se com um token OAuth válido do Cerebrum.");
  }
  return { db: supabaseForUser(ctx), userId };
}

type DbResult<T> = { data: T | null; error: { message: string } | null };

/** Rows of a list query, or a clear error. */
export function rows<T>(res: DbResult<T[]>, action: string): T[] {
  if (res.error) throw new ToolError(`Não foi possível ${action}: ${res.error.message}`);
  return res.data ?? [];
}

/** The single row a write or lookup touched; a missing row means the id is not the caller's. */
export function one<R extends DbResult<unknown>>(res: R, action: string, what: string): NonNullable<R["data"]> {
  if (res.error) throw new ToolError(`Não foi possível ${action}: ${res.error.message}`);
  if (!res.data) throw new ToolError(`${what} não encontrado(a) com esse id. Liste os registros para obter um id válido.`);
  return res.data;
}

export function reply<T extends Record<string, unknown>>(payload: T) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(payload) }],
    structuredContent: payload,
  };
}

export function requireChange(patch: object) {
  if (Object.keys(patch).length === 0) {
    throw new ToolError("Nenhum campo para alterar: informe pelo menos um campo além do id.");
  }
}

export const hhmm = (t: string | null) => (t ? t.slice(0, 5) : null);
export const normPriority = (p: string) => (p === "média" ? "media" : p);

export const toTask = (r: Tables<"tasks">) => ({
  id: r.id,
  titulo: r.title,
  data: r.due_date,
  horario: hhmm(r.due_time),
  prioridade: r.priority,
  categoria: r.category,
  status: r.done ? "concluida" : "pendente",
  observacao: r.note,
});

export const toTx = (r: Tables<"transactions">) => ({
  id: r.id,
  tipo: r.type === "income" ? "recebimento" : "gasto",
  valor: Number(r.amount),
  descricao: r.description,
  categoria: r.category,
  data: r.date,
  forma_pagamento: r.payment_method,
});

export const toSession = (r: Tables<"workout_sessions">, names: Map<string, string>) => ({
  id: r.id,
  data: r.date,
  treino_id: r.workout_id,
  treino: r.workout_id ? (names.get(r.workout_id) ?? null) : null,
  duracao_min: r.duration_min,
  observacoes: r.note,
  concluido: r.finished_at !== null,
});

export const toGoal = (r: Tables<"goals">) => {
  const span = Number(r.target_value) - Number(r.start_value);
  const pct = span === 0 ? 0 : ((Number(r.current_value) - Number(r.start_value)) / span) * 100;
  return {
    id: r.id,
    nome: r.name,
    categoria: r.category,
    valor_inicial: Number(r.start_value),
    valor_atual: Number(r.current_value),
    valor_alvo: Number(r.target_value),
    unidade: r.unit,
    prazo: r.deadline,
    progresso_pct: Math.max(0, Math.min(100, Math.round(pct))),
  };
};

export const toShopping = (r: Tables<"shopping_items">) => ({
  id: r.id,
  nome: r.name,
  observacao: r.note,
  comprado: r.bought,
});

export const toCalorieEntry = (r: Tables<"calorie_entries">) => ({
  id: r.id,
  data: r.date,
  tipo: r.kind === "exercise" ? "exercicio" : "refeicao",
  refeicao: r.category,
  descricao: r.name,
  calorias: Number(r.kcal),
  horario: hhmm(r.time),
});

/** Every completion date per habit, read in pages so long histories are not cut at 1,000 rows. */
export async function completionsByHabit(db: UserDb, habitId?: string) {
  const map = new Map<string, Set<string>>();
  for (let from = 0; ; from += 1000) {
    let q = db.from("habit_completions").select("id, habit_id, date").order("id").range(from, from + 999);
    if (habitId) q = q.eq("habit_id", habitId);
    const page = rows(await q, "ler o histórico de hábitos");
    for (const c of page) {
      const set = map.get(c.habit_id) ?? new Set<string>();
      set.add(c.date);
      map.set(c.habit_id, set);
    }
    if (page.length < 1000) break;
  }
  return map;
}

export async function workoutNames(db: UserDb) {
  const [workoutsRes, plansRes] = await Promise.all([
    db.from("workouts").select("id, name, focus, weekdays, plan_id, archived").order("name"),
    db.from("training_plans").select("id, name, active, kind"),
  ]);
  const all = rows(workoutsRes, "ler os treinos");
  const plans = new Map(rows(plansRes, "ler as fichas").map((p) => [p.id, p]));
  const list = all
    .filter((w) => !w.archived)
    .map((w) => {
      const plan = w.plan_id ? plans.get(w.plan_id) : undefined;
      return { ...w, plan: plan?.name ?? null, inUse: plan?.active ?? true, byDay: plan?.kind !== "number" };
    });
  // Only the ficha in use has workouts due today; put-away workouts still name old sessions.
  return { list, due: (weekday: number) => list.filter((w) => w.inUse && w.byDay && w.weekdays.includes(weekday)), names: new Map(all.map((w) => [w.id, w.name])) };
}
