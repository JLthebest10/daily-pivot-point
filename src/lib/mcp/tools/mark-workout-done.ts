import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { todayISO, weekdayOf } from "../dates";
import { caller, idArg, one, reply, rows, toSession, workoutNames } from "../helpers";

export default defineTool({
  name: "mark_workout_done",
  title: "Marcar treino do dia como feito",
  description:
    "Marca como feito o treino programado para hoje. Se houver mais de um treino no dia, ou nenhum, informe treino_id (veja list_workouts).",
  inputSchema: {
    treino_id: idArg.optional().describe("Id do treino cadastrado. Opcional quando há exatamente um treino programado para hoje."),
    duracao_min: z.number().int().min(1).max(600).optional().describe("Duração em minutos."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  handler: async (a, ctx) => {
    const { db, userId } = caller(ctx);
    const today = todayISO();
    const { list, names } = await workoutNames(db);
    const options = list.map((w) => `${w.name} (${w.id})`).join(", ") || "nenhum treino cadastrado";
    let workout = a.treino_id ? list.find((w) => w.id === a.treino_id) : undefined;
    if (a.treino_id && !workout) throw new ToolError(`Treino não encontrado com esse id. Treinos cadastrados: ${options}.`);
    if (!workout) {
      const due = list.filter((w) => w.weekdays.includes(weekdayOf(today)));
      if (due.length !== 1) {
        throw new ToolError(
          `${due.length === 0 ? "Não há treino programado para hoje" : "Há mais de um treino programado para hoje"}. Informe treino_id. Treinos cadastrados: ${options}.`,
        );
      }
      workout = due[0];
    }
    if (!workout) throw new ToolError("Informe treino_id.");
    const existing = rows(
      await db.from("workout_sessions").select("*").eq("date", today).eq("workout_id", workout.id).order("created_at"),
      "ler o treino de hoje",
    );
    const finished = existing.find((s) => s.finished_at);
    if (finished) return reply({ treino: toSession(finished, names), ja_estava_feito: true });
    const now = new Date().toISOString();
    const open = existing[0];
    const row = open
      ? one(
          await db
            .from("workout_sessions")
            .update({ finished_at: now, ...(a.duracao_min ? { duration_min: a.duracao_min } : {}) })
            .eq("id", open.id)
            .select()
            .maybeSingle(),
          "concluir o treino",
          "Treino",
        )
      : one(
          await db
            .from("workout_sessions")
            .insert({ user_id: userId, date: today, workout_id: workout.id, duration_min: a.duracao_min ?? null, started_at: now, finished_at: now })
            .select()
            .maybeSingle(),
          "registrar o treino",
          "Treino",
        );
    return reply({ treino: toSession(row, names), ja_estava_feito: false });
  },
});
