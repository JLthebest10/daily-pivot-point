import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { todayISO } from "../dates";
import { caller, dateArg, one, reply, toSession, workoutNames } from "../helpers";

export default defineTool({
  name: "log_workout",
  title: "Registrar treino feito",
  description:
    "Registra um treino já realizado (data, tipo, duração e observações). Se o tipo for o nome de um treino cadastrado, o registro é ligado a ele; senão, o tipo fica nas observações.",
  inputSchema: {
    data: dateArg.optional().describe("Data do treino (AAAA-MM-DD). Padrão: hoje."),
    tipo: z.string().trim().min(1).max(80).optional().describe("Nome do treino cadastrado (ex.: Treino A) ou tipo livre (ex.: Corrida)."),
    duracao_min: z.number().int().min(1).max(600).optional().describe("Duração em minutos."),
    observacoes: z.string().trim().max(1000).optional().describe("Observações."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  handler: async (a, ctx) => {
    const { db, userId } = caller(ctx);
    const date = a.data ?? todayISO();
    if (date > todayISO()) throw new ToolError("Não é possível registrar um treino feito em uma data futura.");
    const { list, names } = await workoutNames(db);
    const wanted = a.tipo?.toLocaleLowerCase("pt-BR");
    const match = wanted ? list.find((w) => w.name.toLocaleLowerCase("pt-BR") === wanted) : undefined;
    const note = [a.tipo && !match ? a.tipo : null, a.observacoes ?? null].filter(Boolean).join(" — ");
    const now = new Date().toISOString();
    const row = one(
      await db
        .from("workout_sessions")
        .insert({
          user_id: userId,
          date,
          workout_id: match?.id ?? null,
          duration_min: a.duracao_min ?? null,
          note: note || null,
          started_at: now,
          finished_at: now,
        })
        .select()
        .maybeSingle(),
      "registrar o treino",
      "Treino",
    );
    return reply({ treino: toSession(row, names) });
  },
});
